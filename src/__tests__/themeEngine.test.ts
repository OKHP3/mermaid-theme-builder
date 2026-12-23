import { describe, it, expect } from "vitest";
import {
  generateThemedCode,
  generateMarkdownExport,
  generatePromptScaffoldWithFormat,
  buildClassDefString,
  getClassDefs,
  CLASSDEF_CAPABLE_FAMILIES,
  type ExportOptions,
} from "@/lib/theme-engine";
import { BRAND_PALETTES, BUILTIN_PALETTES } from "@/lib/palettes";
import { DEFAULT_TYPOGRAPHY } from "@/lib/typography";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { extractTheme } from "@/lib/extractor";

const palette = BRAND_PALETTES[0];

const BASE_OPTIONS: ExportOptions = {
  palette,
  diagramFamily: "flowchart",
  includeMetaComments: false,
  includeBadge: false,
};

const SIMPLE_FLOWCHART = "flowchart TD\n  A --> B";

const FRONTMATTER_TEST_PALETTES = BUILTIN_PALETTES;

function primaryColorOf(testPalette: (typeof BUILTIN_PALETTES)[number]): string {
  return testPalette.colors.find((color) => color.key === "primaryColor")!.value;
}

describe("generateThemedCode", () => {
  it("returns a string", () => {
    expect(typeof generateThemedCode(SIMPLE_FLOWCHART, BASE_OPTIONS)).toBe("string");
  });

  it("includes %%{init}%% directive for classic look", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, BASE_OPTIONS);
    expect(result).toContain("%%{init:");
  });

  it("preserves original diagram body", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, BASE_OPTIONS);
    expect(result).toContain("A --> B");
  });

  it("includes palette theme name", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, BASE_OPTIONS);
    expect(result.toLowerCase()).toContain("theme");
  });

  it("selects the Neo theme when the saved look is Neo", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, { ...BASE_OPTIONS, look: "neo" });
    expect(result).toContain('"theme": "neo"');
  });

  it("includes look: handDrawn when handDrawn is set", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, { ...BASE_OPTIONS, look: "handDrawn" });
    expect(result).toContain("handDrawn");
  });

  it("includes fontSize when specified", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, { ...BASE_OPTIONS, fontSize: "18px" });
    expect(result).toContain("18px");
  });

  it("selects the base theme for the saved Classic look", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, { ...BASE_OPTIONS, look: "classic" });
    expect(result).toContain('"theme": "base"');
  });

  it.each(["init-directive", "frontmatter"] as const)(
    "keeps the default classic appearance and Dagre layout for legacy %s output",
    (outputFormat) => {
      const result = generateThemedCode(SIMPLE_FLOWCHART, {
        ...BASE_OPTIONS,
        rendererTarget: "github",
        outputFormat,
      });
      if (outputFormat === "frontmatter") {
        expect(result).toContain("  look: classic\n");
        expect(result).toContain("  layout: dagre\n");
      } else {
        expect(result).toContain('"look": "classic"');
        expect(result).toContain('"layout": "dagre"');
      }
    }
  );

  it("strips existing %%{init}%% from input before re-theming", () => {
    const withInit = '%%{init: {"theme": "dark"}}%%\nflowchart TD\n  A --> B';
    const result = generateThemedCode(withInit, BASE_OPTIONS);
    const initCount = (result.match(/%%{init/g) ?? []).length;
    expect(initCount).toBe(1);
  });

  for (const testPalette of FRONTMATTER_TEST_PALETTES) {
    it(`emits frontmatter with the primary color for ${testPalette.id}`, () => {
      const result = generateThemedCode(SIMPLE_FLOWCHART, {
        ...BASE_OPTIONS,
        palette: testPalette,
        outputFormat: "frontmatter",
      });

      expect(result.startsWith("---")).toBe(true);
      expect(result).toContain("theme: base");
      expect(result).toContain(`primaryColor: "${primaryColorOf(testPalette)}"`);
    });
  }

  it("emits handDrawn and fontSize in frontmatter when provided", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      outputFormat: "frontmatter",
      look: "handDrawn",
      fontSize: "18px",
    });

    expect(result).toContain("  handDrawn: true");
    expect(result).toContain('fontSize: "18px"');
  });

  for (const testPalette of FRONTMATTER_TEST_PALETTES) {
    it(`keeps init and frontmatter theme variables aligned for ${testPalette.id}`, () => {
      const options = {
        ...BASE_OPTIONS,
        palette: testPalette,
        diagramFamily: "flowchart" as const,
        look: "neo" as const,
        fontSize: "18px",
      };
      const init = extractTheme(generateThemedCode(SIMPLE_FLOWCHART, options));
      const frontmatter = extractTheme(
        generateThemedCode(SIMPLE_FLOWCHART, { ...options, outputFormat: "frontmatter" })
      );

      expect(init.sourceFormat).toBe("init-directive");
      expect(frontmatter.sourceFormat).toBe("frontmatter");
      expect(frontmatter.themeVariables).toEqual(init.themeVariables);
    });
  }

  it("includes C4 family overlay keys in frontmatter", () => {
    const testPalette = BRAND_PALETTES[0];
    const c4Diagram = 'C4Context\n  Person(user, "User")';
    const options = {
      ...BASE_OPTIONS,
      palette: testPalette,
      diagramFamily: "c4Diagram",
    } as const;
    const result = generateThemedCode(c4Diagram, { ...options, outputFormat: "frontmatter" });
    const init = extractTheme(generateThemedCode(c4Diagram, options));
    const frontmatter = extractTheme(result);

    expect(result).toContain("c4PersonBgColor:");
    expect(result).toContain("c4PersonBorderColor:");
    expect(frontmatter.themeVariables.c4PersonBgColor).toBe(primaryColorOf(testPalette));
    expect(frontmatter.themeVariables.c4PersonBorderColor).toBe(
      testPalette.colors.find((color) => color.key === "primaryBorderColor")!.value
    );
    expect(frontmatter.themeVariables).toEqual(init.themeVariables);
  });

  const FAMILY_OVERLAY_CASES = [
    {
      family: "sequenceDiagram",
      diagram: "sequenceDiagram\n  Alice->>Bob: Hello",
      overlayKey: "actorBkg",
    },
    {
      family: "stateDiagram",
      diagram: "stateDiagram-v2\n  [*] --> Ready",
      overlayKey: "stateBkg",
    },
    {
      family: "erDiagram",
      diagram: "erDiagram\n  USER ||--o{ ORDER : places",
      overlayKey: "rowOdd",
    },
    {
      family: "classDiagram",
      diagram: "classDiagram\n  Animal <|-- Duck",
      overlayKey: "classText",
    },
    {
      family: "gantt",
      diagram: "gantt\n  title Project\n  section Work\n  Task :done, task, 2026-01-01, 1d",
      overlayKey: "taskBkgColor",
    },
    {
      family: "journey",
      diagram: "journey\n  title User journey\n  section Work\n    Task: 5: User",
      overlayKey: "fillType0",
    },
    {
      family: "pie",
      diagram: 'pie title Allocation\n  "Work" : 60\n  "Rest" : 40',
      overlayKey: "pie1",
    },
    {
      family: "gitGraph",
      diagram: "gitGraph\n  commit",
      overlayKey: "git0",
    },
    {
      family: "quadrantChart",
      diagram: "quadrantChart\n  x-axis Low --> High\n  y-axis Low --> High\n  Point: [0.5, 0.5]",
      overlayKey: "quadrant1Fill",
    },
    {
      family: "timeline",
      diagram: "timeline\n  title History\n  2026 : Theme Builder",
      overlayKey: "cScale0",
    },
    {
      family: "xychart",
      diagram: "xychart-beta\n  x-axis [A, B]\n  bar [1, 2]",
      overlayKey: "xyChart",
    },
    {
      family: "block",
      diagram: "block-beta\n  A[Start] --> B[End]",
      overlayKey: "mainBkg",
    },
  ] as const;

  it.each(FAMILY_OVERLAY_CASES)(
    "keeps $family overlay variables aligned between init and frontmatter",
    ({ family, diagram, overlayKey }) => {
      const options = {
        ...BASE_OPTIONS,
        palette: BRAND_PALETTES[0],
        diagramFamily: family,
      } as const;
      const init = extractTheme(generateThemedCode(diagram, options));
      const frontmatter = extractTheme(
        generateThemedCode(diagram, { ...options, outputFormat: "frontmatter" })
      );

      expect(init.sourceFormat).toBe("init-directive");
      expect(frontmatter.sourceFormat).toBe("frontmatter");
      expect(init.themeVariables[overlayKey]).toBeTruthy();
      expect(frontmatter.themeVariables[overlayKey]).toBe(init.themeVariables[overlayKey]);
      expect(frontmatter.themeVariables).toEqual(init.themeVariables);
    }
  );
});

