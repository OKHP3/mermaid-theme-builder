import { describe, expect, it } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { CONTRAST_AA_NORMAL, DARK_PAGE, LIGHT_PAGE, contrastRatioOf } from "@/lib/contrast";
import { getRendererById, RENDERER_PROFILES } from "@/data/renderer-parity";
import type { DiagramFamily } from "@/lib/detector";
import { familyThemeOverlay, olderC4Colors } from "@/lib/family-theming";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const [palette] = BUILTIN_PALETTES;
const FAMILIES = DIAGRAM_CAPABILITIES.map(({ id }) => id);

/** Mermaid 10.9.8, 11.17.2 and 12.4.1 read these. Mermaid 13 does not. */
const OLDER_NAMES: Partial<Record<DiagramFamily, string[]>> = {
  erDiagram: ["attributeBackgroundColorOdd", "attributeBackgroundColorEven"],
  stateDiagram: ["innerEndBackground", "specialStateColor", "labelBackgroundColor"],
  c4Diagram: ["personBkg", "personBorder"],
  radar: ["radar"],
};

describe("familyThemeOverlay for older Mermaid versions", () => {
  it.each(FAMILIES)("keeps every Mermaid 13 name for %s, so one export fits both", (family) => {
    const older = Object.keys(familyThemeOverlay(palette, family));
    expect(older).toEqual(
      expect.arrayContaining(Object.keys(familyThemeOverlay(palette, family, "mermaid-13")))
    );
  });

  it("adds the names that only older versions read", () => {
    for (const [family, names] of Object.entries(OLDER_NAMES)) {
      const id = family as DiagramFamily;
      expect(Object.keys(familyThemeOverlay(palette, id))).toEqual(expect.arrayContaining(names));
      for (const name of names) {
        expect(familyThemeOverlay(palette, id, "mermaid-13")).not.toHaveProperty(name);
      }
    }
  });

  it("gives event model boxes a fill that these versions' black text can be read on", () => {
    for (const theme of BUILTIN_PALETTES) {
      const overlay = familyThemeOverlay(theme, "eventModeling");
      for (const kind of ["Ui", "Processor", "ReadModel", "Command", "Event"]) {
        const fill = overlay[`em${kind}Fill`] as string;
        expect(contrastRatioOf("#000000", fill), `${theme.id} ${kind}`).toBeGreaterThanOrEqual(
          CONTRAST_AA_NORMAL
        );
      }
    }
  });

  it("falls back to its own colors when a palette is empty", () => {
    const empty: Palette = { ...palette, colors: [] };
    expect(familyThemeOverlay(empty, "block").mainBkg).toBeTruthy();
    expect(familyThemeOverlay(empty, "c4Diagram").personBkg).toBeTruthy();
  });
});

describe("C4 on older Mermaid versions", () => {
  const source = 'C4Context\n  Person(a, "A")\n  System(b, "B")\n  Rel(a, b, "uses")';
  const options = (rendererTarget: string): ExportOptions => ({
    palette,
    diagramFamily: "c4Diagram",
    includeMetaComments: false,
    includeBadge: false,
    rendererTarget,
  });

  it("uses fills that their white text can be read on", () => {
    for (const theme of BUILTIN_PALETTES) {
      for (const [name, color] of Object.entries(olderC4Colors(theme))) {
        if (!name.endsWith("_bg_color")) continue;
        expect(contrastRatioOf("#ffffff", color), `${theme.id} ${name}`).toBeGreaterThanOrEqual(
          CONTRAST_AA_NORMAL
        );
      }
    }
  });

  it("writes them to config, where these versions look, and only for these versions", () => {
    const github = generateThemedCode(source, options("github"));
    expect(github).toContain('"c4": {"person_bg_color"');
    expect(generateThemedCode(source, options("mermaid-live"))).not.toContain("person_bg_color");
    const yaml = generateThemedCode(source, { ...options("github"), outputFormat: "frontmatter" });
    expect(yaml).toMatch(/\n {2}c4:\n {4}person_bg_color:/);
  });

  it("keeps a color that the author chose", () => {
    const authored = `%%{init: {"c4": {"person_bg_color": "#123456"}}}%%\n${source}`;
    const themed = generateThemedCode(authored, options("github"));
    expect(themed).toContain('"person_bg_color": "#123456"');
    expect(themed.match(/"person_bg_color"/g)).toHaveLength(1);
  });
});

