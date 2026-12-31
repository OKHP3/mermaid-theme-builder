import { handDrawn } from "@mermaid-js/plugin-hand-drawn";
import { createMermaid } from "mermaid";
import { describe, expect, it } from "vitest";
import { EXAMPLE_CATALOG } from "@/data/example-library";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { SYNTAX_GUIDES } from "@/data/syntax-guides";
import { readDiagramSource } from "@/lib/author-settings";
import { detectDiagram, type DiagramFamily } from "@/lib/detector";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const engine = createMermaid({ deterministicIds: true });
await engine.registerPlugins([handDrawn]);
const draw = async (code: string) => (await engine.render("export", code)).svg;
/** Every character a drawing shows, in any order, because a theme can break a line elsewhere. */
const shown = (svg: string) =>
  [...svg.replace(/<(style|title|desc)\b[\s\S]*?<\/\1>|<[^>]*>|\s/g, "")].sort().join("");

// Everything an export can add to a diagram.
const everything = (content: string, options: Partial<ExportOptions>): ExportOptions => ({
  palette: BUILTIN_PALETTES[0],
  diagramFamily: detectDiagram(content).family,
  customThemeName: 'Q4 "Launch" #1',
  includeMetaComments: true,
  includeBadge: true,
  ...options,
});

const TARGETS = ["mermaid-13", "any-version", "legacy"] as const;
const COMBINATIONS = TARGETS.flatMap((configTarget) =>
  (["init-directive", "frontmatter"] as const).map((outputFormat) => ({
    configTarget,
    outputFormat,
  }))
);

describe.each(COMBINATIONS)("a full $outputFormat export for $configTarget", (options) => {
  it.each(DIAGRAM_CAPABILITIES.map(({ id }) => id))("draws every %s example", async (family) => {
    const examples = EXAMPLE_CATALOG.filter(
      ({ content }) => detectDiagram(content).family === family
    );
    expect(examples.length).toBeGreaterThan(0);
    for (const { content } of examples) {
      const code = generateThemedCode(content, everything(content, options));
      expect(detectDiagram(code).family).toBe(family);
      const drawing = await draw(code);
      // Only a flowchart has a place for the badge.
      if (family === "flowchart") {
        expect(drawing).toContain("Launch");
        expect(shown(drawing).length).toBeGreaterThan(shown(await draw(content)).length);
      } else expect(shown(drawing)).toBe(shown(await draw(content)));
    }
  });
});

describe("an export for more than one Mermaid version", () => {
  const types = Object.entries(SYNTAX_GUIDES) as [DiagramFamily, { sample: string }][];
  const plain = (family: DiagramFamily, options: Partial<ExportOptions>): ExportOptions => ({
    palette: BUILTIN_PALETTES[0],
    diagramFamily: family,
    includeMetaComments: false,
    includeBadge: false,
    ...options,
  });
  const settingsOf = (code: string) =>
    JSON.parse(/%%\{init: (.*)\}%%/.exec(code)![1]) as Record<string, unknown> & {
      themeVariables: Record<string, string>;
    };

  // Mermaid 10 replaces all theme variables with the root font when they do not name a font, and
  // every version up to 12 empties a variable with any other character in it.
  it.each(["any-version", "legacy"] as const)("names a font Mermaid 10 accepts on %s", (target) => {
    const fonts = ["DM Sans, system-ui, sans-serif", "'My-Font', \"Other Font\"", "-apple-system"];
    for (const value of fonts) {
      const [base] = BUILTIN_PALETTES;
      const colors = base.colors.filter(({ key }) => key !== "fontFamily");
      const palette = { ...base, colors: [...colors, { key: "fontFamily", label: "", value }] };
      const code = generateThemedCode(
        "flowchart LR\n  A --> B",
        plain("flowchart", { palette, configTarget: target })
      );
      const { fontFamily, themeVariables } = settingsOf(code);
      expect(fontFamily).toBeTruthy();
      expect(themeVariables.fontFamily).toMatch(/^[\d "#%(),.;A-Za-z]+$/);
    }
  });

  it("names dagre only for types that Mermaid 13 lays out with dagre too", async () => {
    const named: string[] = [];
    for (const [family, { sample }] of types) {
      const code = generateThemedCode(sample, plain(family, {}));
      if (!("layout" in settingsOf(code))) continue;
      named.push(family);
      expect(await draw(code), family).toBe(await draw(code.replace(', "layout": "dagre"', "")));
    }
    expect(named).toHaveLength(7);
  });

  it.each(TARGETS)("is drawn in the preview without a warning on %s", async (configTarget) => {
    for (const look of ["classic", "neo", "handDrawn"] as const) {
      for (const [family, { sample }] of types) {
        const code = generateThemedCode(
          sample,
          plain(family, { configTarget, look, forPreview: true })
        );
        const { warnings } = await engine.render("preview", code);
        expect(
          warnings.map(({ code: name }) => name),
          `${family} ${look}`
        ).toEqual([]);
      }
    }
  });

  it("shows a host's own text colors in the preview", async () => {
    const sample = SYNTAX_GUIDES.sequenceDiagram.sample;
    const slate = BUILTIN_PALETTES.find(({ id }) => id === "slate-ember")!;
    const text = (options: Partial<ExportOptions>) =>
      settingsOf(
        generateThemedCode(sample, plain("sequenceDiagram", { palette: slate, ...options }))
      ).themeVariables.signalTextColor;
    expect(text({ rendererTarget: "github", forPreview: true })).toBe(
      text({ rendererTarget: "github" })
    );
    expect(text({ rendererTarget: "github" })).not.toBe(text({}));
  });
});

describe("an export for a host that limits the length of a line", () => {
  const LIMIT = 200;
  const length = (code: string) => Math.max(...code.split("\n").map((line) => line.length));
  const loop = (content: string, options: Partial<ExportOptions> = {}) =>
    generateThemedCode(content, everything(content, { rendererTarget: "m365-loop", ...options }));

  it.each(EXAMPLE_CATALOG.map(({ id, content }) => [id, content]))(
    "keeps the lines of %s short and the settings the same",
    (_id, content) => {
      const wrapped = loop(content);
      expect(length(wrapped)).toBeLessThanOrEqual(Math.max(LIMIT, length(content)));
      // A named host without a limit gets the same theme on one line.
      const single = generateThemedCode(content, everything(content, { configTarget: "legacy" }));
      expect(length(single)).toBeGreaterThan(LIMIT);
      const settings = (code: string) => readDiagramSource(code).settings.config;
      if (detectDiagram(content).family !== "pie") {
        expect(settings(wrapped)).toEqual(settings(single));
      }
      // Theming it again must find the whole directive.
      const again = loop(wrapped, { includeBadge: false, includeMetaComments: false });
      expect(again.match(/%%\{init/g)).toHaveLength(1);
      expect(again.match(/"themeVariables": /g)).toHaveLength(1);
    }
  );

  it("draws in every type", async () => {
    for (const { id: family } of DIAGRAM_CAPABILITIES) {
      const { content } = EXAMPLE_CATALOG.find(
        (entry) => detectDiagram(entry.content).family === family
      )!;
      expect(await draw(loop(content)), family).toContain("<svg");
    }
  });

  it("splits a long map of node colors in a Sankey diagram", () => {
    const rows = Array.from({ length: 30 }, (_, i) => `Source number ${i},Target number ${i},5`);
    expect(length(loop(["sankey-beta", ...rows].join("\n")))).toBeLessThanOrEqual(LIMIT);
  });
});