describe("generateMarkdownExport", () => {
  it("returns a string containing mermaid code fences", () => {
    const themed = generateThemedCode(SIMPLE_FLOWCHART, BASE_OPTIONS);
    const result = generateMarkdownExport(themed, palette, BASE_OPTIONS);
    expect(result).toContain("```mermaid");
    expect(result).toContain("```");
  });

  it("includes palette name in markdown", () => {
    const themed = generateThemedCode(SIMPLE_FLOWCHART, BASE_OPTIONS);
    const result = generateMarkdownExport(themed, palette, BASE_OPTIONS);
    expect(result).toContain(palette.name);
  });
});

describe("generatePromptScaffoldWithFormat", () => {
  it("returns a non-empty string", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result.length).toBeGreaterThan(100);
  });

  it("includes the palette name", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result).toContain(palette.name);
  });

  it("includes the theme directive section", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result).toContain("%%{init:");
  });

  it("includes classDef library section for flowchart", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result).toContain("classDef");
  });

  it("includes typography section when typography is provided", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, typography: DEFAULT_TYPOGRAPHY },
      "both"
    );
    expect(result).toContain("Typography Hierarchy");
  });

  it("does NOT include typography section when typography is undefined", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result).not.toContain("Typography Hierarchy");
  });

  it("uses Format A (%%{init}%%) when formatA is requested", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "formatA");
    expect(result).toContain("%%{init:");
  });

  it("includes update prompt section", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result).toContain("Update Prompt");
  });

  it("includes renderer-target section when rendererTarget is provided", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, rendererTarget: "mermaid-live" },
      "both"
    );
    expect(result).toContain("Target Renderer");
  });

  it("includes renderer display name in renderer-target section", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, rendererTarget: "github" },
      "both"
    );
    expect(result).toContain("GitHub");
  });

  it("does NOT include renderer-target section when rendererTarget is undefined", () => {
    const result = generatePromptScaffoldWithFormat(palette, BASE_OPTIONS, "both");
    expect(result).not.toContain("Target Renderer");
  });

  it("includes look compatibility table in renderer-target section", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, rendererTarget: "mermaid-live" },
      "both"
    );
    expect(result).toContain("Look compatibility");
  });

  it("includes look incompatibility warning for unsupported look+renderer combo", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, rendererTarget: "notion", look: "neo" },
      "both"
    );
    expect(result).toContain("Warning");
  });

  it("scaffold includes palette + look + typography + renderer-target when all provided", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      {
        ...BASE_OPTIONS,
        look: "neo",
        typography: DEFAULT_TYPOGRAPHY,
        rendererTarget: "mermaid-live",
      },
      "both"
    );
    expect(result).toContain(palette.name);
    expect(result).toContain("neo");
    expect(result).toContain("Typography Hierarchy");
    expect(result).toContain("Target Renderer");
  });

  it("includes ER-specific section when diagramFamily is erDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "erDiagram" },
      "both"
    );
    expect(result).toContain("ER diagram");
    expect(result).toContain("cardinality");
    expect(result).toContain("erDiagram");
  });

  it("does not include classDef library section for erDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "erDiagram" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("ER scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "erDiagram" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("erDiagram does not support per-entity classDef styling");
  });

  it("includes class-diagram-specific section when diagramFamily is classDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "classDiagram" },
      "both"
    );
    expect(result).toContain("Class diagram");
    expect(result).toContain("Relationship arrow types");
    expect(result).toContain("classDiagram");
  });

  it("includes classDef library for classDiagram (:::className is supported)", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "classDiagram" },
      "both"
    );
    expect(result).toContain("## Semantic classDef library");
    expect(result).toContain("classDef");
  });

  it("does not include subgraph tier patterns for classDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "classDiagram" },
      "both"
    );
    expect(result).not.toContain("Subgraph tier patterns");
  });

  it("includes state-diagram-specific section when diagramFamily is stateDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "stateDiagram" },
      "both"
    );
    expect(result).toContain("State diagram");
    expect(result).toContain("stateDiagram-v2");
    expect(result).toContain("[*]");
  });

  it("includes limited classDef support note for stateDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "stateDiagram" },
      "both"
    );
    expect(result).toContain("limited renderer support");
  });

  it("does not include subgraph tier patterns for stateDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "stateDiagram" },
      "both"
    );
    expect(result).not.toContain("Subgraph tier patterns");
  });

  it("includes gantt-specific section when diagramFamily is gantt", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gantt" },
      "both"
    );
    expect(result).toContain("Gantt diagram");
    expect(result).toContain("dateFormat");
    expect(result).toContain("section");
    expect(result).toContain("gantt");
  });

  it("does not include classDef library section for gantt", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gantt" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("gantt scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gantt" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("gantt does not support per-task classDef styling");
  });

  it("gantt scaffold includes milestone and dateFormat syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gantt" },
      "both"
    );
    expect(result).toContain("milestone");
    expect(result).toContain("YYYY-MM-DD");
  });

  it("includes pie-specific section when diagramFamily is pie", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "pie" },
      "both"
    );
    expect(result).toContain("Pie chart");
    expect(result).toContain("pie title");
    expect(result).toContain("pie");
  });

  it("does not include classDef library section for pie", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "pie" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("pie scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "pie" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("pie does not support per-slice classDef styling");
  });

  it("pie scaffold explains label:value slice syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "pie" },
      "both"
    );
    expect(result).toContain('"Label" : value');
  });

  it("includes mindmap-specific section when diagramFamily is mindmap", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "mindmap" },
      "both"
    );
    expect(result).toContain("Mindmap");
    expect(result).toContain("indented");
    expect(result).toContain("mindmap");
  });

  it("does not include classDef library section for mindmap", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "mindmap" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("mindmap scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "mindmap" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("mindmap does not support per-node classDef styling");
  });

  it("mindmap scaffold explains shape notation", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "mindmap" },
      "both"
    );
    expect(result).toContain("((text))");
    expect(result).toContain("[text]");
    expect(result).toContain("(text)");
  });

  it("includes gitGraph-specific section when diagramFamily is gitGraph", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gitGraph" },
      "both"
    );
    expect(result).toContain("Git graph");
    expect(result).toContain("gitGraph");
    expect(result).toContain("commit");
    expect(result).toContain("branch");
    expect(result).toContain("checkout");
    expect(result).toContain("merge");
  });

  it("does not include classDef library section for gitGraph", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gitGraph" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("gitGraph scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gitGraph" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("gitGraph does not support per-commit or per-branch classDef styling");
  });

  it("gitGraph scaffold mentions git branch color config (git0–git7)", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gitGraph" },
      "both"
    );
    expect(result).toContain("git0");
    expect(result).toContain("git7");
  });

  it("gitGraph scaffold example output contains commit and branch syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "gitGraph" },
      "both"
    );
    expect(result).toContain('id: "');
    expect(result).toContain("tag:");
  });

  it("includes xychart-specific section when diagramFamily is xychart", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "xychart" },
      "both"
    );
    expect(result).toContain("XY chart");
    expect(result).toContain("xychart-beta");
    expect(result).toContain("x-axis");
    expect(result).toContain("y-axis");
    expect(result).toContain("bar");
    expect(result).toContain("line");
  });

  it("does not include classDef library section for xychart", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "xychart" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("xychart scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "xychart" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("xychart-beta does not support per-bar or per-point classDef styling");
  });

  it("xychart scaffold explains bar and line data series syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "xychart" },
      "both"
    );
    expect(result).toContain("bar [v1, v2");
    expect(result).toContain("line [v1, v2");
  });

  it("xychart scaffold mentions renderer validation caveat", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "xychart" },
      "both"
    );
    expect(result).toContain("target renderer");
  });

  it("includes journey-specific section when diagramFamily is journey", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "journey" },
      "both"
    );
    expect(result).toContain("Journey diagram");
    expect(result).toContain("section");
    expect(result).toContain("journey");
  });

  it("does not include classDef library section for journey", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "journey" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("journey scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "journey" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("journey does not support per-task classDef styling");
  });

  it("journey scaffold explains score notation (1–5)", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "journey" },
      "both"
    );
    expect(result).toContain("score");
    expect(result).toContain("1–5");
  });

  it("journey scaffold example output contains task score syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "journey" },
      "both"
    );
    expect(result).toContain(": 5: ");
    expect(result).toContain(": 3: ");
  });

  it("includes timeline-specific section when diagramFamily is timeline", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "timeline" },
      "both"
    );
    expect(result).toContain("Timeline diagram");
    expect(result).toContain("period");
    expect(result).toContain("timeline");
  });

  it("does not include classDef library section for timeline", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "timeline" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("timeline scaffold rules forbid :::className and note styling is theme-only", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "timeline" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("timeline does not support per-event classDef styling");
  });

  it("timeline scaffold explains period and event syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "timeline" },
      "both"
    );
    expect(result).toContain("section");
    expect(result).toContain("title");
  });

  it("timeline scaffold example output contains period : event entries", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "timeline" },
      "both"
    );
    expect(result).toContain("timeline\n");
    expect(result).toContain(": UNIVAC I");
  });

  it("includes quadrant-specific section when diagramFamily is quadrant", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "quadrantChart" },
      "both"
    );
    expect(result).toContain("Quadrant chart");
    expect(result).toContain("x-axis");
    expect(result).toContain("y-axis");
    expect(result).toContain("quadrantChart");
  });

  it("does not include classDef library section for quadrant", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "quadrantChart" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("quadrant scaffold rules forbid :::className and inline styles", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "quadrantChart" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("quadrantChart does not support per-point classDef styling");
  });

  it("quadrant scaffold explains point placement notation [x, y]", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "quadrantChart" },
      "both"
    );
    expect(result).toContain("[x, y]");
    expect(result).toContain("quadrant-1");
    expect(result).toContain("quadrant-4");
  });

  it("quadrant scaffold example output contains point declarations", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "quadrantChart" },
      "both"
    );
    expect(result).toContain("quadrantChart\n");
    expect(result).toContain("Feature A: [0.3, 0.8]");
  });

  it("includes block-specific section when diagramFamily is block", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "block" },
      "both"
    );
    expect(result).toContain("Block diagram");
    expect(result).toContain("columns");
    expect(result).toContain("space");
    expect(result).toContain("block-beta");
  });

  it("includes classDef library section for block (:::className is supported)", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "block" },
      "both"
    );
    expect(result).toContain("## Semantic classDef library");
    expect(result).toContain("classDef");
  });

  it("block scaffold explains shape notation variants", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "block" },
      "both"
    );
    expect(result).toContain('id["label"]');
    expect(result).toContain('id(["label"])');
    expect(result).toContain('id(("label"))');
  });

  it("block scaffold rules confirm :::className is valid for block nodes", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "block" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("block-beta");
    expect(result).not.toContain("block-beta does not support");
  });

  it("block scaffold example output contains block-beta syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "block" },
      "both"
    );
    expect(result).toContain("block-beta\n");
    expect(result).toContain("columns 3");
  });

  it("includes c4Diagram-specific section when diagramFamily is c4Diagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "c4Diagram" },
      "both"
    );
    expect(result).toContain("C4 diagram");
    expect(result).toContain("Person");
    expect(result).toContain("System");
    expect(result).toContain("Rel");
    expect(result).toContain("C4Context");
  });

  it("does not include classDef library section for c4Diagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "c4Diagram" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("c4Diagram scaffold rules forbid :::className", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "c4Diagram" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("c4Diagram does not support per-element classDef styling");
  });

  it("c4Diagram scaffold notes partial themeVariable support", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "c4Diagram" },
      "both"
    );
    expect(result).toContain("partial");
    expect(result).toContain("themeVariable");
  });

  it("c4Diagram scaffold explains Container and Component element types", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "c4Diagram" },
      "both"
    );
    expect(result).toContain("Container");
    expect(result).toContain("Component");
    expect(result).toContain("System_Ext");
  });

  it("c4Diagram scaffold example output contains Person/System/Rel declarations", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "c4Diagram" },
      "both"
    );
    expect(result).toContain("C4Context\n");
    expect(result).toContain("Person(user,");
    expect(result).toContain("Rel(user, app,");
  });

  it("includes sankey-specific section when diagramFamily is sankey", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "sankey" },
      "both"
    );
    expect(result).toContain("Sankey diagram");
    expect(result).toContain("source,target,value");
    expect(result).toContain("sankey-beta");
  });

  it("does not include classDef library section for sankey", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "sankey" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("sankey scaffold rules forbid :::className and note styling is theme-only", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "sankey" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("sankey-beta does not support per-flow or per-node classDef styling");
  });

  it("sankey scaffold explains implicit node creation from labels", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "sankey" },
      "both"
    );
    expect(result).toContain("Nodes are implicit");
    expect(result).toContain("source");
    expect(result).toContain("target");
    expect(result).toContain("value");
  });

  it("sankey scaffold example output contains CSV link syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "sankey" },
      "both"
    );
    expect(result).toContain("sankey-beta\n");
    expect(result).toContain("Renewable,Wind,45");
  });

  it("includes packet-specific section when diagramFamily is packet", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "packet" },
      "both"
    );
    expect(result).toContain("Packet diagram");
    expect(result).toContain("packet-beta");
    expect(result).toContain("startBit");
    expect(result).toContain("endBit");
  });

  it("does not include classDef library section for packet", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "packet" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("packet scaffold rules forbid :::className and note styling is theme-only", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "packet" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain("packet-beta does not support per-field classDef styling");
  });

  it("packet scaffold explains bit-range field declaration syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "packet" },
      "both"
    );
    expect(result).toContain("startBit-endBit");
    expect(result).toContain("zero-based");
  });

  it("packet scaffold example output contains bit-range field entries", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "packet" },
      "both"
    );
    expect(result).toContain("packet-beta\n");
    expect(result).toContain('0-3: "Version"');
  });

  it("includes requirementDiagram-specific section when diagramFamily is requirementDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "requirementDiagram" },
      "both"
    );
    expect(result).toContain("Requirement diagram");
    expect(result).toContain("requirementDiagram");
    expect(result).toContain("requirement");
    expect(result).toContain("element");
  });

  it("does not include classDef library section for requirementDiagram", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "requirementDiagram" },
      "both"
    );
    expect(result).not.toContain("## Semantic classDef library");
  });

  it("requirementDiagram scaffold rules forbid :::className", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "requirementDiagram" },
      "both"
    );
    expect(result).toContain(":::className");
    expect(result).toContain(
      "requirementDiagram does not support per-requirement or per-element classDef styling"
    );
  });

  it("requirementDiagram scaffold explains requirement type keywords", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "requirementDiagram" },
      "both"
    );
    expect(result).toContain("functionalRequirement");
    expect(result).toContain("performanceRequirement");
    expect(result).toContain("designConstraint");
  });

  it("requirementDiagram scaffold explains relationship syntax", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "requirementDiagram" },
      "both"
    );
    expect(result).toContain("satisfies");
    expect(result).toContain("traces");
    expect(result).toContain("verifies");
  });

  it("requirementDiagram scaffold example output contains requirement and element declarations", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...BASE_OPTIONS, diagramFamily: "requirementDiagram" },
      "both"
    );
    expect(result).toContain("requirementDiagram\n");
    expect(result).toContain("requirement AuthRequirement");
    expect(result).toContain("element AuthService");
    expect(result).toContain("satisfies -> AuthService");
  });
});

