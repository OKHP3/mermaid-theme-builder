#!/usr/bin/env bash
# check-links.sh — Internal Markdown link validator
#
# Scans every Markdown file in the repository for relative links that point to
# files that no longer exist on disk.  Files ignored by git are skipped.  External URLs
# (http/https) and mailto: links are intentionally skipped to avoid
# rate-limit failures in CI.
#
# Links inside code are examples, so they are not checked.
# A target that starts with / is read from the repository root.
#
# Handles both inline links  [text](target)
# and reference-style links  [ref]: target
#
# Usage (from the project root):
#   bash scripts/check-links.sh
#
# Needs bash, git and GNU grep (PCRE).
#
# Exits 0 when all relative links resolve.
# Exits 1 with a clear per-file error listing every broken link found.

set -euo pipefail

if ! printf 'x' | grep -qP 'x' 2>/dev/null; then
  echo "This check needs GNU grep. On macOS: brew install grep, then put its gnubin folder on PATH." >&2
  exit 2
fi

# Every tracked or newly added Markdown file, minus files deleted in the working tree.
ALL_FILES=()
while IFS= read -r -d '' f; do
  [[ -f "$f" ]] && ALL_FILES+=("$f")
done < <(git ls-files -z --cached --others --exclude-standard -- '*.md')

if [[ ${#ALL_FILES[@]} -eq 0 ]]; then
  echo "No Markdown files found to check." >&2
  exit 1
fi

# Print a file without its fenced code blocks and inline code. A fence closes only on a line that
# holds the same character at least as many times as the line that opened it.
without_fences() {
  awk '
    {
      line = $0
      sub(/^([ \t]|[-*+] |[0-9]+[.)] )+/, "", line)
      mark = ""
      if (match(line, /^(```+|~~~+)/)) mark = substr(line, 1, RLENGTH)
      # ```code``` on one line is inline code, not a fence.
      if (mark ~ /^`/ && index(substr(line, length(mark) + 1), "`") > 0) mark = ""
      if (fence == "") {
        if (mark != "") { fence = mark; next }
        print
      } else if (mark != "" && index(mark, fence) == 1 && line ~ /^[`~]+[ \t\r]*$/) {
        fence = ""
      }
    }' "$1" | sed -E 's/`[^`]*`//g'
}

echo "Checking internal links in ${#ALL_FILES[@]} Markdown file(s)..."
echo ""

FAILED=0
BROKEN_COUNT=0

for FILE in "${ALL_FILES[@]}"; do
  FILE_DIR="$(dirname "$FILE")"
  FILE_BROKEN=0
  TEXT="$(without_fences "$FILE")"

  # Extract relative link targets from two syntaxes, then filter:
  #   Inline:           [text](target)   — grep for target inside parens
  #   Reference-style:  [ref]: target    — grep for bare URL/path on ref lines
  # Both: skip http(s)://, mailto:, pure anchors (#), and empty values.
  while IFS= read -r RAW_TARGET; do
    # Strip any trailing fragment (#section) so we check the file itself.
    TARGET="${RAW_TARGET%%#*}"
    # Drop a title, angle brackets and %20.
    TARGET="$(sed -E "s/[[:space:]]+(\"[^\"]*\"|'[^']*')[[:space:]]*\$//; s/^<(.*)>\$/\1/; s/%20/ /g" <<<"$TARGET")"
    [[ -z "$TARGET" ]] && continue

    # Resolve relative to the file's directory.
    if [[ "$TARGET" == /* ]]; then
      RESOLVED=".$TARGET"
    else
      RESOLVED="$FILE_DIR/$TARGET"
    fi

    if [[ ! -e "$RESOLVED" ]]; then
      if [[ "$FILE_BROKEN" -eq 0 ]]; then
        echo "  $FILE"
      fi
      echo "    [BROKEN] $RAW_TARGET"
      FILE_BROKEN=1
      BROKEN_COUNT=$((BROKEN_COUNT + 1))
      FAILED=1
    fi
  done < <(
    {
      # Inline links: [text](target)
      grep -oP '\]\(\K[^)]+' <<<"$TEXT" || true

      # Reference-style link definitions: ^\s*[label]: target
      grep -oP '^\s*\[(?!\^)[^\]]+\]:\s+\K\S+' <<<"$TEXT" || true
    } \
      | grep -vE '^([a-zA-Z][a-zA-Z0-9+.-]*:|//)' \
      | grep -v '^#' \
      || true
  )
done

echo ""
if [[ "$FAILED" -eq 0 ]]; then
  echo "PASS: All internal Markdown links are valid."
else
  echo "FAIL: $BROKEN_COUNT broken internal link(s) detected." >&2
  echo "" >&2
  echo "  Fix the links listed above, then re-run: bash scripts/check-links.sh" >&2
  echo "" >&2
  exit 1
fi
