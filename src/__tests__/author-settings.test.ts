import mermaid from "mermaid";
import { describe, expect, it } from "vitest";
import { detectDiagram } from "@/lib/detector";
import { mergeSettings, readDiagramSource, type SettingMap } from "@/lib/author-settings";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";
import { DEFAULT_TYPOGRAPHY } from "@/lib/typography";

const palette = BUILTIN_PALETTES.find(({ id }) => id === "askjamie")!;
const other = BUILTIN_PALETTES.find(({ id }) => id === "glee-fully")!;

it.each(["frontmatter", "init-directive"] as const)(
  "keeps a flow-style front matter map in %s exports",
  async (outputFormat) => {
    const source =
      "---\n{title: Orders, config: {layout: elk, flowchart: {curve: linear}}}\n---\nflowchart LR\n  A --> B";
    const output = themed(source, { outputFormat });
    expect(await configOf(source)).toMatchObject({ layout: "elk" });
    expect(await configOf(output)).toMatchObject({ layout: "elk", flowchart: { curve: "linear" } });
    expect(readDiagramSource(output).settings.frontmatter).toContain("title: Orders");
    expect(output).toContain("themeVariables");
  }
);

it.each(["frontmatter", "init-directive"] as const)(
  "leaves an unreadable root map intact in %s exports",
  (outputFormat) => {
    const source = "---\r\n{title: Orders, config: [elk]}\r\n---\r\nflowchart LR\r\n A --> B";
    expect(themed(source, { outputFormat })).toBe(source);
    expect(detectDiagram(source).warnings.join(" ")).toMatch(/unchanged.*block syntax/i);
  }
);

it("preserves an authored layout even with a base theme and classic look", () => {
  const source =
    '%%{init: {"theme":"base","look":"classic","layout":"dagre","themeVariables":{"primaryColor":"#afe3e1"}}}%%\nmindmap\n  root\n    leaf';
  expect(readDiagramSource(themed(source)).settings.config.layout).toBe("dagre");
});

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
const TARGETS = ["mermaid-13", "any-version", "legacy"] as const;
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
    const latest = themed(source, { configTarget: "mermaid-13" });
    expect(latest).not.toContain("htmlLabels");
    expect(latest).toContain('"curve": "linear"');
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

const BODY = "flowchart LR\n  A --> B";
const frontmatter = (yaml: string) => `---\n${yaml}\n---\n${BODY}`;

/** Sources whose settings Mermaid reads without a complaint. */
const READABLE = {
  "nested maps with comments": frontmatter(`# first
config: # second
  # third
  layout: elk # fourth
  flowchart:
    curve: basis   # fifth
# sixth
    nodeSpacing: 80`),
  "flow style over several lines": frontmatter(
    `config: {layout: 'elk', flowchart: {curve: "stepAfter",\n  nodeSpacing: 12.5}}`
  ),
  "JSON with its bracket in the first column": frontmatter(`title: Orders
config: {
  "layout": "elk",
  "flowchart": { "curve": "basis" }
}
accTitle: Orders`),
  "quoted keys": frontmatter(`"config":\n  'layout': elk\n  "flowchart" :\n    curve: basis`),
  "every way to write a boolean or null": frontmatter(
    `config:\n  sequence:\n    mirrorActors: False\n    wrap: TRUE\n    rightAngles: Null\n    messageAlign: "false"`
  ),
  "every way to write a number": frontmatter(
    `config:\n  gantt:\n    barHeight: 0x1F\n    barGap: 0o17\n    topPadding: .5\n    leftPadding: 007\n    fontSize: +1.2e1\n    rightPadding: -4`
  ),
  "text that only looks like a number": frontmatter(
    `config:\n  gantt:\n    axisFormat: 1_000\n    tickInterval: 1day`
  ),
  "a value on its own line": frontmatter(
    `config:\n  flowchart:\n    curve:\n      basis\n  layout: elk`
  ),
  "plain text over several lines": frontmatter(
    `config:\n  gantt:\n    axisFormat: week\n      of\n\n      %d\n  layout: elk`
  ),
  "quoted text over several lines": frontmatter(
    `config:\n  gantt:\n    axisFormat: "week\n      of \\\n      %d"\n  layout: 'e\n\n    lk'`
  ),
  escapes: frontmatter(
    String.raw`config:\n  gantt:\n    axisFormat: "\U0001F600 \x41 \u00e9 \t \" \\ \/"`.replaceAll(
      "\\n  ",
      "\n  "
    )
  ),
  "apostrophes and percent signs": frontmatter(
    `config:\n  gantt:\n    axisFormat: 'it''s %%d }%% day'\n    tickInterval: "it's"`
  ),
  "block text": frontmatter(
    `config:\n  gantt:\n    axisFormat: |-\n      %d\n        of\n\n      %m\n    tickInterval: >\n      one\n      two\n\n      three\n  layout: elk`
  ),
  "a list at the indent of its key": frontmatter(
    `config:\n  journey:\n    actorColours:\n    - "#ff0000"\n    - blue # last\n  layout: elk`
  ),
  "lists of maps and lists": frontmatter(
    `config:\n  custom:\n    - name: a\n      size: 1\n    -\n      name: b\n    - - 1\n      - 2\n    - [3, {x: 4}]`
  ),
  "indented front matter": `  ---\n  title: Orders\n  config:\n    layout: elk\n  ---\n  ${BODY}`,
  "a comment and a directive before front matter": `\n%% Orders\n%%{init: {"flowchart": {"curve": "basis"}}}%%\n---\nconfig:\n  layout: elk\n---\n${BODY}`,
  "a YAML document marker below the opening fence": `---\n---\nconfig:\n  layout: elk\n---\n${BODY}`,
  "a blank line above a YAML document marker": `---\n\n---\nconfig:\n  layout: elk\n---\n${BODY}`,
  "empty front matter": `---\n---\n${BODY}`,
  "names that every object has": frontmatter(`config:\n  toString:\n    a: 1\n  layout: elk`),
  "a directive in single quotes": `%%{init: {'layout': 'elk', 'flowchart': {'nodeSpacing': 80}}}%%\n${BODY}`,
  "a directive without a colon": `%%{init {"layout": "elk"}}%%\n${BODY}`,
  "a directive over several lines": `%%{\n  initialize: {\n    "layout": "elk"\n  }\n}%%\n${BODY}`,
  "a directive inside a comment": `%% old: %%{init: {"layout": "elk"}}%%\n${BODY}`,
  "a directive on the header's line": `%%{init: {"layout": "elk"}}%% ${BODY}`,
  "a directive after the header": `flowchart LR\n  A --> B\n  %%{init: {"layout": "elk"}}%%\n  B --> C`,
  "directives and front matter for one section": `---\nconfig:\n  flowchart:\n    curve: basis\n    nodeSpacing: 80\n---\n%%{init: {"flowchart": {"curve": "linear"}}}%%\n%%{init: {"flowchart": {"rankSpacing": 90}}}%%\n${BODY}`,
  "a comment that is not a directive": `%% {init: {"layout": "elk"}}%%\n${BODY}`,
};

