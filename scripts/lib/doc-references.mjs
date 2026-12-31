/**
 * Pure helpers for check-doc-truth.mjs. They find three kinds of drift that a
 * reader or an agent would trip over: a path that does not exist, a pnpm script
 * that does not exist, and a folder or workflow that the inventory leaves out.
 */

const REPO_PATH =
  /^(?:src|docs|scripts|e2e|examples|public|skills|standards|artifacts|brand-styles|\.github|\.agents)\/[\w./-]*[\w/]$/;

/** pnpm commands that are not scripts in package.json. */
const PNPM_BUILTINS = new Set([
  "add",
  "approve-builds",
  "audit",
  "dlx",
  "exec",
  "install",
  "outdated",
  "store",
  "update",
  "why",
]);

/** Text inside `inline code`. Fenced blocks and links to other sites are removed first. */
function inlineCode(markdown) {
  const withoutFences = markdown
    .replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[ \t]*$/gm, "")
    .replace(/\[[^\]\n]*\]\(https?:[^)\n]*\)/g, "");
  return [...withoutFences.matchAll(/`([^`\n]+)`/g)].map((match) => match[1].trim());
}

/**
 * Repository paths named in inline code. A trailing :line or #anchor is dropped,
 * and a name with an X.Y.Z placeholder is skipped.
 */
export function findRepoPaths(markdown) {
  const paths = inlineCode(markdown)
    .map((code) => code.replace(/(?::\d+(?:-\d+)?|#[\w-]+)$/, ""))
    .filter((code) => REPO_PATH.test(code) && !code.includes("X.Y.Z"));
  return [...new Set(paths)];
}

/** Script names used as `pnpm name` or `pnpm run name`, in inline code or fenced blocks. */
export function findPnpmScripts(markdown) {
  const code = [
    ...inlineCode(markdown),
    ...[...markdown.matchAll(/^[ \t]*(```|~~~)[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm)].map(
      (match) => match[2]
    ),
  ].join("\n");
  const names = [...code.matchAll(/\bpnpm (?:-s |--silent )?(run )?([a-z][\w:-]*)/g)]
    .filter((match) => match[1] || !PNPM_BUILTINS.has(match[2]))
    .map((match) => match[2]);
  return [...new Set(names)];
}

/** The names that the text never mentions. */
export function findUnlisted(text, names) {
  return names.filter((name) => !text.includes(name));
}
