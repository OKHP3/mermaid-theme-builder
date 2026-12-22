import mermaid from "mermaid";
import { handDrawn } from "@mermaid-js/plugin-hand-drawn";
import { beforeAll, describe, expect, it } from "vitest";
import { BRAND_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const flowchart = "flowchart LR\n  A[Plan] --> B[Build]";
const palette = {
  ...BRAND_PALETTES[0],
  colors: BRAND_PALETTES[0].colors.map((color) => {
    const values: Record<string, string> = {
      mainBkg: "#123456",
      nodeBorder: "#987654",
      lineColor: "#654321",
      primaryColor: "#345678",
      primaryTextColor: "#cafe01",
      textColor: "#adbe02",
      tertiaryColor: "#8899aa",
      fontFamily: "Courier New",
    };
    return { ...color, value: values[color.key] ?? color.value };
  }),
};

const options: ExportOptions = {
  palette,
  diagramFamily: "flowchart",
  includeMetaComments: false,
  includeBadge: false,
};

describe("Mermaid 13 theme output", () => {
  beforeAll(async () => {
    await mermaid.registerPlugins([handDrawn]);
    mermaid.initialize({ output: { cssVariables: false } });
  });

  it.each(["init-directive", "frontmatter"] as const)(
    "renders the selected node, border, and connector colors using %s",
    async (outputFormat) => {
      const source = generateThemedCode(flowchart, { ...options, outputFormat });
      const { svg, warnings } = await mermaid.render(`palette-${outputFormat}`, source);

      expect(svg).toMatch(/<rect[^>]*fill="#123456"/);
      expect(svg).toMatch(/<rect[^>]*stroke="#987654"/);
      expect(svg).toMatch(/<g class="edgePaths"[^>]*stroke="#654321"/);
      expect(svg).toMatch(/<g class="nodes"[^>]*fill="#adbe02"/);
      expect(svg).toContain('font-family="Courier New"');
      expect(warnings).toEqual([]);
    }
  );

  it("uses native Neo config in the local renderer for a legacy destination", () => {
    const portableOptions = { ...options, rendererTarget: "github", look: "neo" as const };
    const portableSource = generateThemedCode(flowchart, portableOptions);
    const localSource = generateThemedCode(flowchart, {
      ...portableOptions,
      configTarget: "mermaid-13",
    });

    expect(portableSource).toContain('"look": "neo", "layout": "dagre", "theme": "base"');
    expect(localSource).toContain('"theme": "neo"');
    expect(localSource).not.toContain('"look"');
    expect(localSource).not.toContain('"dagre"');
  });

  it("renders typography and the actor color in a sequence diagram", async () => {
    const sequence = "sequenceDiagram\n  Alice->>Bob: Hello";
    const source = generateThemedCode(sequence, {
      ...options,
      diagramFamily: "sequenceDiagram",
      fontSize: "27px",
      advancedMermaidConfig: { htmlLabels: true, deterministicIds: true },
    });
    const { svg, warnings } = await mermaid.render("themed-sequence", source);

    expect(svg).toMatch(/<rect class="actor"[^>]*fill="#345678"/);
    expect(svg).toContain('font-size="27"');
    expect(source).toContain('"deterministicIds": true');
    expect(warnings).toEqual([]);
  });

  it("renders both palette colors on alternating ER attributes", async () => {
    const source = generateThemedCode("erDiagram\n  USER {\n    string id\n    int count\n  }", {
      ...options,
      diagramFamily: "erDiagram",
      outputFormat: "frontmatter",
    });
    const { svg, warnings } = await mermaid.render("themed-er", source);

    expect(svg).toMatch(/<rect[^>]*fill="#123456"/);
    expect(svg).toMatch(/<rect[^>]*fill="#8899aa"/);
    expect(warnings).toEqual([]);
  });

  it("renders the selected person fill and relationship stroke in C4", async () => {
    const c4 =
      'C4Context\n  Person(client, "Client")\n  System(service, "Service")\n  Rel(client, service, "Uses")';
    const source = generateThemedCode(c4, { ...options, diagramFamily: "c4Diagram" });
    const { svg, warnings } = await mermaid.render("themed-c4", source);

    expect(svg).toMatch(/<circle[^>]*fill="#345678"/);
    expect(svg).toMatch(/<path class="c4-rel [^>]*stroke="#654321"/);
    expect(warnings).toEqual([]);
  });

  it.each(["init-directive", "frontmatter"] as const)(
    "renders a hand-drawn outline through native %s",
    async (outputFormat) => {
      const source = generateThemedCode(flowchart, { ...options, look: "handDrawn", outputFormat });
      const { svg, warnings } = await mermaid.render("themed-hand-drawn", source);

      expect(svg).toMatch(/<path[^>]*stroke="#987654"/);
      expect(svg).toMatch(/<path[^>]*stroke="#123456"/);
      expect(warnings).toEqual([]);
    }
  );
});