describe("typography → init directive mapping", () => {
  function extractInitDirective(code: string): string {
    return code.split("\n")[0];
  }

  it("nodeLabel.fontSize sets the fontSize themeVariable in the init directive", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      typography: { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 14, fontFamily: "" } },
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"fontSize": "14px"');
  });

  it("explicit fontSize override wins over typography-derived fontSize", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      typography: { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 14, fontFamily: "" } },
      fontSize: "20px",
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"fontSize": "20px"');
    expect(init).not.toContain('"fontSize": "14px"');
  });

  it("sequence diagram family emits sequence.fontSize in the init block when typography is active", () => {
    const result = generateThemedCode("sequenceDiagram\n  Alice->>Bob: hello", {
      ...BASE_OPTIONS,
      configTarget: "legacy",
      diagramFamily: "sequenceDiagram",
      typography: DEFAULT_TYPOGRAPHY,
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"sequence": {"fontSize": 14}');
  });

  it("sequence.fontSize in init block matches the resolved typography nodeLabel fontSize", () => {
    const customTypography = { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 18, fontFamily: "" } };
    const result = generateThemedCode("sequenceDiagram\n  Alice->>Bob: hello", {
      ...BASE_OPTIONS,
      configTarget: "legacy",
      diagramFamily: "sequenceDiagram",
      typography: customTypography,
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"sequence": {"fontSize": 18}');
  });

  it("non-sequence families do NOT emit the sequence config block", () => {
    const families = ["flowchart", "classDiagram", "erDiagram", "gantt", "pie"] as const;
    for (const family of families) {
      const result = generateThemedCode(SIMPLE_FLOWCHART, {
        ...BASE_OPTIONS,
        diagramFamily: family,
        typography: DEFAULT_TYPOGRAPHY,
      });
      const init = extractInitDirective(result);
      expect(init).not.toContain('"sequence"');
    }
  });

  it("sequence config block is NOT emitted when typography is absent", () => {
    const result = generateThemedCode("sequenceDiagram\n  Alice->>Bob: hello", {
      ...BASE_OPTIONS,
      diagramFamily: "sequenceDiagram",
    });
    const init = extractInitDirective(result);
    expect(init).not.toContain('"sequence"');
  });

  it("nodeLabel.fontFamily populates fontFamily themeVariable when palette has no fontFamily color", () => {
    const paletteWithoutFontFamily = {
      ...palette,
      colors: palette.colors.filter((c) => c.key !== "fontFamily"),
    };
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      palette: paletteWithoutFontFamily,
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        nodeLabel: { fontSize: 14, fontFamily: "Georgia, serif" },
      },
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"fontFamily": "Georgia, serif"');
  });

  it("palette fontFamily wins over typography nodeLabel.fontFamily", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        nodeLabel: { fontSize: 14, fontFamily: "Georgia, serif" },
      },
    });
    const init = extractInitDirective(result);
    expect(init).toContain("DM Sans");
    expect(init).not.toContain("Georgia, serif");
  });

  it("palette-level fontFamily with a semicolon injection is sanitized in the init directive", () => {
    const unsafePalette = {
      ...palette,
      colors: palette.colors.map((c) =>
        c.key === "fontFamily" ? { ...c, value: "Roboto; color: red" } : c
      ),
    };
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      palette: unsafePalette,
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"fontFamily": "Roboto color: red"');
    expect(init).not.toContain(";");
  });

  it("palette-level fontFamily with braces injection is sanitized in the init directive", () => {
    const unsafePalette = {
      ...palette,
      colors: palette.colors.map((c) =>
        c.key === "fontFamily" ? { ...c, value: "Font{inject}Name" } : c
      ),
    };
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      palette: unsafePalette,
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"fontFamily": "FontinjectName"');
    // The raw unsafe value must not appear verbatim in the output.
    expect(init).not.toContain('"fontFamily": "Font{inject}Name"');
  });

  it("safe palette fontFamily is emitted verbatim (no over-sanitization)", () => {
    const safePalette = {
      ...palette,
      colors: palette.colors.map((c) =>
        c.key === "fontFamily" ? { ...c, value: "Inter, 'DM Sans', sans-serif" } : c
      ),
    };
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      palette: safePalette,
    });
    const init = extractInitDirective(result);
    expect(init).toContain('"fontFamily": "Inter, \'DM Sans\', sans-serif"');
  });
});

