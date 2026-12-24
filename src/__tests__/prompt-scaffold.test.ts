import { createMermaid } from "mermaid";
import { describe, expect, it } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { detectDiagram, type DiagramFamily } from "@/lib/detector";
import { sankeyNodeNames } from "@/lib/family-theming";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generatePromptScaffold } from "@/lib/prompt-scaffold";

const engine = createMermaid({ deterministicIds: true });
const draw = async (code: string) => (await engine.render("scaffold", code)).svg;

const scaffold = (diagramFamily: DiagramFamily, rendererTarget?: string) =>
  generatePromptScaffold(BUILTIN_PALETTES[0], {
    palette: BUILTIN_PALETTES[0],
    diagramFamily,
    rendererTarget,
    includeMetaComments: true,
    includeBadge: true,
  });
const diagrams = (text: string) =>
  [...text.matchAll(/```mermaid\n([\s\S]*?)\n```/g)].map((match) => match[1]);
const keyword = (text: string) => /Use `(\S+)` as the diagram type\./.exec(text)![1];

const FAMILIES = DIAGRAM_CAPABILITIES.map(({ id, classDef }) => ({ id, classDef }));

describe.each(FAMILIES)("prompt scaffold for $id", ({ id, classDef }) => {
  // The version diagram has nothing to write or theme.
  const expected = id === "info" ? "flowchart" : id;

  it.each([undefined, "github"])(
    "holds only diagrams of that type that draw (%s)",
    async (host) => {
      const text = scaffold(id, host);
      expect(diagrams(text).length).toBeGreaterThan(0);
      for (const diagram of diagrams(text)) {
        const { family, warnings } = detectDiagram(diagram);
        expect(family).toBe(expected);
        expect(warnings.filter((warning) => !warning.includes("sets its own theme"))).toEqual([]);
        expect(await draw(diagram)).toContain("<svg");
      }
      expect(diagrams(text).at(-1)).toContain(`\n${keyword(text)}`);
    }
  );

  it("offers classes only where the type takes them, and applies one", async () => {
    const text = scaffold(id);
    const library = diagrams(text).find((diagram) => diagram.includes("classDef platform "));
    const takesClasses = id === "info" || classDef === "full" || id === "usecase";
    expect(!!library).toBe(takesClasses);
    expect(text.includes("Do NOT use `classDef`")).toBe(!takesClasses);
    if (library) {
      const withoutUse = library.slice(0, library.lastIndexOf("\n"));
      expect(await draw(library)).not.toBe(await draw(withoutUse));
    }
  });
});

describe("prompt scaffold", () => {
  it("leaves classes out for a host that cannot draw them", () => {
    const text = scaffold("flowchart", "microsoft-loop");
    const supports = text.includes("## Class library");
    expect(supports).toBe(!text.includes("does not support classes"));
  });

  it("colors every sankey node of the example and names colors for others", () => {
    const text = scaffold("sankey");
    const example = diagrams(text).at(-1)!;
    const { nodeColors } = JSON.parse(/"sankey": (\{.*?\}\s*\})/.exec(example)![1]);
    const body = example.slice(example.lastIndexOf("\nsankey"));
    expect(Object.keys(nodeColors).sort()).toEqual(sankeyNodeNames(body).sort());
    expect(text).toMatch(/Take these colors in order: (`#[0-9a-f]{6}`(, )?){8}\./);
  });
});
