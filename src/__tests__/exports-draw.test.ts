import { createMermaid } from "mermaid";
import { describe, expect, it } from "vitest";
import { EXAMPLE_CATALOG } from "@/data/example-library";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { detectDiagram } from "@/lib/detector";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const engine = createMermaid({ deterministicIds: true });
const draw = async (code: string) => (await engine.render("export", code)).svg;
/** Every character a drawing shows, in any order, because a theme can break a line elsewhere. */
const shown = (svg: string) =>
  [...svg.replace(/<(style|title|desc)\b[\s\S]*?<\/\1>|<[^>]*>|\s/g, "")].sort().join("");

// What a new user gets: metadata and attribution are on until someone turns them off.
const defaults = (content: string, options: Partial<ExportOptions>): ExportOptions => ({
  palette: BUILTIN_PALETTES[0],
  diagramFamily: detectDiagram(content).family,
  customThemeName: 'Q4 "Launch" #1',
  includeMetaComments: true,
  includeBadge: true,
  ...options,
});

const COMBINATIONS = (["mermaid-13", "legacy"] as const).flatMap((configTarget) =>
  (["init-directive", "frontmatter"] as const).map((outputFormat) => ({
    configTarget,
    outputFormat,
  }))
);

describe.each(COMBINATIONS)("a default $outputFormat export for $configTarget", (options) => {
  it.each(DIAGRAM_CAPABILITIES.map(({ id }) => id))("draws every %s example", async (family) => {
    const examples = EXAMPLE_CATALOG.filter(
      ({ content }) => detectDiagram(content).family === family
    );
    expect(examples.length).toBeGreaterThan(0);
    for (const { content } of examples) {
      const code = generateThemedCode(content, defaults(content, options));
      expect(detectDiagram(code).family).toBe(family);
      const drawing = await draw(code);
      // Only a flowchart and a state diagram have a place for the attribution.
      if (["flowchart", "stateDiagram"].includes(family)) {
        expect(drawing).toContain("Launch");
        expect(shown(drawing).length).toBeGreaterThan(shown(await draw(content)).length);
      } else expect(shown(drawing)).toBe(shown(await draw(content)));
    }
  });
});
