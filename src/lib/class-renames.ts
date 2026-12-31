/**
 * Class names from before the library took the role names of the ReFolDec
 * registry (src/data/semantic-classes.json). Saved diagrams may still use them.
 */

/** Old names whose meaning is exactly one role. */
export const RENAMED_CLASSES: Readonly<Record<string, string>> = {
  gate: "decision",
  outOfScope: "external",
  redDash: "alert",
};

/** Old names that said how much an item stands out, not what it is. No role replaces them. */
export const RETIRED_CLASSES: readonly string[] = [
  "primary",
  "secondary",
  "tertiary",
  "platform",
  "accent",
  "deepBlue",
  "slate",
];

const LIST = String.raw`[\w-]+(?:[ \t]*,[ \t]*[\w-]+)*`;
const DEFINITION = new RegExp(String.raw`((?:^|;)[ \t]*classDef[ \t]+)(${LIST})(?=[ \t])`, "gm");
const ASSIGNMENT = new RegExp(
  String.raw`((?:^|;)[ \t]*(?:class|cssClass)[ \t]+(?:"[^"]*"|[^\s";,]+(?:[ \t]*,[ \t]*[^\s";,]+)*)[ \t]+)(${LIST})(?=[ \t]*(?:;|$))`,
  "gm"
);
const SHORTHAND = /(:::)([\w-]+)/g;

const blank = (text: string) => text.replace(/[^\n]/g, "_");
const blankInside = (text: string) => text[0] + blank(text.slice(1, -1)) + text.at(-1);

/** The code with comments and label text blanked out. Every other character keeps its place. */
function withoutLabels(code: string): string {
  const plain = code.replace(/^[ \t]*%%.*$/gm, blank);
  // A quoted label may span lines. With a stray quote, only trust pairs on one line.
  const isBalanced = plain.split('"').length % 2 === 1;
  return (
    plain
      .replace(isBalanced ? /"[^"]*"/g : /"[^"\n]*"/g, blankInside)
      .replace(/\[[^[\]\n]*\]|\([^()\n]*\)|\|[^|\n]*\|/g, blankInside)
      // A brace right after an id opens a label. After a space it opens a block.
      .replace(/(?<=[\w{])\{[^{}\n]*\}/g, blankInside)
  );
}

/** Where a diagram names classes, in the given kinds of statement. */
function classNames(code: string, patterns: readonly RegExp[]): { name: string; at: number }[] {
  const source = withoutLabels(code);
  return patterns.flatMap((pattern) =>
    [...source.matchAll(pattern)].flatMap(({ index, 1: before, 2: list }) =>
      [...list.matchAll(/[\w-]+/g)].map((match) => ({
        name: match[0],
        at: index + before.length + match.index,
      }))
    )
  );
}

/** The names a diagram defines with its own `classDef` lines. */
export function definedClassNames(code: string): ReadonlySet<string> {
  return new Set(classNames(code, [DEFINITION]).map(({ name }) => name));
}

/** The old names a diagram gives to its items, in library order. */
export function oldClassNamesIn(code: string): string[] {
  const used = new Set(classNames(code, [ASSIGNMENT, SHORTHAND]).map(({ name }) => name));
  return [...Object.keys(RENAMED_CLASSES), ...RETIRED_CLASSES].filter((name) => used.has(name));
}

/**
 * Rename a class everywhere a diagram defines or applies it, so that its own
 * colors stay with it. Labels, ids and comments keep their text.
 */
export function renameClass(code: string, from: string, to: string): string {
  return classNames(code, [DEFINITION, ASSIGNMENT, SHORTHAND])
    .filter(({ name }) => name === from)
    .sort((a, b) => b.at - a.at)
    .reduce((text, { at }) => text.slice(0, at) + to + text.slice(at + from.length), code);
}
