import { describe, it, expect } from "vitest";
import {
  generateThemedCode,
  generateMarkdownExport,
  buildClassDefString,
  getClassDefs,
  CLASSDEF_CAPABLE_FAMILIES,
  type ExportOptions,
} from "@/lib/theme-engine";
import { generatePromptScaffoldWithFormat } from "@/lib/prompt-scaffold";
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

  it("selects the Neo theme in Mermaid 13, which has no look setting", () => {
    const neo = { ...BASE_OPTIONS, look: "neo" as const };
    const latest = generateThemedCode(SIMPLE_FLOWCHART, { ...neo, configTarget: "mermaid-13" });
    expect(latest).toContain('"theme": "neo"');
    expect(latest).not.toContain('"look"');
    expect(generateThemedCode(SIMPLE_FLOWCHART, neo)).toContain('"theme": "base", "look": "neo"');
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
      configTarget: "mermaid-13",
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
    // An apostrophe is written as an escape, because Mermaid reads a plain one as a quote mark.
    expect(extractTheme(result).themeVariables.fontFamily).toBe("Inter, 'DM Sans', sans-serif");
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
      "actor",
      "channel",
      "app",
      "ai",
      "data",
      "external",
      "control",
      "boundary",
      "log",
      "question",
      "scope",
      "alert",
      "startend",
      "step",
      "system",
      "decision",
      "approval",
      "handoff",
      "note",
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
 * It emits one classDef for each role in src/data/semantic-classes.json.
 */
describe("buildClassDefLibrary — font-size rule in scaffold classDef block", () => {
  const CLASSDEF_NAMES = [
    "actor",
    "channel",
    "app",
    "ai",
    "data",
    "external",
    "control",
    "boundary",
    "log",
    "question",
    "scope",
    "alert",
    "startend",
    "step",
    "system",
    "decision",
    "approval",
    "handoff",
    "note",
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
    expect(lines.length).toBeGreaterThanOrEqual(CLASSDEF_NAMES.length);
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
    expect(lines.length).toBeGreaterThanOrEqual(CLASSDEF_NAMES.length);
    for (const line of lines) {
      expect(line).not.toContain("font-size");
    }
  });

  it("does NOT add a font-size rule when no typography option is provided", () => {
    const result = generatePromptScaffoldWithFormat(palette, { ...SCAFFOLD_OPTIONS }, "both");
    const lines = getClassDefLines(result);
    expect(lines.length).toBeGreaterThanOrEqual(CLASSDEF_NAMES.length);
    for (const line of lines) {
      expect(line).not.toContain("font-size");
    }
  });

  it("applies a custom nodeLabel.fontSize to every classDef entry consistently", () => {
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
    expect(lines).toHaveLength(CLASSDEF_NAMES.length);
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
    expect(lines.length).toBeGreaterThanOrEqual(CLASSDEF_NAMES.length);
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
        configTarget: "mermaid-13",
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
      configTarget: "mermaid-13",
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

describe("CLASSDEF_CAPABLE_FAMILIES", () => {
  it("lists the types that take the whole class library, which registry.test.ts measures", () => {
    expect([...CLASSDEF_CAPABLE_FAMILIES].sort()).toEqual([
      "agentflow",
      "block",
      "classDiagram",
      "erDiagram",
      "flowchart",
      "json",
      "requirementDiagram",
      "stateDiagram",
      "swimlane",
      "treemap",
    ]);
  });
});
