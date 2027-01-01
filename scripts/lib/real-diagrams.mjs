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
 * `{ labels: [{ text, ratio, fails }], unmeasured }`. Labels are matched by their text, so one that
 * breaks still shows when another one is repaired.
 */
export function regressions(before, after) {
  if (after.error) return before.error ? [] : [`no longer draws: ${after.error}`];
  if (before.error) return [];
  const problems = [];
  const harder = harderLabels(before.labels, after.labels);
  if (harder.length > 0) {
    const [{ text, from, to }] = harder;
    const name = text.length > 30 ? `${text.slice(0, 30)}...` : text;
    problems.push(
      `${harder.length} harder to read, such as "${name}" ` +
        (from === undefined ? `at ${to.toFixed(2)}` : `${from.toFixed(2)} to ${to.toFixed(2)}`)
    );
  }
  const count = ({ labels, unmeasured }) => labels.length + unmeasured;
  if (count(after) < count(before)) problems.push(`labels ${count(before)} to ${count(after)}`);
  if (after.unmeasured > before.unmeasured) {
    problems.push(`labels that cannot be measured ${before.unmeasured} to ${after.unmeasured}`);
  }
  return problems;
}

/** Labels that miss the contrast target now and read better before, the worst first. */
export function harderLabels(before, after) {
  const earlier = byText(before);
  const harder = [];
  const unmatched = [];
  for (const [text, labels] of byText(after)) {
    const old = earlier.get(text) ?? [];
    earlier.delete(text);
    labels.forEach(({ ratio, fails }, index) => {
      if (!fails) return;
      if (!old[index]) unmatched.push({ text, to: ratio });
      else if (!old[index].fails || ratio < old[index].ratio - 0.1) {
        harder.push({ text, from: old[index].ratio, to: ratio });
      }
    });
  }
  // Two versions can split the same words differently. A new text that fails is only worse when no
  // failing text has gone.
  const gone = [...earlier.values()].flat().filter(({ fails }) => fails).length;
  unmatched.sort((a, b) => b.to - a.to);
  harder.push(...unmatched.slice(gone));
  return harder.sort((a, b) => a.to - b.to);
}

function byText(labels) {
  const groups = new Map();
  for (const label of labels) groups.set(label.text, [...(groups.get(label.text) ?? []), label]);
  for (const group of groups.values()) group.sort((a, b) => a.ratio - b.ratio);
  return groups;
}
