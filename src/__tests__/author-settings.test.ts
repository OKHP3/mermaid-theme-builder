import mermaid from "mermaid";
import { describe, expect, it } from "vitest";
import { detectDiagram } from "@/lib/detector";
import { readDiagramSource, type SettingMap } from "@/lib/author-settings";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";
import { DEFAULT_TYPOGRAPHY } from "@/lib/typography";

const palette = BUILTIN_PALETTES.find(({ id }) => id === "askjamie")!;
const other = BUILTIN_PALETTES.find(({ id }) => id === "glee-fully")!;

function themed(code: string, options: Partial<ExportOptions> = {}): string {
  return generateThemedCode(code, {
    palette,
    diagramFamily: detectDiagram(code).family,
    includeMetaComments: false,
    includeBadge: false,
    ...options,
  });
}

/** The config that Mermaid itself reads from a diagram. */
async function configOf(code: string): Promise<SettingMap> {
  const result = await mermaid.parse(code);
  if (!result) throw new Error("Mermaid could not parse the diagram");
  return result.config as SettingMap;
}

const WITH_FRONTMATTER = `---
title: "Orders: intake to shipping"
displayMode: compact
config:
    theme: forest
    layout: elk
    elk:
        mergeEdges: true
        nodePlacementStrategy: LINEAR_SEGMENTS
    flowchart:
        curve: linear   # straight edges
        nodeSpacing: 80
    themeVariables:
        primaryColor: "#ff0000"
---
flowchart LR
  A[Order] --> B[Ship]`;

const WITH_DIRECTIVES = `%%{init: {'theme': 'dark', 'sequence': {'mirrorActors': false, 'actorMargin': 90}}}%%
%%{wrap}%%
%%{init: {"sequence": {"actorMargin": 120}, "themeVariables": {"actorBkg": "#ff0000"}}}%%
sequenceDiagram
  A->>B: Hello`;

const FORMATS = ["init-directive", "frontmatter"] as const;
const TARGETS = ["mermaid-13", "legacy"] as const;
const COMBINATIONS = FORMATS.flatMap((outputFormat) =>
  TARGETS.map((configTarget) => ({ outputFormat, configTarget }))
);

