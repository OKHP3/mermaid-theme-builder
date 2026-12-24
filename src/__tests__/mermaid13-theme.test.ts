import mermaid from "mermaid";
import { handDrawn } from "@mermaid-js/plugin-hand-drawn";
import { beforeAll, describe, expect, it } from "vitest";
import { SYNTAX_GUIDES } from "@/data/syntax-guides";
import { contrastRatioOf } from "@/lib/contrast";
import type { DiagramFamily } from "@/lib/detector";
import { BRAND_PALETTES, BUILTIN_PALETTES } from "@/lib/palettes";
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
      tertiaryColor: "#223344",
      fontFamily: "Courier New",
    };
    return { ...color, value: values[color.key] ?? color.value };
  }),
};

const options: ExportOptions = {
  palette,
  configTarget: "mermaid-13",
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
    const portableOptions = {
      ...options,
      configTarget: undefined,
      rendererTarget: "github",
      look: "neo" as const,
    };
    const portableSource = generateThemedCode(flowchart, portableOptions);
    const localSource = generateThemedCode(flowchart, { ...portableOptions, forPreview: true });

    expect(portableSource).toContain('"theme": "base", "look": "neo", "layout": "dagre"');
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
    expect(svg).toMatch(/<rect[^>]*fill="#223344"/);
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

describe("the Neo look", () => {
  const neo = (
    family: DiagramFamily,
    theme: typeof palette,
    target: ExportOptions["configTarget"]
  ) =>
    generateThemedCode(SYNTAX_GUIDES[family]!.sample, {
      ...options,
      palette: theme,
      diagramFamily: family,
      look: "neo",
      configTarget: target,
    });

  // Mermaid's own Neo theme outlines nodes from blue to red.
  it.each(Object.keys(SYNTAX_GUIDES) as DiagramFamily[])(
    "draws a %s in the colors of the theme",
    async (family) => {
      const colors = (svg: string) => new Set(svg.match(/#[\da-f]{6}\b/gi));
      for (const theme of BUILTIN_PALETTES) {
        const code = neo(family, theme, "mermaid-13");
        const classic = code.replace('"theme": "neo"', '"theme": "base"');
        const { svg } = await mermaid.render(`neo-${family}`, code);
        const known = colors((await mermaid.render(`classic-${family}`, classic)).svg + code);
        expect([...colors(svg)].filter((color) => !known.has(color))).toEqual([]);
      }
    }
  );

  it.each(BUILTIN_PALETTES)("writes labels that can be read in $id", (theme) => {
    const variables = (family: DiagramFamily, target: ExportOptions["configTarget"]) =>
      JSON.parse(/%%\{init: (.*)\}%%/.exec(neo(family, theme, target))![1]).themeVariables;
    for (const target of ["mermaid-13", "any-version"] as const) {
      const { cScaleLabel0, git0 } = variables("mindmap", target);
      expect(contrastRatioOf(cScaleLabel0, git0)).toBeGreaterThanOrEqual(4.5);
    }
    // Neo writes branch names in node boxes, not on the lanes.
    const git = variables("gitGraph", "mermaid-13");
    const inks = [1, 2, 3, 4, 5, 6, 7].map((slot) => git[`gitBranchLabel${slot}`]);
    for (const ink of [git.gitTextInk, ...inks]) {
      expect(contrastRatioOf(ink, git.mainBkg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