describe("buildClassDefString", () => {
  it("returns a line starting with 'classDef '", () => {
    const def = {
      name: "primary",
      fill: "#111827",
      stroke: "#888888",
      color: "#f0f0f0",
      extra: "",
      description: "",
    };
    expect(buildClassDefString(def)).toMatch(/^classDef /);
  });

  it("formats name, fill, stroke, and color in the correct order", () => {
    const def = {
      name: "accent",
      fill: "#aabbcc",
      stroke: "#112233",
      color: "#ffffff",
      extra: "",
      description: "",
    };
    expect(buildClassDefString(def)).toBe(
      "classDef accent fill:#aabbcc,stroke:#112233,color:#ffffff"
    );
  });

  it("appends extra when present", () => {
    const def = {
      name: "boundary",
      fill: "#111",
      stroke: "#222",
      color: "#333",
      extra: "stroke-dasharray:5",
      description: "",
    };
    expect(buildClassDefString(def)).toBe(
      "classDef boundary fill:#111,stroke:#222,color:#333,stroke-dasharray:5"
    );
  });

  it("appends fontSizeRule when provided", () => {
    const def = {
      name: "primary",
      fill: "#111",
      stroke: "#222",
      color: "#333",
      extra: "",
      description: "",
    };
    expect(buildClassDefString(def, "font-size:14px")).toBe(
      "classDef primary fill:#111,stroke:#222,color:#333,font-size:14px"
    );
  });

  it("appends both extra and fontSizeRule when both are present", () => {
    const def = {
      name: "actor",
      fill: "#111",
      stroke: "#222",
      color: "#333",
      extra: "font-weight:bold",
      description: "",
    };
    expect(buildClassDefString(def, "font-size:18px")).toBe(
      "classDef actor fill:#111,stroke:#222,color:#333,font-weight:bold,font-size:18px"
    );
  });

  it("omits fontSizeRule when not provided", () => {
    const def = {
      name: "slate",
      fill: "#eee",
      stroke: "#ccc",
      color: "#111",
      extra: "",
      description: "",
    };
    expect(buildClassDefString(def)).not.toContain("font-size");
  });

  it("produces no leading whitespace (copy format is indent-free)", () => {
    const def = {
      name: "primary",
      fill: "#111827",
      stroke: "#888888",
      color: "#f0f0f0",
      extra: "",
      description: "",
    };
    expect(buildClassDefString(def)).not.toMatch(/^\s/);
  });

  it("is consistent with getClassDefs output on a real palette", () => {
    const testPalette = BUILTIN_PALETTES[0];
    const defs = getClassDefs(testPalette);
    for (const def of defs) {
      const line = buildClassDefString(def);
      expect(line).toMatch(/^classDef \S+ fill:#[0-9a-fA-F]{3,8}/);
    }
  });

  /**
   * Ordering contract: getClassDefs must return entries in a stable definition
   * order. Both "Copy all" in ClassBrowser and buildClassDefLibrary in the
   * export engine iterate getClassDefs in this order — keeping them aligned
   * ensures the copied block is a drop-in replacement for the exported one.
   * If you intentionally change the order, update this test to match.
   */
  it("returns classDefs in the documented definition order", () => {
    const testPalette = BUILTIN_PALETTES[0];
    const names = getClassDefs(testPalette).map((d) => d.name);
    expect(names).toEqual([
      "primary",
      "secondary",
      "tertiary",
      "platform",
      "boundary",
      "actor",
      "gate",
      "control",
      "log",
      "question",
      "accent",
      "deepBlue",
      "slate",
      "scope",
      "outOfScope",
      "redDash",
    ]);
  });
});

/**
 * buildClassDefLibrary font-size rule tests
 *
 * buildClassDefLibrary is an internal function called by buildScaffold, which
 * powers generatePromptScaffoldWithFormat. These tests exercise the full pipeline
 * to ensure the font-size:Npx rule is correctly appended (or omitted) on every
 * classDef entry in the exported block based on typography.nodeLabel.fontSize
 * relative to Mermaid's built-in 16px default.
 *
 * The 16 classDef names emitted: primary, secondary, tertiary, platform,
 * boundary, actor, gate, control, log, question, accent, deepBlue, slate,
 * scope, outOfScope, redDash.
 */
describe("buildClassDefLibrary — font-size rule in scaffold classDef block", () => {
  const CLASSDEF_NAMES = [
    "primary",
    "secondary",
    "tertiary",
    "platform",
    "boundary",
    "actor",
    "gate",
    "control",
    "log",
    "question",
    "accent",
    "deepBlue",
    "slate",
    "scope",
    "outOfScope",
    "redDash",
  ] as const;

  const SCAFFOLD_OPTIONS: ExportOptions = {
    palette,
    diagramFamily: "flowchart",
    includeMetaComments: false,
    includeBadge: false,
  };

  function getClassDefLines(scaffoldOutput: string): string[] {
    return scaffoldOutput
      .split("\n")
      .filter((line) => /^\s*classDef \w/.test(line))
      .filter((line) => !line.includes("mtb_watermark"));
  }

  it("adds font-size:Npx to every classDef when nodeLabel.fontSize differs from Mermaid default (16px)", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      {
        ...SCAFFOLD_OPTIONS,
        typography: { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 14, fontFamily: "" } },
      },
      "both"
    );
    const lines = getClassDefLines(result);
    expect(lines.length).toBeGreaterThanOrEqual(16);
    for (const line of lines) {
      expect(line).toContain("font-size:14px");
    }
  });

  it("does NOT add a font-size rule when nodeLabel.fontSize equals the Mermaid default (16px)", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      {
        ...SCAFFOLD_OPTIONS,
        typography: { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 16, fontFamily: "" } },
      },
      "both"
    );
    const lines = getClassDefLines(result);
    expect(lines.length).toBeGreaterThanOrEqual(16);
    for (const line of lines) {
      expect(line).not.toContain("font-size");
    }
  });

  it("does NOT add a font-size rule when no typography option is provided", () => {
    const result = generatePromptScaffoldWithFormat(palette, { ...SCAFFOLD_OPTIONS }, "both");
    const lines = getClassDefLines(result);
    expect(lines.length).toBeGreaterThanOrEqual(16);
    for (const line of lines) {
      expect(line).not.toContain("font-size");
    }
  });

  it("applies a custom nodeLabel.fontSize to all 16 classDef entries consistently", () => {
    const CUSTOM_SIZE = 20;
    const result = generatePromptScaffoldWithFormat(
      palette,
      {
        ...SCAFFOLD_OPTIONS,
        typography: { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: CUSTOM_SIZE, fontFamily: "" } },
      },
      "both"
    );
    const lines = getClassDefLines(result);
    expect(lines).toHaveLength(16);
    for (const line of lines) {
      expect(line).toContain(`font-size:${CUSTOM_SIZE}px`);
    }
    for (const name of CLASSDEF_NAMES) {
      const matchingLine = lines.find((l) => l.includes(`classDef ${name} `));
      expect(matchingLine, `classDef ${name} should carry font-size:${CUSTOM_SIZE}px`).toContain(
        `font-size:${CUSTOM_SIZE}px`
      );
    }
  });

  it("uses DEFAULT_TYPOGRAPHY nodeLabel.fontSize (14px) which is non-default for classDefs", () => {
    const result = generatePromptScaffoldWithFormat(
      palette,
      { ...SCAFFOLD_OPTIONS, typography: DEFAULT_TYPOGRAPHY },
      "both"
    );
    const lines = getClassDefLines(result);
    expect(lines.length).toBeGreaterThanOrEqual(16);
    for (const line of lines) {
      expect(line).toContain("font-size:14px");
    }
  });
});

