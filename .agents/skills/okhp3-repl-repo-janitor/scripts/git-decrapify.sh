#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# git-decrapify
# Part of: okhp3-repl-repo-janitor  (OverKill Hill P³)
#
# A portable, interactive shell function that cleans up local branch clutter
# in a single Replit-hosted Git checkout.
#
# INSTALL — add to ~/.zshrc or ~/.bashrc, then `source` the file:
#
#   source /path/to/.agents/skills/okhp3-repl-repo-janitor/scripts/git-decrapify.sh
#
# Or paste the function body directly into your shell config.
#
# USAGE:
#   git-decrapify            # base branch defaults to "main"
#   git-decrapify develop    # specify a different base branch
#
# WHAT IT DELETES:
#   Tier 1 (auto, with confirmation):
#     • Local branches fully merged into <base-branch>, including
#       subrepl-* and agent/* branches from Replit
#
#   Tier 2 (asks separately):
#     • replit-agent — may hold the full unflattened dev history;
#       safe to delete if the squash-merged content is already on <base>,
#       but worth a deliberate choice.
#
# WHAT IT NEVER TOUCHES:
#   • The currently checked-out branch
#   • subrepl-* and agent/* branches with commits that are not on the base
#     branch. It lists them. A squash merge looks the same from here, so check
#     the pull request before you delete one by hand.
#   • Remote-tracking refs (remotes/origin/*)
#   • Stashes or archive refs
#   • The base branch itself
# ─────────────────────────────────────────────────────────────────────────────

git-decrapify() {
  local base="${1:-main}"

  # ── Preflight ───────────────────────────────────────────────────────────────
  if ! git rev-parse --git-dir &>/dev/null; then
    echo "❌  Not inside a git repository." >&2; return 1
  fi

  if ! git rev-parse --verify "$base" &>/dev/null && \
     ! git rev-parse --verify "origin/$base" &>/dev/null; then
    echo "❌  Base branch '$base' not found locally or at origin/$base." >&2; return 1
  fi

  local current
  current=$(git branch --show-current)

  # Prefer the branch over a tag with the same name. It may exist only on the remote.
  local base_ref="$base" ref
  for ref in "refs/heads/$base" "refs/remotes/origin/$base"; do
    if git rev-parse --verify --quiet "$ref" >/dev/null; then base_ref="$ref"; break; fi
  done

  # ── Tier 1: branches fully merged into base ─────────────────────────────────
  # A Replit-style name is a hint, not proof, so unmerged branches are only listed.
  local auto_delete="" kept="" b="" nl=$'\n'
  while IFS= read -r b; do
    [[ -z "$b" || "$b" == "$base" || "$b" == "${base#origin/}" || "$b" == "$current" || "$b" == "replit-agent" ]] && continue
    if git merge-base --is-ancestor "refs/heads/$b" "$base_ref"; then
      auto_delete+="${auto_delete:+$nl}$b"
    elif [[ "$b" =~ ^(subrepl-|agent/) ]]; then
      kept+="${kept:+$nl}$b"
    fi
  done < <(git for-each-ref --format='%(refname:lstrip=2)' refs/heads)

  # ── Tier 2: replit-agent (ask separately) ────────────────────────────────────
  local has_replit_agent=""
  if git rev-parse --verify replit-agent &>/dev/null \
     && [[ "$current" != "replit-agent" ]]; then
    has_replit_agent="yes"
  fi

  # ── Summary header ───────────────────────────────────────────────────────────
  echo "═══════════════════════════════════════════════════"
  echo "  git-decrapify  (base: $base | on: $current)"
  echo "═══════════════════════════════════════════════════"

  if [[ -n "$kept" ]]; then
    echo ""
    echo "KEPT, commits not on $base (check the pull request first):"
    while IFS= read -r b; do
      printf "  %-42s  %s commit(s) ahead\n" "$b" "$(git rev-list --count "$base_ref..refs/heads/$b")"
    done <<< "$kept"
  fi

  if [[ -z "$auto_delete" && -z "$has_replit_agent" ]]; then
    echo "✅  Nothing to delete."; return 0
  fi

  # ── Print Tier 1 candidates ──────────────────────────────────────────────────
  local auto_count=0
  if [[ -n "$auto_delete" ]]; then
    auto_count=$(echo "$auto_delete" | grep -c .)
    echo ""
    echo "AUTO-DELETE candidates ($auto_count branch(es)):"
    echo "  Every commit on these branches is already on $base."
    echo ""
    while IFS= read -r b; do
      local last=""
      last=$(git log -1 --format="%ar  %s" "$b" 2>/dev/null | cut -c1-72)
      printf "  %-42s  %s\n" "$b" "$last"
    done <<< "$auto_delete"
  fi

  # ── Print Tier 2 info ────────────────────────────────────────────────────────
  if [[ -n "$has_replit_agent" ]]; then
    local ra_count
    ra_count=$(git log --oneline replit-agent ^"$base_ref" 2>/dev/null | wc -l | tr -d ' ')
    echo ""
    echo "ASK separately — replit-agent: $ra_count commit(s) ahead of $base"
    echo "  Usually the full unflattened dev history. Safe to delete once"
    echo "  squash-merged content is confirmed on $base."
  fi

  echo ""

  # ── Execute Tier 1 ──────────────────────────────────────────────────────────
  if [[ -n "$auto_delete" ]]; then
    printf "Delete %s branch(es) above? [y/N] " "$auto_count"
    read -r go
    if [[ "$go" =~ ^[Yy]$ ]]; then
      local deleted=0 failed=0
      while IFS= read -r b; do
        if git branch -D "$b" 2>/dev/null; then
          deleted=$((deleted + 1))
        else
          echo "  ⚠️  Could not delete: $b" >&2
          failed=$((failed + 1))
        fi
      done <<< "$auto_delete"
      echo "✅  $deleted deleted, $failed skipped."
    else
      echo "⏭   Skipped Tier 1."
    fi
  fi

  # ── Execute Tier 2 ──────────────────────────────────────────────────────────
  if [[ -n "$has_replit_agent" ]]; then
    echo ""
    printf "Delete replit-agent too? [y/N] "
    read -r go2
    if [[ "$go2" =~ ^[Yy]$ ]]; then
      git branch -D replit-agent && echo "✅  replit-agent deleted."
    else
      echo "⏭   Kept replit-agent."
    fi
  fi

  # ── Final state ─────────────────────────────────────────────────────────────
  echo ""
  echo "Remaining local branches:"
  git branch
}
