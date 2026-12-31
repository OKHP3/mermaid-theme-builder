import { readDiagramSource, type SettingMap } from "./author-settings";
import { detectDiagram, type DiagramFamily } from "./detector";
import { embeddedBlocks } from "./embedded-blocks";

/** A whole diagram inside a node, written as `mermaid id["Title"] { ... }`. New in Mermaid 13. */
export interface EmbeddedDiagram {
  family: DiagramFamily;
  body: string;
  /** What the block sets for its own type. Mermaid ignores anything else in it. */
  config: SettingMap;
}

const HOSTS: ReadonlySet<DiagramFamily> = new Set<DiagramFamily>([
  "flowchart",
  "stateDiagram",
  "swimlane",
]);
/** Mermaid does not draw blocks that sit deeper than this. */
const MAX_LEVELS = 4;

/** True for a type that can hold other diagrams. */
export const canEmbed = (family: DiagramFamily): boolean => HOSTS.has(family);

/** Every diagram inside this one, at any depth that Mermaid draws. */
export function embeddedDiagrams(
  family: DiagramFamily,
  body: string,
  levels = MAX_LEVELS
): EmbeddedDiagram[] {
  if (levels === 0 || !canEmbed(family) || !body.includes("mermaid")) return [];
  const lines = body.split("\n");
  return embeddedBlocks(lines).flatMap(({ open, close }) => {
    const code = lines.slice(open + 1, close).join("\n");
    const inner = detectDiagram(code).family;
    const { settings, body: innerBody } = readDiagramSource(code);
    return [
      { family: inner, body: innerBody, config: settings.config },
      ...embeddedDiagrams(inner, innerBody, levels - 1),
    ];
  });
}