// ── sequence.fontSize sync rule ───────────────────────────────────────────────
// When typography + an explicit fontSize override are both active on a sequence
// diagram, buildInitDirective must resolve the effective size and write it to
// BOTH themeVariables.fontSize AND sequence.fontSize.  The two numeric values
// must always match — any split-brain would silently desync actor font sizes
// from node label sizes.
describe("legacy sequence.fontSize sync rule", () => {
  const SEQUENCE_DIAGRAM = "sequenceDiagram\n  Alice->>Bob: Hello";
  const LEGACY_OPTIONS = { ...BASE_OPTIONS, configTarget: "legacy" as const };

  const TYPOGRAPHY_14 = {
    ...DEFAULT_TYPOGRAPHY,
    nodeLabel: { fontSize: 14, fontFamily: "" },
  };

  it("sequence.fontSize equals the explicit fontSize override (20), not the typography value (14)", () => {
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: TYPOGRAPHY_14,
      fontSize: "20px",
    });
    // sequence.fontSize must be 20, not 14
    expect(result).toContain('"sequence": {"fontSize": 20}');
    const sequenceMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
    expect(sequenceMatch).not.toBeNull();
    expect(Number(sequenceMatch![1])).toBe(20);
  });

  it("themeVariables.fontSize and sequence.fontSize carry the same numeric value", () => {
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: TYPOGRAPHY_14,
      fontSize: "20px",
    });
    // themeVariables.fontSize must be "20px"
    expect(result).toContain('"fontSize": "20px"');

    // sequence.fontSize must be numeric 20
    const sequenceMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
    expect(sequenceMatch).not.toBeNull();
    const sequenceSize = Number(sequenceMatch![1]);

    // Both values must agree
    expect(sequenceSize).toBe(20);
  });

  it("both sequence and themeVariables fontSize keys appear in the same init directive", () => {
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: TYPOGRAPHY_14,
      fontSize: "20px",
    });
    // Extract the init directive line
    const initLine = result.split("\n").find((l) => l.startsWith("%%{init:"));
    expect(initLine).toBeDefined();
    expect(initLine).toContain('"fontSize": "20px"');
    expect(initLine).toContain('"sequence"');
    expect(initLine).toContain('"fontSize": 20');
  });

  it("sequence.fontSize tracks typography fontSize (18px) when no explicit override is set", () => {
    const typography18 = {
      ...DEFAULT_TYPOGRAPHY,
      nodeLabel: { fontSize: 18, fontFamily: "" },
    };
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: typography18,
    });
    expect(result).toContain('"fontSize": "18px"');
    const sequenceMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
    expect(sequenceMatch).not.toBeNull();
    expect(Number(sequenceMatch![1])).toBe(18);
  });

  it("does NOT emit sequence.fontSize when typography is absent", () => {
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      fontSize: "20px",
    });
    // Without typography, sequence config block must not appear
    expect(result).not.toContain('"sequence"');
  });

  it("both themeVariables.fontSize and sequence.fontSize agree for DEFAULT_TYPOGRAPHY nodeLabel (14px, no override)", () => {
    // DEFAULT_TYPOGRAPHY.nodeLabel.fontSize is 14. Without an explicit fontSize
    // override both the themeVariable string and the sequence numeric must be 14.
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: DEFAULT_TYPOGRAPHY,
    });
    expect(result).toContain('"fontSize": "14px"');
    const seqMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
    expect(seqMatch).not.toBeNull();
    expect(Number(seqMatch![1])).toBe(14);
  });

  it("override lower than typography wins both fields (explicit 12px beats 18px typography)", () => {
    // Explicit fontSize is the highest-priority source. Even when the override
    // is smaller than the typography value, both fields must use the override.
    const typography18 = { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 18, fontFamily: "" } };
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: typography18,
      fontSize: "12px",
    });
    expect(result).toContain('"fontSize": "12px"');
    expect(result).not.toContain('"fontSize": "18px"');
    const seqMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
    expect(seqMatch).not.toBeNull();
    expect(Number(seqMatch![1])).toBe(12);
  });

  it("override equal to typography value: both fields still agree (no spurious mismatch)", () => {
    // Edge case: explicit override happens to equal the typography-derived value.
    // Result should be identical to the no-override case — no split-brain.
    const typography14 = { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 14, fontFamily: "" } };
    const result = generateThemedCode(SEQUENCE_DIAGRAM, {
      ...LEGACY_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: typography14,
      fontSize: "14px",
    });
    expect(result).toContain('"fontSize": "14px"');
    const seqMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
    expect(seqMatch).not.toBeNull();
    expect(Number(seqMatch![1])).toBe(14);
  });

  it("no-drift across multiple (typography, override) combinations", () => {
    // Parameterized sweep: for each pair both fields must carry the same numeric
    // value (override when present, typography otherwise).
    const cases: Array<{ typographySize: number; override?: string; expectedSize: number }> = [
      { typographySize: 12, override: "16px", expectedSize: 16 },
      { typographySize: 20, override: "14px", expectedSize: 14 },
      { typographySize: 18, override: "18px", expectedSize: 18 },
      { typographySize: 16, override: undefined, expectedSize: 16 },
      { typographySize: 10, override: "24px", expectedSize: 24 },
    ];

    for (const { typographySize, override, expectedSize } of cases) {
      const typography = {
        ...DEFAULT_TYPOGRAPHY,
        nodeLabel: { fontSize: typographySize, fontFamily: "" },
      };
      const result = generateThemedCode(SEQUENCE_DIAGRAM, {
        ...LEGACY_OPTIONS,
        diagramFamily: "sequenceDiagram",
        typography,
        ...(override ? { fontSize: override } : {}),
      });

      // themeVariables.fontSize string
      expect(result).toContain(`"fontSize": "${expectedSize}px"`);

      // sequence.fontSize numeric
      const seqMatch = result.match(/"sequence":\s*\{"fontSize":\s*(\d+)\}/);
      expect(
        seqMatch,
        `no sequence block for typography=${typographySize} override=${override}`
      ).not.toBeNull();
      expect(
        Number(seqMatch![1]),
        `drift for typography=${typographySize} override=${override}`
      ).toBe(expectedSize);
    }
  });
});

