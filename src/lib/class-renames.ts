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

const DEFINITION = /^([ \t]*classDef[ \t]+)([\w-]+(?:[ \t]*,[ \t]*[\w-]+)*)(?=[ \t])/;
const ASSIGNMENT =
  /^([ \t]*(?:class|cssClass)[ \t]+(?:"[^"]*"|[^\s"]+(?:[ \t]*,[ \t]*[^\s",]+)*)[ \t]+)([\w-]+(?:[ \t]*,[ \t]*[\w-]+)*)(?=[ \t]*;?[ \t]*$)/;
const SHORTHAND = /(:::)([\w-]+)/g;

const namesIn = (list: string) => list.split(",").map((name) => name.trim());
const isComment = (line: string) => /^[ \t]*%%/.test(line);

/** The names a diagram defines with its own `classDef` lines. */
export function definedClassNames(code: string): ReadonlySet<string> {
  const lines = code.split("\n").filter((line) => !isComment(line));
  return new Set(
    lines.flatMap((line) => namesIn(DEFINITION.exec(line)?.[2] ?? "")).filter(Boolean)
  );
}

/** The old names a diagram gives to its items, in library order. */
export function oldClassNamesIn(code: string): string[] {
  const used = new Set<string>();
  for (const line of code.split("\n")) {
    if (isComment(line)) continue;
    for (const [, , name] of line.matchAll(SHORTHAND)) used.add(name);
    for (const name of namesIn(ASSIGNMENT.exec(line)?.[2] ?? "")) used.add(name);
  }
  return [...Object.keys(RENAMED_CLASSES), ...RETIRED_CLASSES].filter((name) => used.has(name));
}

/**
 * Rename a class everywhere a diagram defines or applies it, so that its own
 * colors stay with it. Labels, ids and comments keep their text.
 */
export function renameClass(code: string, from: string, to: string): string {
  const swap = (list: string) => list.replace(/[\w-]+/g, (name) => (name === from ? to : name));
  const inPlace = (_: string, before: string, names: string) => before + swap(names);
  return code
    .split("\n")
    .map((line) => {
      if (isComment(line)) return line;
      return line
        .replace(DEFINITION, inPlace)
        .replace(ASSIGNMENT, inPlace)
        .replace(SHORTHAND, inPlace);
    })
    .join("\n");
}
