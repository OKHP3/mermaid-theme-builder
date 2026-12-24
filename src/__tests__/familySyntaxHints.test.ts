import { createMermaid } from "mermaid";
import { describe, expect, it } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { SYNTAX_GUIDES } from "@/data/syntax-guides";
import { detectDiagram } from "@/lib/detector";
import { getFamilySyntaxHint } from "@/lib/family-syntax-hints";

const engine = createMermaid({ deterministicIds: true });

describe("syntax tips", () => {
  it("covers every type but info, which only prints the version", () => {
    const without = DIAGRAM_CAPABILITIES.filter(({ id }) => !getFamilySyntaxHint(id));
    expect(without.map(({ id }) => id)).toEqual(["info"]);
    expect(getFamilySyntaxHint("unknown")).toBeNull();
  });

  it.each(Object.entries(SYNTAX_GUIDES))(
    "draws the %s sample without a warning",
    async (id, { sample }) => {
      const { family, warnings } = detectDiagram(sample);
      expect({ family, warnings }).toEqual({ family: id, warnings: [] });
      expect((await engine.render(`sample-${id}`, sample)).svg).toContain("<svg");
    }
  );

  it("takes the name, the class support and the note from the registry", () => {
    const { displayName, classDef, notes } = DIAGRAM_CAPABILITIES.find(({ id }) => id === "gantt")!;
    expect(getFamilySyntaxHint("gantt")).toEqual({
      name: displayName,
      sample: SYNTAX_GUIDES.gantt.sample,
      classDef,
      notes,
    });
  });
});