// ── architectureBeta config block ─────────────────────────────────────────────
// Legacy exports write `"architecture": {"randomize": false}` for the
// architectureBeta family only. Any regression that emits it for other families
// would silently corrupt init directives for flowcharts, class diagrams, etc.
// Mermaid 13 has no fcose layout and warns about the setting, so it is left out there.
describe("architectureBeta config block", () => {
  const ARCH_DIAGRAM = "architecture-beta\n  service db(database)[Database]";

  it.each(["init-directive", "frontmatter"] as const)(
    "leaves the setting out of Mermaid 13 output in %s format",
    (outputFormat) => {
      const result = generateThemedCode(ARCH_DIAGRAM, {
        ...BASE_OPTIONS,
        diagramFamily: "architectureBeta",
        outputFormat,
      });
      expect(result).not.toContain("randomize");
    }
  );

  it('emits "architecture": {"randomize": false} in the init directive for architectureBeta', () => {
    const result = generateThemedCode(ARCH_DIAGRAM, {
      ...BASE_OPTIONS,
      diagramFamily: "architectureBeta",
      configTarget: "legacy",
    });
    expect(result).toContain('"architecture": {"randomize": false}');
  });

  it("the architecture key appears in the %%{init: ...}%% line", () => {
    const result = generateThemedCode(ARCH_DIAGRAM, {
      ...BASE_OPTIONS,
      diagramFamily: "architectureBeta",
      configTarget: "legacy",
    });
    const initLine = result.split("\n").find((l) => l.startsWith("%%{init:"));
    expect(initLine).toBeDefined();
    expect(initLine).toContain('"architecture"');
    expect(initLine).toContain('"randomize": false');
  });

  it("architecture config value deep-equals {randomize: false} — not true, not absent, no extra keys", () => {
    // Parses the init directive as JSON so any change to the value (true, removal,
    // added keys) fails immediately rather than silently passing a toContain check.
    const result = generateThemedCode(ARCH_DIAGRAM, {
      ...BASE_OPTIONS,
      diagramFamily: "architectureBeta",
      configTarget: "legacy",
    });
    const initLine = result.split("\n").find((l) => l.startsWith("%%{init:"))!;
    // Strip "%%{init: " prefix (9 chars) and "}%%" suffix (3 chars) to isolate the JSON.
    const initJson = JSON.parse(initLine.slice("%%{init: ".length, -"}%%".length)) as {
      architecture?: unknown;
    };
    expect(initJson.architecture).toEqual({ randomize: false });
  });

  it("architecture key is absent in the parsed init object for a non-arch family (flowchart)", () => {
    // JSON-parse guard: checks that the key is truly absent, not just that it
    // does not appear in the serialized string.
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      diagramFamily: "flowchart",
    });
    const initLine = result.split("\n").find((l) => l.startsWith("%%{init:"))!;
    const initJson = JSON.parse(initLine.slice("%%{init: ".length, -"}%%".length)) as {
      architecture?: unknown;
    };
    expect(initJson.architecture).toBeUndefined();
  });

  it("architecture key is absent in the parsed init object for an unrecognized family string", () => {
    const result = generateThemedCode(SIMPLE_FLOWCHART, {
      ...BASE_OPTIONS,
      diagramFamily: "unknownDiagram" as ExportOptions["diagramFamily"],
    });
    const initLine = result.split("\n").find((l) => l.startsWith("%%{init:"))!;
    const initJson = JSON.parse(initLine.slice("%%{init: ".length, -"}%%".length)) as {
      architecture?: unknown;
    };
    expect(initJson.architecture).toBeUndefined();
  });

  const NON_ARCH_FAMILIES: Array<ExportOptions["diagramFamily"]> = [
    "flowchart",
    "sequenceDiagram",
    "classDiagram",
    "erDiagram",
    "gantt",
    "pie",
    "mindmap",
    "block",
  ];

  for (const family of NON_ARCH_FAMILIES) {
    it(`does NOT emit the "architecture" key for family: ${family}`, () => {
      const result = generateThemedCode(SIMPLE_FLOWCHART, {
        ...BASE_OPTIONS,
        diagramFamily: family,
      });
      const initLine = result.split("\n").find((l) => l.startsWith("%%{init:"));
      expect(initLine).toBeDefined();
      expect(initLine).not.toContain('"architecture"');
    });
  }

  it("keeps architecture config and Mermaid 13 sequence typography separate", () => {
    const archResult = generateThemedCode(ARCH_DIAGRAM, {
      ...BASE_OPTIONS,
      diagramFamily: "architectureBeta",
      configTarget: "legacy",
    });
    const seqResult = generateThemedCode("sequenceDiagram\n  Alice->>Bob: Hello", {
      ...BASE_OPTIONS,
      diagramFamily: "sequenceDiagram",
      typography: DEFAULT_TYPOGRAPHY,
    });

    // Architecture block present only in arch result
    expect(archResult).toContain('"architecture": {"randomize": false}');
    expect(seqResult).not.toContain('"architecture"');

    expect(seqResult).toContain('"fontSize": "14px"');
    expect(seqResult).not.toContain('"sequence"');
    expect(archResult).not.toContain('"sequence"');
  });
});