describe("theming keeps the author's settings", () => {
  it.each(COMBINATIONS)("front matter in $outputFormat for $configTarget", async (options) => {
    const code = themed(WITH_FRONTMATTER, options);
    expect(
      code.startsWith('---\ntitle: "Orders: intake to shipping"\ndisplayMode: compact\n')
    ).toBe(true);
    expect(await configOf(code)).toMatchObject({
      theme: "base",
      layout: "elk",
      elk: { mergeEdges: true, nodePlacementStrategy: "LINEAR_SEGMENTS" },
      flowchart: { curve: "linear", nodeSpacing: 80 },
      themeVariables: { primaryColor: "#fdfbf7" },
    });
  });

  it.each(COMBINATIONS)("directives in $outputFormat for $configTarget", async (options) => {
    const code = themed(WITH_DIRECTIVES, options);
    expect(code).toContain("%%{wrap}%%");
    expect(code.match(/%%\{\s*init\s*:/g) ?? []).toHaveLength(
      options.outputFormat === "init-directive" ? 1 : 0
    );
    const config = await configOf(code);
    // Later directives win, as they do in Mermaid.
    expect(config).toMatchObject({
      theme: "base",
      sequence: { mirrorActors: false, actorMargin: 120 },
    });
    expect(config.themeVariables).not.toMatchObject({ actorBkg: "#ff0000" });
  });

  it("reads the same config as Mermaid from flow style, lists and quoted values", async () => {
    const source = `---
config: {theme: forest, layout: 'elk', flowchart: {curve: "stepAfter", nodeSpacing: 12.5}}
---
flowchart LR
  A --> B`;
    const { settings } = readDiagramSource(source);
    expect(settings.config).toEqual({
      layout: "elk",
      flowchart: { curve: "stepAfter", nodeSpacing: 12.5 },
    });
    const { theme: _theme, ...original } = await configOf(source);
    expect(settings.config).toMatchObject(original);
  });

  it("removes a theme that only applies to one diagram type, because it would win", async () => {
    const code = themed(`---
config:
  er:
    theme: neutral
    layoutDirection: LR
---
erDiagram
  A ||--o{ B : has`);
    expect((await configOf(code)).er).toEqual({ layoutDirection: "LR" });
  });

  it("lets the author's layout replace the legacy default instead of adding a second one", () => {
    const code = themed(WITH_FRONTMATTER, { configTarget: "legacy", outputFormat: "frontmatter" });
    expect(code.match(/^\s*layout:/gm)).toEqual(["  layout:"]);
    expect(code).toContain("  layout: elk");
  });

  it("merges the sequence font size with the author's sequence settings", async () => {
    const code = themed(WITH_DIRECTIVES, {
      configTarget: "legacy",
      outputFormat: "init-directive",
      typography: DEFAULT_TYPOGRAPHY,
    });
    expect(JSON.parse(/init: (.*)\}%%/.exec(code)![1]).sequence).toEqual({
      mirrorActors: false,
      actorMargin: 120,
      fontSize: 14,
    });
  });

  it("does not repeat keys that only the host page can set", () => {
    const code = themed(
      `%%{init: {"securityLevel": "loose", "startOnLoad": true, "layout": "elk"}}%%\nflowchart LR\n  A --> B`
    );
    expect(code).not.toMatch(/securityLevel|startOnLoad/);
    expect(code).toContain('"layout": "elk"');
  });

  it("drops settings that Mermaid 13 removed, and keeps them for older hosts", () => {
    const source = `%%{init: {"flowchart": {"htmlLabels": false, "curve": "linear"}}}%%\nflowchart LR\n  A --> B`;
    expect(themed(source)).not.toContain("htmlLabels");
    expect(themed(source)).toContain('"curve": "linear"');
    expect(themed(source, { configTarget: "legacy" })).toContain('"htmlLabels": false');
  });

  it("cannot be used to end the directive early", async () => {
    const code = themed(
      `---\nconfig:\n  flowchart:\n    curve: "}%% %%{init: x"\n---\nflowchart LR\n  A --> B`,
      { outputFormat: "init-directive" }
    );
    expect(code.split("\n")[0].match(/%%/g)).toHaveLength(2);
    expect((await configOf(code)).theme).toBe("base");
  });

  it("ignores prototype keys", () => {
    const { settings } = readDiagramSource(
      `%%{init: {"__proto__": {"polluted": true}, "layout": "elk"}}%%\nflowchart LR\n  A --> B`
    );
    expect(settings.config).toEqual({ layout: "elk" });
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });

  it("accepts Windows line endings", () => {
    expect(themed(WITH_FRONTMATTER.replaceAll("\n", "\r\n"))).toBe(themed(WITH_FRONTMATTER));
  });
});

describe("theming a diagram again", () => {
  it.each(COMBINATIONS)("replaces the old theme in $outputFormat for $configTarget", (options) => {
    const settings = { ...options, includeMetaComments: true, includeBadge: true };
    const stable = (code: string) => code.replace(/(%% Theme (?:Created|Updated): ).*/g, "$1now");
    const once = themed(WITH_FRONTMATTER, { ...settings, palette });
    const back = themed(themed(once, { ...settings, palette: other }), { ...settings, palette });
    expect(stable(back)).toBe(stable(once));
  });

  it("still renders after a second pass with the badge", async () => {
    const options = { includeBadge: true, includeMetaComments: true };
    const code = themed(themed("flowchart LR\n  A --> B\n", options), {
      ...options,
      palette: other,
    });
    await expect(mermaid.parse(code)).resolves.toBeTruthy();
    expect(code).toContain("  A --> B\n");
    expect(code.match(/MTB_ATTR\(/g)).toHaveLength(1);
  });

  it("keeps the author's own comments", () => {
    const source = "flowchart LR\n%% Theme: seasonal, see the brand guide\n  A --> B";
    expect(themed(source)).toContain("%% Theme: seasonal, see the brand guide");
  });
});

describe("guidance", () => {
  const warningsFor = (code: string) => detectDiagram(code).warnings;

  it("says nothing about front matter that a theme does not touch", () => {
    expect(warningsFor("---\ntitle: Orders\n---\nflowchart LR\n  A --> B")).toEqual([]);
  });

  it("names the theme settings that are replaced", () => {
    expect(warningsFor(WITH_FRONTMATTER)).toEqual([
      "This diagram sets its own theme (theme, themeVariables). Your theme replaces it. The title, layout and other settings are kept.",
    ]);
  });

  it("says when settings cannot be read", () => {
    const source = "---\nconfig:\n  layout: [elk\n---\nflowchart LR\n  A --> B";
    expect(readDiagramSource(source).settings.unreadable).toBe(true);
    expect(warningsFor(source)[0]).toMatch(/could not be read/);
  });
});