describe("text outside the shapes", () => {
  // Drawn on the page by Mermaid, not on a fill of the theme.
  const ON_PAGE: Partial<Record<DiagramFamily, string[]>> = {
    flowchart: ["textColor"],
    swimlane: ["textColor"],
    agentflow: ["textColor", "titleColor"],
    requirementDiagram: ["textColor"],
    sequenceDiagram: ["textColor", "signalTextColor", "loopTextColor"],
    journey: ["textColor"],
    usecase: ["primaryTextColor"],
    cynefin: ["cynefinTextColor", "cynefinLabelColor"],
    pie: ["pieTitleTextColor", "pieLegendTextColor"],
    quadrantChart: ["quadrantTitleFill", "quadrantXAxisTextFill", "quadrantYAxisTextFill"],
    gitGraph: ["commitLabelColor"],
    gantt: ["textColor", "titleColor", "taskTextOutsideColor"],
    sankey: ["textColor"],
    radar: ["textColor", "titleColor"],
    architectureBeta: ["textColor"],
  };
  const colorsFor = (theme: Palette, family: DiagramFamily, rendererTarget: string) => {
    const [, json] = /%%\{init: (.*)\}%%/.exec(
      generateThemedCode("", {
        palette: theme,
        diagramFamily: family,
        includeMetaComments: false,
        includeBadge: false,
        rendererTarget,
      })
    )!;
    return JSON.parse(json).themeVariables as Record<string, string>;
  };

  it("reads on a light and a dark page when the host decides which one it is", () => {
    for (const theme of BUILTIN_PALETTES) {
      for (const [family, names] of Object.entries(ON_PAGE)) {
        const colors = colorsFor(theme, family as DiagramFamily, "github");
        for (const name of names) {
          for (const page of [LIGHT_PAGE, DARK_PAGE]) {
            const ratio = contrastRatioOf(colors[name], page);
            expect(ratio, `${theme.id} ${family} ${name} on ${page}`).toBeGreaterThan(4.25);
          }
        }
      }
    }
  });

  it("keeps the theme's own colors where the theme's background shows", () => {
    const dark = BUILTIN_PALETTES.find(({ id }) => id === "overkill-hill")!;
    expect(colorsFor(dark, "sankey", "mermaid-live").textColor).toBe("#e5e7eb");
    expect(colorsFor(dark, "sankey", "github").textColor).not.toBe("#e5e7eb");
  });

  it("leaves types alone that use the shared text color inside their shapes", () => {
    const dark = BUILTIN_PALETTES.find(({ id }) => id === "overkill-hill")!;
    expect(colorsFor(dark, "classDiagram", "github").textColor).toBe("#e5e7eb");
    expect(colorsFor(dark, "stateDiagram", "github").textColor).toBe("#e5e7eb");
    // A flowchart writes only its title in that color, because nodes have one of their own.
    expect(colorsFor(dark, "flowchart", "github").nodeTextColor).toBe("#e5e7eb");
  });
});

describe("a Gantt task with a link", () => {
  const LINK_INK = "#003163"; // Fixed in Mermaid.
  const gantt = (tag: string, link: string) =>
    `gantt\n  section S\n  One :${tag}a1, 2026-01-01, 9d\n  Two :b1, after a1, 9d\n${link}`;
  const BARS = { "": "task", "active, ": "activeTask", "done, ": "doneTask", "crit, ": "crit" };

  it.each(BUILTIN_PALETTES)("has a bar that carries Mermaid's link color: $name", (theme) => {
    for (const target of ["mermaid-13", "any-version", "legacy"] as const) {
      for (const [tag, bar] of Object.entries(BARS)) {
        const colors = familyThemeOverlay(
          theme,
          "gantt",
          target,
          gantt(tag, "  click a1 call f()")
        );
        const fill = colors[`${bar}BkgColor`] as string;
        expect(contrastRatioOf(LINK_INK, fill), bar).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
        const ink = { task: "taskTextColor", crit: "critTextColor" }[bar] ?? "taskTextDarkColor";
        expect(contrastRatioOf(colors[ink] as string, fill), ink).toBeGreaterThan(3.99);
      }
    }
  });

  it("leaves the bars alone when no task has a link", () => {
    const plain = familyThemeOverlay(palette, "gantt");
    expect(familyThemeOverlay(palette, "gantt", "legacy", gantt("", ""))).toEqual(plain);
    expect(
      familyThemeOverlay(palette, "gantt", "legacy", gantt("", '  click zz href "https://a.b"'))
    ).toEqual(plain);
  });
});

it.each(BUILTIN_PALETTES)("writes a leaf without a section in the page's ink: $name", (theme) => {
  const page = theme.colors.find(({ key }) => key === "background")!.value;
  const ink = familyThemeOverlay(theme, "treemap", "mermaid-13").treemapLeafLabelColor as string;
  expect(contrastRatioOf(ink, page)).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
});

it("gives C4 a dark and a light ink, for fills that the author chose", () => {
  for (const theme of BUILTIN_PALETTES) {
    const { c4ElementTextColor, c4ElementAltTextColor } = familyThemeOverlay(theme, "c4Diagram");
    for (const fill of ["#fde68a", "#1e3a5f"]) {
      const best = Math.max(
        ...[c4ElementTextColor, c4ElementAltTextColor].map((ink) =>
          contrastRatioOf(ink as string, fill)!
        )
      );
      expect(best, `${theme.id} ${fill}`).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
    }
  }
});

