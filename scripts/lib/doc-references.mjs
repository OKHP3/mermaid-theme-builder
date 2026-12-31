/**
 * Pure helpers for check-doc-truth.mjs and update-foundation.mjs. They find
 * drift that a reader or an agent would trip over: a path, script or version in
 * the guides that no longer matches the repository.
 */

const REPO_PATH =
  /^(?:src|docs|scripts|e2e|examples|public|skills|standards|artifacts|brand-styles|\.github|\.agents)\/[\w./-]*[\w/]$/;

const FENCED_BLOCK = /^[ \t]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t\r]*$/gm;

/** pnpm commands and installed tools that are not scripts in package.json. */
const NOT_SCRIPTS = new Set(
  (
    "add approve-builds audit bin ci config create dedupe deploy dist-tag dlx env exec fetch help i import " +
    "init install licenses link list ls outdated pack patch prune publish rebuild remove rm root " +
    "self-update setup store unlink up update version why " +
    "eslint playwright prettier tsc vite vitest"
  ).split(" ")
);

/** Text inside `inline code`. Fenced blocks and links to other sites are removed first. */
function inlineCode(markdown) {
  const prose = markdown.replace(FENCED_BLOCK, "").replace(/\[[^\]\n]*\]\(https?:[^)\n]*\)/g, "");
  return [...prose.matchAll(/`([^`\n]+)`/g)].map((match) => match[1].trim());
}

/** Inline code plus the content of fenced blocks. */
function allCode(markdown) {
  const fenced = [...markdown.matchAll(FENCED_BLOCK)].map((match) => match[2]);
  return [...inlineCode(markdown), ...fenced].join("\n").replace(/(^|\s)#\s.*$/gm, "$1");
}

/**
 * Repository paths named in inline code, and script files that a command runs.
 * A trailing :line or #anchor is dropped, and a name with an X.Y.Z placeholder
 * is skipped.
 */
export function findRepoPaths(markdown) {
  const named = inlineCode(markdown).map((code) => code.replace(/(?::\d+(?:-\d+)?|#[\w-]+)$/, ""));
  const run = [
    ...allCode(markdown).matchAll(/\b(?:node|bash|sh|python3?) (?:--test )?(scripts\/[\w./-]*\w)/g),
  ].map((match) => match[1]);
  return [
    ...new Set(
      [...named, ...run].filter((code) => REPO_PATH.test(code) && !code.includes("X.Y.Z"))
    ),
  ];
}

/** Script names used as `pnpm name` or `pnpm run name`, in inline code or fenced blocks. */
export function findPnpmScripts(markdown) {
  const names = [
    ...allCode(markdown).matchAll(
      /(?<=^\s*(?:\$ )?(?:[A-Z_]+=\S+ )*|[&|;(]\s*)pnpm (?:-s |--silent )?(run )?([a-z][\w:-]*)(?!\S*[*<])/gm
    ),
  ]
    .filter((match) => match[2] !== "run" && (match[1] || !NOT_SCRIPTS.has(match[2])))
    .map((match) => match[2]);
  return [...new Set(names)];
}

/** Workflow file names in a drawn folder tree. */
export function findTreeWorkflows(tree) {
  return [...tree.matchAll(/^\| {3}\| {3}[|+]-- ([\w.-]+\.ya?ml)(?=\s|$)/gm)].map(
    (match) => match[1]
  );
}

/** Folder paths in the first column of the inventory table. */
export function findInventoryPaths(section) {
  return [...section.matchAll(/^\| `([^`]+)`/gm)].map((match) => match[1]);
}

/** The names the guides use for each pinned package. */
const STACK = [
  ["React", "react"],
  ["Vite", "vite"],
  ["Tailwind CSS", "tailwindcss"],
  ["Mermaid.js", "mermaid"],
  ["TypeScript", "typescript"],
  ["Vitest", "vitest"],
  ["Playwright", "@playwright/test"],
  ["pnpm", "pnpm"],
];

const escapeRegExp = (text) => text.replace(/[/\\^$*+?.()|[\]{}]/g, "\\$&");
const stackPattern = (label) =>
  new RegExp(`(?<![\\w-])(${escapeRegExp(label)} )(\\d+\\.\\d+\\.\\d+)(?![\\w.-]*\\d)`, "g");

/** Exact pins by the name the guides use, read from package.json and pnpm-workspace.yaml. */
export function readStackPins(pkg, workspaceYaml) {
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  const pinned = (name) => {
    if (name === "pnpm") return pkg.packageManager;
    const direct = dependencies[name];
    if (direct && !direct.startsWith("catalog:")) return direct;
    return workspaceYaml.match(
      new RegExp(`^\\s+["']?${escapeRegExp(name)}["']?:\\s*["']?([^"'\\s]+)`, "m")
    )?.[1];
  };
  return new Map(
    STACK.map(([label, name]) => [label, pinned(name)?.match(/\d+\.\d+\.\d+/)?.[0] ?? null])
  );
}

/** Every "Label X.Y.Z" in the text, as [label, version] pairs. */
export function findStackVersions(text) {
  return STACK.flatMap(([label]) =>
    [...text.matchAll(stackPattern(label))].map((match) => [label, match[2]])
  );
}

/** The text with every "Label X.Y.Z" set to its pin. */
export function updateStackVersions(text, pins) {
  return STACK.reduce(
    (result, [label]) =>
      pins.get(label)
        ? result.replace(stackPattern(label), (_, name) => `${name}${pins.get(label)}`)
        : result,
    text
  );
}