describe("author settings, compared with what Mermaid reads", () => {
  const THEME = ["theme", "themeVariables", "look", "handDrawn", "fontFamily"];
  const authorConfigOf = async (code: string) =>
    Object.fromEntries(
      Object.entries(await configOf(code)).filter(([key]) => !THEME.includes(key))
    );

  describe.each(Object.entries(READABLE))("%s", (_name, source) => {
    it("reads the same settings", async () => {
      const { settings } = readDiagramSource(source);
      expect(settings.unreadable).toBe(false);
      expect(mergeSettings({}, settings.config)).toEqual(await authorConfigOf(source));
    });

    it.each(COMBINATIONS)("exports them in $outputFormat for $configTarget", async (options) => {
      const code = themed(source, options);
      const { layout = "dagre", ...rest } = await authorConfigOf(source);
      const exported = await authorConfigOf(code);
      if (options.configTarget !== "mermaid-13") expect(exported).toEqual({ layout, ...rest });
      else expect(exported).toEqual(await authorConfigOf(source));
      const type = async (text: string) => ((await mermaid.parse(text)) || {}).diagramType;
      expect(await type(code)).toBe(await type(source));
      expect(themed(code, options)).toBe(code);
    });
  });

  it.each([
    ["a tag", frontmatter("config:\n  layout: !!str elk")],
    ["an anchor", frontmatter("config:\n  flowchart: &shared\n    curve: basis")],
    ["a repeated key", frontmatter("config:\n  layout: elk\n  layout: dagre")],
    ["a tab for indentation", frontmatter("config:\n\tlayout: elk")],
    ["uneven indentation", frontmatter("config:\n  layout: elk\n    curve: basis")],
    ["an unknown escape", frontmatter('config:\n  layout: "\\q"')],
    ["text after a comment", frontmatter("config:\n  layout: elk # no\n    more")],
    ["a list in a map", frontmatter("config:\n  layout: elk\n  - a")],
    ["an open bracket", frontmatter("config:\n  flowchart: {curve: basis")],
    ["front matter that never closes", `---\ntitle: Orders\n${BODY}`],
    ["bare words in a directive", `%%{init: {layout: elk}}%%\n${BODY}`],
    ["an apostrophe in a directive", `%%{init: {"gantt": {"axisFormat": "it's"}}}%%\n${BODY}`],
    ["a directive that never closes", `%%{init: {"layout": "elk"}\n${BODY}`],
  ])("reports %s, which Mermaid refuses or ignores", async (_name, source) => {
    const config = await mermaid.parse(source, { suppressErrors: true });
    expect(config ? config.config : {}).not.toMatchObject({ layout: "elk" });
    expect(readDiagramSource(source).settings.unreadable).toBe(true);
  });

  it("skips null and adds lists up when it merges, as Mermaid does", () => {
    const merged = mergeSettings(
      { curve: "linear", colors: ["red"] },
      { curve: null, colors: ["red", "blue"] }
    );
    expect(merged).toEqual({ curve: "linear", colors: ["red", "blue"] });
  });

  it("stays fast on hostile input", () => {
    const start = performance.now();
    detectDiagram(`${"%%{init: ".repeat(20_000)}\n${BODY}`);
    themed(`${"%%{init: ".repeat(20_000)}\n${BODY}`);
    themed(frontmatter(`config:\n  a: [\n${"    1,\n".repeat(20_000)}  ]`));
    themed(frontmatter(`config:\n  a${" ".repeat(50_000)}b`));
    themed(frontmatter(`config:\n  ${"a ".repeat(50_000)}`));
    themed(`%%{init: ${"[".repeat(50_000)}${"]".repeat(50_000)}}%%\n${BODY}`);
    expect(performance.now() - start).toBeLessThan(3000);
  });
});

it("keeps a space at the end of the last line, which a Wardley map needs", () => {
  const map = "wardley-beta\nevolution A -> ";
  const options = { palette, diagramFamily: "wardley" } as ExportOptions;
  expect(generateThemedCode(`${map}\n\n`, options).endsWith(map)).toBe(true);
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