describe("a centered pie legend", () => {
  const pie = (settings: string) =>
    `---\nconfig:\n  pie:\n${settings}\n---\npie\n  "Dogs": 3\n  "Cats": 1`;
  const colorsOf = (theme: Palette, code: string, options: Partial<ExportOptions>) => {
    const themed = generateThemedCode(code, {
      palette: theme,
      diagramFamily: "pie",
      includeMetaComments: false,
      includeBadge: false,
      ...options,
    });
    return Object.fromEntries(
      [...themed.matchAll(/"(pie\w+|background)": "([^"]+)"/g)].map(([, key, value]) => [
        key,
        value,
      ])
    );
  };
  const legendInk = (theme: Palette, code: string) =>
    colorsOf(theme, code, { configTarget: "mermaid-13" }).pieLegendTextColor;
  const CENTERED = pie("    legendPosition: center");
  const readsOnSlices = (colors: Record<string, string>, target: number) => {
    for (let slot = 1; slot <= 12; slot++) {
      for (const ink of [colors.pieLegendTextColor, colors.pieSectionTextColor]) {
        const ratio = contrastRatioOf(ink, colors[`pie${slot}`]);
        expect(ratio, `${ink} on pie${slot}`).toBeGreaterThanOrEqual(target);
      }
    }
  };

  it.each(BUILTIN_PALETTES)("reads in Confluence once its version is known: $name", (theme) => {
    const inConfluence = (hostVersion?: string) =>
      colorsOf(theme, CENTERED, { rendererTarget: "confluence", hostVersion });
    readsOnSlices(inConfluence("11.16.0"), CONTRAST_AA_NORMAL);
    readsOnSlices(inConfluence("13.0.0"), CONTRAST_AA_NORMAL);
    expect(inConfluence("11.15.9")).toEqual(inConfluence());
    // The page there can be light or dark in any version.
    expect(inConfluence("13.0.0")).toEqual(inConfluence("12.1.0"));
  });

  it.each(BUILTIN_PALETTES)("reads on every slice in $name", (theme) => {
    const slices = familyThemeOverlay(theme, "pie", "mermaid-13");
    const sources = [
      pie("    legendPosition: center"),
      `%%{init: {"pie": {"legendPosition": "center"}}}%%\npie\n  "Dogs": 3`,
      // Too wide for Mermaid, which then draws a full pie.
      pie("    legendPosition: center\n    donutHole: 0.95"),
    ];
    for (const code of sources) {
      const ink = legendInk(theme, code);
      for (let slot = 1; slot <= 12; slot++) {
        const ratio = contrastRatioOf(ink, slices[`pie${slot}`] as string);
        expect(ratio, `${ink} on pie${slot}`).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
      }
    }
  });

  it.each(BUILTIN_PALETTES)(
    "keeps the page's ink beside the pie and in a donut: $name",
    (theme) => {
      const page = familyThemeOverlay(theme, "pie", "mermaid-13").pieLegendTextColor;
      expect(legendInk(theme, pie("    legendPosition: left"))).toBe(page);
      expect(legendInk(theme, pie("    legendPosition: center\n    donutHole: 0.3"))).toBe(page);
    }
  );

  // Mermaid before 11.16 ignores the setting and writes the legend on the page.
  it.each(BUILTIN_PALETTES)(
    "reads on the slices and on the page in any version: $name",
    (theme) => {
      const colors = colorsOf(theme, CENTERED, {});
      readsOnSlices(colors, CONTRAST_AA_NORMAL);
      const onPage = contrastRatioOf(colors.pieLegendTextColor, colors.background);
      expect(onPage).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
    }
  );

  it.each(BUILTIN_PALETTES)("follows the version that a named host runs: $name", (theme) => {
    for (const rendererTarget of ["github", "notion", "m365-loop"]) {
      readsOnSlices(colorsOf(theme, CENTERED, { rendererTarget }), CONTRAST_AA_NORMAL);
    }
    const beside = colorsOf(theme, pie("    legendPosition: right"), { rendererTarget: "github" });
    expect(getRendererById("confluence")?.mermaidVersion).toBeUndefined();
    const { pieLegendTextColor } = colorsOf(theme, CENTERED, { rendererTarget: "confluence" });
    expect(pieLegendTextColor).toBe(beside.pieLegendTextColor);
  });

  // The preview always runs the bundled Mermaid, which writes this legend on the slices.
  it.each(BUILTIN_PALETTES)("reads in the preview for every host: $name", (theme) => {
    for (const { id } of RENDERER_PROFILES) {
      const colors = colorsOf(theme, CENTERED, { rendererTarget: id, forPreview: true });
      readsOnSlices(colors, CONTRAST_AA_NORMAL);
    }
  });
});
