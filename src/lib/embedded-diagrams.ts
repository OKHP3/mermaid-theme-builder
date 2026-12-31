import { readDiagramSource, type SettingMap } from "./author-settings";
import { detectDiagram, type DiagramFamily } from "./detector";

/** A whole diagram inside a node, written as `mermaid id["Title"] { ... }`. New in Mermaid 13. */
export interface EmbeddedDiagram {
  family: DiagramFamily;
  body: string;
  /** What the block sets for its own type. Mermaid ignores anything else in it. */
  config: SettingMap;
}

const HOSTS: ReadonlySet<DiagramFamily> = new Set<DiagramFamily>(["flowchart", "stateDiagram"]);
const OPENING = /^\s*mermaid\s.*\{\s*$/;
const COMMENT = /^\s*%%/;

/** The row of the `}` that closes a block, found the way Mermaid does: by line, outside strings. */
function closingRow(lines: string[], first: number): number {
  let depth = 1;
  for (let row = first; row < lines.length; row++) {
    if (COMMENT.test(lines[row])) continue;
    const line = lines[row].replace(/"[^"]*"/g, '""').trim();
    if (line.startsWith("}")) depth--;
    if (depth === 0) return row;
    if (line.endsWith("{")) depth++;
  }
  return lines.length;
}

/** Every diagram inside this one, at any depth. */
export function embeddedDiagrams(family: DiagramFamily, body: string): EmbeddedDiagram[] {
  if (!HOSTS.has(family) || !body.includes("mermaid")) return [];
  const lines = body.split("\n");
  const found: EmbeddedDiagram[] = [];
  for (let row = 0; row < lines.length; row++) {
    if (!OPENING.test(lines[row])) continue;
    const end = closingRow(lines, row + 1);
    const code = lines.slice(row + 1, end).join("\n");
    const inner = detectDiagram(code).family;
    const { settings, body: innerBody } = readDiagramSource(code);
    found.push({ family: inner, body: innerBody, config: settings.config });
    found.push(...embeddedDiagrams(inner, innerBody));
    row = end;
  }
  return found;
}
