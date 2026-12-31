import { describe, expect, it } from "vitest";
import { CONTRAST_AA_NORMAL, contrastRatioOf } from "@/lib/contrast";
import { embeddedDiagrams } from "@/lib/embedded-diagrams";
import { familyThemeOverlay } from "@/lib/family-theming";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const [palette] = BUILTIN_PALETTES;
const block = (id: string, code: string) => `  mermaid ${id}["Title"] {\n${code}\n  }`;
const host = (...blocks: string[]) => `flowchart LR\n  A --> one\n${blocks.join("\n")}`;
const SEQUENCE = "    sequenceDiagram\n      A->>B: Hi";
const PIE = '    pie\n      "Dogs": 3';
const TREEMAP = '    treemap\n      "S"\n        "Leaf": 3';
const TIMELINE = "    timeline\n      2026 : Start";

const variables = (code: string, changes: Partial<ExportOptions> = {}) => {
  const themed = generateThemedCode(code, {
    palette,
    diagramFamily: "flowchart",
    includeMetaComments: false,
    includeBadge: false,
    ...changes,
  });
  const [, json] = /%%\{init: (.*)\}%%/.exec(themed)!;
  return JSON.parse(json) as Record<string, Record<string, unknown>>;
};
const families = (body: string) => embeddedDiagrams("flowchart", body).map(({ family }) => family);

describe("embeddedDiagrams", () => {
  it("finds each block, and blocks inside blocks", () => {
    const nested = `    stateDiagram-v2\n${block("deep", PIE)}\n      [*] --> deep`;
    expect(families(host(block("one", SEQUENCE), block("two", nested)))).toEqual([
      "sequenceDiagram",
      "stateDiagram",
      "pie",
    ]);
  });

  it("matches braces by line, outside strings and comments", () => {
    const json = '    json\n    {\n      "a": {\n        "b": "}"\n      }\n    }';
    const code = host(block("one", `${json}\n%% }`), block("two", PIE));
    expect(families(code)).toEqual(["json", "pie"]);
  });

  it("reads the settings of a block", () => {
    const pie = `    ---\n    config:\n      pie:\n        legendPosition: center\n    ---\n${PIE}`;
    expect(embeddedDiagrams("flowchart", host(block("one", pie)))[0].config).toEqual({
      pie: { legendPosition: "center" },
    });
  });

  it("ignores a node named mermaid and types that cannot hold a diagram", () => {
    expect(families('flowchart LR\n  mermaid --> B\n  mermaid["x"]')).toEqual([]);
    expect(embeddedDiagrams("sequenceDiagram", host(block("one", PIE)))).toEqual([]);
  });

  it("survives a block that is never closed", () => {
    expect(families(`flowchart LR\n  mermaid one {\n${PIE}`)).toEqual(["pie"]);
  });
});

describe("colors for a diagram inside another", () => {
  it("come with the outer diagram's own", () => {
    const { themeVariables } = variables(host(block("one", SEQUENCE)));
    expect(themeVariables).toMatchObject(
      familyThemeOverlay(palette, "sequenceDiagram", "mermaid-13")
    );
    expect(themeVariables).toMatchObject(variables("flowchart LR\n  A --> B").themeVariables);
  });

  it("change nothing for a flowchart without one", () => {
    expect(variables("flowchart LR\n  A --> B").themeVariables).not.toHaveProperty("mutedBorder");
  });

  it("let the treemap win, whatever the order", () => {
    const { cScale0 } = familyThemeOverlay(palette, "treemap", "mermaid-13");
    for (const blocks of [
      [TREEMAP, TIMELINE],
      [TIMELINE, TREEMAP],
    ]) {
      const code = host(...blocks.map((body, i) => block(`b${i}`, body)));
      expect(variables(code).themeVariables.cScale0).toBe(cScale0);
    }
  });

  it("include Sankey nodes, which take theirs from config", () => {
    const { sankey } = variables(host(block("one", "    sankey-beta\n    Wood,Heat,3")));
    expect(Object.keys(sankey.nodeColors as object)).toEqual(["Wood", "Heat"]);
  });

  it.each(BUILTIN_PALETTES)("name a folded block in a readable color: $name", (theme) => {
    const { themeVariables } = variables(host(block("one", PIE)), { palette: theme });
    const ratio = contrastRatioOf(
      themeVariables.mutedBorder as string,
      themeVariables.background as string
    );
    expect(ratio).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
  });

  it("keep the theme's text color for a named host, unless a title needs the page's", () => {
    const dark = BUILTIN_PALETTES.find(({ id }) => id === "overkill-hill")!;
    const options = { palette: dark, rendererTarget: "github" };
    const code = host(block("one", PIE));
    expect(variables(code, options).themeVariables.textColor).toBe("#e5e7eb");
    const titled = variables(`---\ntitle: Orders\n---\n${code}`, options);
    expect(titled.themeVariables.textColor).not.toBe("#e5e7eb");
  });
});