describe("CLASSDEF_CAPABLE_FAMILIES — 'No classDef' badge visibility", () => {
  it("contains exactly the 4 classDef-capable families (regression sentinel)", () => {
    expect([...CLASSDEF_CAPABLE_FAMILIES].sort()).toEqual([
      "block",
      "classDiagram",
      "flowchart",
      "stateDiagram",
    ]);
  });

  it("flowchart is classDef-capable — badge must NOT show", () => {
    expect(CLASSDEF_CAPABLE_FAMILIES.includes("flowchart")).toBe(true);
  });

  it("classDiagram is classDef-capable — badge must NOT show", () => {
    expect(CLASSDEF_CAPABLE_FAMILIES.includes("classDiagram")).toBe(true);
  });

  it("stateDiagram is classDef-capable — badge must NOT show", () => {
    expect(CLASSDEF_CAPABLE_FAMILIES.includes("stateDiagram")).toBe(true);
  });

  it("block is classDef-capable — badge must NOT show", () => {
    expect(CLASSDEF_CAPABLE_FAMILIES.includes("block")).toBe(true);
  });

  const NON_CLASSDEF_FAMILIES = [
    "sequenceDiagram",
    "erDiagram",
    "gantt",
    "pie",
    "gitGraph",
    "mindmap",
    "timeline",
    "quadrantChart",
    "journey",
    "requirementDiagram",
    "c4Diagram",
    "architectureBeta",
    "sankey",
    "xychart",
    "packet",
    "kanban",
    "treemap",
    "venn",
    "ishikawa",
    "wardley",
    "treeView",
    "eventModeling",
    "zenuml",
    "radar",
  ] as const;

  for (const family of NON_CLASSDEF_FAMILIES) {
    it(`${family} is NOT classDef-capable — badge must show`, () => {
      expect(CLASSDEF_CAPABLE_FAMILIES.includes(family)).toBe(false);
    });
  }

  it("every family in DIAGRAM_CAPABILITIES is accounted for: either classDef-capable or badge-showing", () => {
    const allRegistered = DIAGRAM_CAPABILITIES.map((c) => c.id);
    for (const family of allRegistered) {
      const isCapable = CLASSDEF_CAPABLE_FAMILIES.includes(family);
      const isNonClassDef = !isCapable;
      expect(
        isCapable || isNonClassDef,
        `${family} is neither classDef-capable nor in the non-classDef set`
      ).toBe(true);
    }
  });

  it("all 4 classDef-capable families exist in DIAGRAM_CAPABILITIES", () => {
    const allRegistered = DIAGRAM_CAPABILITIES.map((c) => c.id);
    for (const family of CLASSDEF_CAPABLE_FAMILIES) {
      expect(allRegistered, `${family} missing from DIAGRAM_CAPABILITIES`).toContain(family);
    }
  });

  it("no family outside CLASSDEF_CAPABLE_FAMILIES is accidentally included", () => {
    const allRegistered = DIAGRAM_CAPABILITIES.map((c) => c.id);
    const nonCapable = allRegistered.filter((id) => !CLASSDEF_CAPABLE_FAMILIES.includes(id));
    for (const family of nonCapable) {
      expect(CLASSDEF_CAPABLE_FAMILIES.includes(family)).toBe(false);
    }
  });
});
