/**
 * The parts of `check-real-diagrams.mjs` that need no browser and no network: which diagrams a file
 * holds, and what counts as worse when one diagram is drawn twice.
 */

import { createHash } from "node:crypto";

const FENCE =
  /^([ \t]*)(`{3,}|~{3,})[ \t]*mermaid(?:-example|-nocode)?\b[^\n]*\n(.*?)^\1\2[ \t]*$/gms;

/** The diagrams in a file, each with the place a reader can find it. */
export function diagramsIn(path, text) {
  const source = text.replace(/\r\n/g, "\n");
  if (/\.(mmd|mermaid)$/.test(path)) return source.trim() ? [{ where: path, code: source }] : [];
  if (!path.endsWith(".md")) return [];
  return [...source.matchAll(FENCE)]
    .map((match) => ({
      where: `${path}:${source.slice(0, match.index).split("\n").length}`,
      code: match[3]
        .split("\n")
        .map((line) => (line.startsWith(match[1]) ? line.slice(match[1].length) : line))
        .join("\n"),
    }))
    .filter(({ code }) => code.trim());
}

/** Each diagram once, however many files repeat it. */
export function unique(diagrams) {
  const seen = new Map();
  for (const diagram of diagrams) {
    const key = createHash("sha256").update(diagram.code.trim()).digest("hex");
    if (!seen.has(key)) seen.set(key, diagram);
  }
  return [...seen.values()];
}

/** An even sample, so a short run still reaches every diagram type. */
export function sample(diagrams, limit) {
  if (!limit || limit >= diagrams.length) return diagrams;
  const step = diagrams.length / limit;
  return Array.from({ length: limit }, (_, index) => diagrams[Math.floor(index * step)]);
}

/**
 * What got worse between two drawings of one diagram. A drawing is `{ error }` or
 * `{ labels, failing, lowest, unmeasured }`.
 */
export function regressions(before, after) {
  if (after.error) return before.error ? [] : [`no longer draws: ${after.error}`];
  if (before.error) return [];
  const problems = [];
  if (after.failing > before.failing) {
    problems.push(`labels below the contrast target ${before.failing} to ${after.failing}`);
  }
  // A label that failed before can also get harder to read.
  if (after.failing > 0 && after.lowest < before.lowest - 0.1) {
    problems.push(`lowest contrast ${before.lowest.toFixed(2)} to ${after.lowest.toFixed(2)}`);
  }
  if (after.labels < before.labels) problems.push(`labels ${before.labels} to ${after.labels}`);
  if (after.unmeasured > before.unmeasured) {
    problems.push(`labels that cannot be measured ${before.unmeasured} to ${after.unmeasured}`);
  }
  return problems;
}
