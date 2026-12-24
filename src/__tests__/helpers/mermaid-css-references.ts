import mermaid from "mermaid";
import { EXAMPLE_CATALOG } from "@/data/example-library";
import { normalizeDiagramDeclaration } from "@/lib/detector";
import { renderDiagram } from "@/lib/mermaid-renderer";

const times = (count: number, line: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => line(i)).join("\n");

// Mermaid only references a variable when a diagram draws the thing it colors.
// These cover theme features and series slots that no gallery example uses.
const FEATURE_DIAGRAMS = [
  "sequenceDiagram\n  autonumber\n  Alice->>+Bob: Ask\n  Bob-->>-Alice: Answer",
  "gantt\n  dateFormat YYYY-MM-DD\n  excludes weekends\n  todayMarker on\n  section Work\n  Fix :crit, a, 2026-01-05, 30d",
  `journey\n${times(8, (i) => `  section Part ${i}\n    Step ${i}: 3: Me`)}`,
  `mindmap\n  root((Root))\n${times(12, (i) => `    Branch${i}`)}`,
  `timeline\n${times(12, (i) => `  section Part ${i}\n    ${2000 + i} : Step`)}`,
  `treemap-beta\n${times(12, (i) => `"Group ${i}"\n  "Leaf": 5`)}`,
  `kanban\n${times(12, (i) => `  c${i}[Column ${i}]\n    t${i}[Task]`)}`,
  `gitGraph\n  commit\n${times(7, (i) => `  branch b${i}\n  commit`)}`,
];

/** A class diagram with one box for each slot of the default theme's fixed fill list. */
export const SERIES_BOXES = `classDiagram\n${times(12, (i) => `  class C${i}`)}`;

/** Draws `code` as a site that keeps Mermaid's default theme would. */
export async function renderAsHost(id: string, code: string): Promise<string> {
  mermaid.initialize({ startOnLoad: false, theme: "default" });
  return (await mermaid.render(id, normalizeDiagramDeclaration(code))).svg;
}

/**
 * Every `--mermaid-*` name that Mermaid writes for the gallery and the features, with the
 * app's renderer settings and with Mermaid's default theme.
 */
export async function referencedCssVariables(): Promise<Set<string>> {
  const names = new Set<string>();
  const collect = (svg: string) => {
    for (const match of svg.matchAll(/var\(--mermaid-([A-Za-z0-9]+)/g)) names.add(match[1]);
  };
  const sources = [...EXAMPLE_CATALOG.map((entry) => entry.content), ...FEATURE_DIAGRAMS];
  for (const [index, code] of sources.entries()) {
    collect((await renderDiagram(`css-app-${index}`, code)).svg);
  }
  for (const [index, code] of sources.entries()) {
    collect(await renderAsHost(`css-host-${index}`, code));
  }
  return names;
}
