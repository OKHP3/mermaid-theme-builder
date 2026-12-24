import { describe, expect, it } from "vitest";
import { createMermaid } from "mermaid";
import { familyThemeOverlay, sankeyNodeNames } from "@/lib/family-theming";
import { generatePromptScaffold } from "@/lib/prompt-scaffold";
import { generateThemedCode, getClassDefs } from "@/lib/theme-engine";
import { contrastRatio } from "@/lib/contrast";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import type { DiagramFamily } from "@/lib/detector";

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const lines = (count: number, line: (i: number) => string | string[]) =>
  range(count).flatMap(line).join("\n");

// Small diagrams that together draw every element and color slot a family can.
const FIXTURES: Partial<Record<DiagramFamily, string[]>> = {
  sequenceDiagram: [
    `sequenceDiagram
autonumber
actor A
participant B
A->>+B: hi
Note over A,B: note
loop again
B-->>-A: yo
end`,
  ],
  stateDiagram: [
    `stateDiagram-v2
[*] --> A
A --> B : go
state C {
[*] --> D
state E {
[*] --> F
}
}
B --> C
note right of A : a note`,
  ],
  erDiagram: [`erDiagram\nA ||--o{ B : has\nA {\nstring x\nint y\nint z\n}`],
  classDiagram: [`classDiagram\nclass A {\n+x\n}\nA --> B : uses\nnote for A "a note"`],
  journey: [
    `journey\ntitle t\n${lines(8, (i) => [`section s${i}`, `task${i}: 3: A, B, C, D, E, F`])}`,
  ],
  gantt: [
    `gantt
title t
dateFormat YYYY-MM-DD
excludes weekends
section A
done task :done, 2026-01-01, 9d
active task :active, 2026-01-02, 9d
critical task :crit, 2026-01-03, 9d
plain :2026-01-04, 9d
a long label that cannot fit :2026-01-05, 1d
section B
b :2026-01-06, 9d
section C
c :2026-01-07, 9d
section D
d :2026-01-08, 9d
freeze :vert, 2026-01-09, 0d`,
    "gantt\ndateFormat YYYY-MM-DD\nspans today :2020-01-01, 36500d",
  ],
  pie: [`pie title t\n${lines(12, (i) => `"s${i}" : 10`)}`],
  gitGraph: [
    `gitGraph\ncommit tag: "v1"\n${lines(7, (i) => [`branch b${i}`, `commit id: "c${i}"`])}`,
  ],
  quadrantChart: [
    `quadrantChart
title t
x-axis Low --> High
y-axis Low --> High
quadrant-1 a
quadrant-2 b
quadrant-3 c
quadrant-4 d
P: [0.3, 0.6]`,
  ],
  timeline: [`timeline\ntitle t\n${lines(13, (i) => `p${i} : e${i}`)}`],
  mindmap: [`mindmap\n  root((r))\n${lines(13, (i) => [`    b${i}`, `      c${i}`])}`],
  kanban: [`kanban\n${lines(13, (i) => [`  c${i}[Col ${i}]`, `    t${i}[Task]`])}`],
  xychart: [
    `---
config:
  xyChart:
    showDataLabel: true
---
xychart
title "t"
x-axis "x" [a, b]
y-axis "y" 0 --> 10
${lines(6, (i) => `bar "s${i}" [5, 8]`)}`,
  ],
  block: [`block\ncolumns 2\nblock:g\na\nend\nb\na -- "l" --> b`],
  c4Diagram: [
    `C4Component
title t
Enterprise_Boundary(e, "E") {
Person(p, "P")
Person_Ext(px, "PX")
System(s, "S")
System_Ext(sx, "SX")
Container(c, "C")
Container_Ext(cx, "CX")
Component(m, "M")
Component_Ext(mx, "MX")
}
Rel(p, s, "uses")`,
    `c4-beta
title t
person p "P"
softwareSystem s "S" {
container c "C" {
component m "M"
}
}
softwareSystem x "X" :::external
softwareSystem y "Y"
softwareSystem z "Z" {
  container d "D"
}
infrastructureNode n "N"
p --> m : "uses"`,
  ],
  requirementDiagram: [
    `requirementDiagram
requirement r {
id: 1
text: t
}
element e {
type: x
}
e - satisfies -> r`,
  ],
  architectureBeta: [
    `architecture-beta
group g(cloud)[G]
service a(server)[A] in g
service b(database)[B] in g
a:R --> L:b`,
  ],
  packet: [`packet\ntitle t\n0-15: "A"\n16-31: "B"`],
  treemap: [`treemap-beta\ntitle t\n${lines(13, (i) => [`"s${i}"`, `  "l${i}": 10`])}`],
  venn: [`venn-beta\ntitle t\n${lines(8, (i) => `set S${i}["Set ${i}"]`)}\nunion S0,S1["both"]`],
  wardley: [
    `---
config:
  wardley-beta:
    showGrid: true
---
wardley-beta
title t
anchor User [0.95, 0.5]
component A [0.8, 0.6]
component B [0.4, 0.4]
User -> A
A -> B
evolve B 0.8
annotations [0.2, 0.2]
annotation 1,[0.5, 0.5] "note"`,
  ],
  treeView: [`treeView-beta\nsrc/\n    index.ts :::highlight icon(logos:x) ## entry\n    lib/`],
  zenuml: [
    `zenuml
title t
// comment
A.call() {
if (x) {
B->C: msg
}
== divider ==
return ok
}`,
  ],
  radar: [`radar-beta\naxis a, b, c\n${lines(12, (i) => `curve c${i}{${i + 1}, 2, 3}`)}`],
  eventModeling: [
    `eventmodeling
tf 01 ui CartUI
tf 02 cmd AddItem
tf 03 evt ItemAdded
tf 04 rmo CartItems
tf 05 pcr Payments.Processor
tf 06 cmd Pay`,
  ],
  cynefin: [
    `cynefin-beta
complex
"a"
complicated
"b"
chaotic
"c"
clear
"d"
confusion
"e"
complex --> clear : "l"`,
  ],
  railroad: [`railroad-beta\nrule = sequence(terminal("a"), nonterminal("b"), special("c")) ;`],
  usecase: [
    `usecase-beta
actor A("A")
systemBoundary "S"
U1("One")
U2("Two")
end
A --> U1
U1 ..> : include U2
U2 ..> : extend U1
note for U1 "a note"`,
  ],
  agentflow: [
    `agentflow-beta
flow f["F"]
  a["A"]
  b["B"]
  a -->|go| b
end
flow g["G"]
  c["C"]
end
g@{ view: "collapsed" }`,
  ],
  json: [
    `json
{ "s": "x", "n": 1, "b": true, "z": null, "c": "#ff0000",
"deep": { "k": { "k": 1 } } }`,
    `json
{ "a": { "b": 1 } }
a@{ view: collapsed }`,
  ],
};

// Flowchart and swimlane labels come from palette tokens, sankey from config, and
// ishikawa and info declare no variables of their own.
const NO_OVERLAY = ["flowchart", "swimlane", "sankey", "ishikawa", "info", "unknown"];

const mermaid = createMermaid();

async function draw(source: string, themeVariables: object): Promise<string> {
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    themeVariables: themeVariables as Record<string, string>,
    output: { cssVariables: false },
  });
  return (await mermaid.render("probe", source)).svg;
}

/** Each variable path of an overlay, with a copy of the overlay that changes only it. */
function variants(overlay: Record<string, unknown>): [string, Record<string, unknown>][] {
  const other = (value: unknown) => {
    if (value === "true") return "false";
    if (value === "1") return "0.4";
    return String(value).includes(",") ? "#010203,#040506,#070809" : "#010203";
  };
  return Object.entries(overlay).flatMap(([key, value]) =>
    typeof value === "object"
      ? variants(value as Record<string, unknown>).map(
          ([path, child]) => [`${key}.${path}`, { ...overlay, [key]: child }] as const
        )
      : [[key, { ...overlay, [key]: other(value) }] as const]
  ) as [string, Record<string, unknown>][];
}

const slate = BUILTIN_PALETTES.find((palette) => palette.id === "slate-ember")!;

describe("Mermaid 13 overlays", () => {
  it("covers every family that has theme variables of its own", () => {
    const missing = DIAGRAM_CAPABILITIES.map((c) => c.id).filter(
      (id) => !NO_OVERLAY.includes(id) && !(id in FIXTURES)
    );
    // The catalog also lists diagram types that Mermaid cannot draw.
    for (const id of missing) expect(familyThemeOverlay(slate, id, "mermaid-13"), id).toEqual({});
    for (const id of Object.keys(FIXTURES) as DiagramFamily[]) {
      expect(Object.keys(familyThemeOverlay(slate, id, "mermaid-13")), id).not.toHaveLength(0);
    }
  });

  it.each(Object.entries(FIXTURES))(
    "%s emits only variables that change the drawing",
    async (family, sources) => {
      const overlay = familyThemeOverlay(slate, family as DiagramFamily, "mermaid-13");
      const before = await Promise.all(sources.map((source) => draw(source, overlay)));
      const dead: string[] = [];
      for (const [name, changed] of variants(overlay)) {
        let read = false;
        for (const [index, source] of sources.entries()) {
          if ((await draw(source, changed)) !== before[index]) {
            read = true;
            break;
          }
        }
        if (!read) dead.push(name);
      }
      expect(dead).toEqual([]);
    },
    60_000
  );
});

const TARGETS = ["mermaid-13", "any-version", "legacy"] as const;
const PAGE = "background";
const numbered = (ink: string, fill: string, count: number, first = 0): [string, string][] =>
  range(count).map((i) => [`${ink}${i + first}`, `${fill}${i + first}`]);
const onPage = (...inks: string[]): [string, string][] => inks.map((ink) => [ink, PAGE]);
const onEach = (ink: string, ...fills: string[]): [string, string][] =>
  fills.map((fill) => [ink, fill]);

/** Ink and fill, by the variable that carries each. */
const PAIRS: Partial<Record<DiagramFamily, [string, string][]>> = {
  sequenceDiagram: [
    ["actorTextColor", "actorBkg"],
    ["labelTextColor", "labelBoxBkgColor"],
    ["noteTextColor", "noteBkgColor"],
    ["sequenceNumberColor", "signalColor"],
    ["signalTextColor", "activationBkgColor"],
    ...onPage("actorTextColor", "signalTextColor", "loopTextColor"),
  ],
  stateDiagram: [
    ["stateLabelColor", "stateBkg"],
    ["compositeTitleColor", "compositeTitleBackground"],
    ["transitionLabelColor", "stateEdgeLabelBackground"],
    ["noteTextColor", "noteBkgColor"],
    ...onPage("stateLabelColor"),
  ],
  erDiagram: [["erEdgeLabelColor", "erEdgeLabelBackground"]],
  classDiagram: [
    ["classText", "mainBkg"],
    ["classEdgeLabelColor", "edgeLabelBackground"],
    ["noteTextColor", "noteBkgColor"],
  ],
  journey: range(8).map((i) => ["primaryTextColor", `fillType${i}`]),
  gantt: [
    ["taskTextColor", "taskBkgColor"],
    ["taskTextDarkColor", "activeTaskBkgColor"],
    ["taskTextDarkColor", "doneTaskBkgColor"],
    ["critTextColor", "critBkgColor"],
    ["taskTextOutsideColor", "excludeBkgColor"],
    ...onPage("taskTextOutsideColor", "vertLineColor"),
  ],
  pie: [
    ...range(12).map((i): [string, string] => ["pieSectionTextColor", `pie${i + 1}`]),
    ...onPage("pieTitleTextColor", "pieLegendTextColor"),
  ],
  gitGraph: [...numbered("gitBranchLabel", "git", 8), ["tagLabelColor", "tagLabelBackground"]],
  quadrantChart: range(4).flatMap((i): [string, string][] => [
    [`quadrant${i + 1}TextFill`, `quadrant${i + 1}Fill`],
    ["quadrantPointTextFill", `quadrant${i + 1}Fill`],
  ]),
  timeline: [...numbered("cScaleLabel", "cScale", 12), ...onPage("cScaleLabel11")],
  mindmap: [...numbered("cScaleLabel", "cScale", 11, 1), ["gitBranchLabel0", "git0"]],
  kanban: numbered("kanbanColumnLabel", "kanbanColumn", 12),
  c4Diagram: [
    ...["Person", "System", "Container", "Component"].flatMap((kind): [string, string][] => [
      ["c4ElementTextColor", `c4${kind}BgColor`],
      ["c4ElementTextColor", `c4External${kind}BgColor`],
    ]),
    ["c4EdgeLabelColor", "c4EdgeLabelBackground"],
    ...onPage("c4TitleColor", "c4BoundaryColor", "c4PersonColor", "c4ContainerColor"),
  ],
  requirementDiagram: [
    ["requirementTextColor", "requirementBackground"],
    ["relationLabelColor", "relationLabelBackground"],
  ],
  packet: [
    ["packetLabelColor", "packetBlockFillColor"],
    ...onPage("packetStartByteColor", "packetEndByteColor", "packetTitleColor"),
  ],
  treemap: [...numbered("cScaleLabel", "cScale", 12), ...numbered("cScaleLeafLabel", "cScale", 12)],
  venn: onPage("vennTitleTextColor", "vennSetTextColor"),
  wardley: [
    ["wardleyAnnotationTextColor", "wardleyAnnotationFill"],
    ...onPage("wardleyAxisTextColor", "wardleyComponentLabelColor"),
  ],
  treeView: [
    ["treeViewLabelColor", "treeViewHighlightBg"],
    ...onPage("treeViewLabelColor", "treeViewDirLabelColor", "treeViewDescriptionColor"),
  ],
  zenuml: [
    ["zenumlActorTextColor", "zenumlActorBkg"],
    ["zenumlFragmentTextColor", "zenumlFragmentBkg"],
    ["zenumlDividerTextColor", "zenumlDividerBkg"],
    ["zenumlSequenceColor", "zenumlFragmentBkg"],
    ...onPage("zenumlMessageTextColor", "zenumlCommentColor", "zenumlSequenceColor"),
  ],
  eventModeling: [
    ...["Ui", "Processor", "ReadModel", "Command", "Event"].map((kind): [string, string] => [
      "emTextColor",
      `em${kind}Fill`,
    ]),
    ["emSwimlaneLabelColor", "emSwimlaneBackgroundOdd"],
  ],
  cynefin: ["Complex", "Complicated", "Chaotic", "Clear", "Confusion"].map((domain) => [
    "cynefinTextColor",
    `cynefin${domain}Bg`,
  ]),
  railroad: [
    ["railroadTerminalTextColor", "railroadTerminalFill"],
    ["railroadNonTerminalTextColor", "railroadNonTerminalFill"],
    ...onPage("railroadRuleNameColor"),
  ],
  usecase: [
    ["usecaseEdgeLabelColor", "usecaseEdgeLabelBackground"],
    ["noteTextColor", "noteBkgColor"],
  ],
  agentflow: [["agentflowEdgeLabelColor", "agentflowEdgeLabelBackground"]],
  json: [
    ["jsonHeaderTextColor", "jsonHeaderBkg0"],
    ...["Key", "String", "Number", "Boolean", "Null", "Summary"].flatMap((kind) =>
      onEach(`json${kind}Color`, "jsonBoxBkg")
    ),
  ],
};

const tokens = (palette: Palette) =>
  Object.fromEntries(palette.colors.map((color) => [color.key, color.value]));

describe.each(BUILTIN_PALETTES)("$id contrast", (palette) => {
  it("reaches 4.5:1 for every ink and fill pair of the Mermaid 13 overlays", () => {
    const failing = Object.entries(PAIRS).flatMap(([family, pairs]) => {
      const vars = {
        edgeLabelBackground: tokens(palette).background,
        ...familyThemeOverlay(palette, family as DiagramFamily, "mermaid-13"),
        ...tokens(palette),
      } as Record<string, string>;
      return pairs.flatMap(([ink, fill]) => {
        const ratio = contrastRatio(vars[ink], vars[fill]);
        return ratio !== null && ratio >= 4.5 ? [] : [`${family} ${ink}/${fill} ${ratio}`];
      });
    });
    expect(failing).toEqual([]);
  });

  it("gives every semantic class an ink that reads on its fill", () => {
    for (const def of getClassDefs(palette)) {
      expect(contrastRatio(def.color, def.fill), def.name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives every subgraph tier an ink that reads on its fill", () => {
    const scaffold = generatePromptScaffold(palette, {
      palette,
      diagramFamily: "flowchart",
      includeMetaComments: false,
      includeBadge: false,
    });
    const tiers = [...scaffold.matchAll(/style SubgraphName fill:([^,]+),.*?color:(#\w+)/g)];
    expect(tiers).toHaveLength(6);
    for (const [line, fill, color] of tiers) {
      const behind = fill === "transparent" ? tokens(palette).background : fill;
      expect(contrastRatio(color, behind), line).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("class colors that already pass", () => {
  it("stay as the palette has them", () => {
    const [primary] = getClassDefs(slate);
    expect(primary.color).toBe(tokens(slate).primaryTextColor);
  });
});

describe("Sankey node colors", () => {
  const source = `sankey-beta
%% a, comment, 1
"Power, grid",Homes,10
Homes,"The ""attic""",4`;
  const options = {
    palette: slate,
    diagramFamily: "sankey",
    includeMetaComments: false,
    includeBadge: false,
  } as const;

  it("reads quoted and plain node names", () => {
    expect(sankeyNodeNames(source)).toEqual(["Power, grid", "Homes", 'The "attic"']);
  });

  it.each(TARGETS)("paints every node for %s", async (target) => {
    const themed = generateThemedCode(source, { ...options, configTarget: target });
    const svg = await draw(themed, {});
    for (const stock of ["#4e79a7", "#f28e2c", "#e15759"]) expect(svg).not.toContain(stock);
  });

  it("keeps the author's color for a node they chose", () => {
    const own = `---\nconfig:\n  sankey:\n    nodeColors:\n      Homes: "#123456"\n---\n${source}`;
    const themed = generateThemedCode(own, { ...options, outputFormat: "frontmatter" });
    expect(themed).toContain('Homes: "#123456"');
    expect(themed).toContain("Power, grid");
  });
});

describe("any palette a person can enter", () => {
  const COLORS = [
    "#808080",
    "#ffffff",
    "#000000",
    "#ff0000",
    "#767676",
    "transparent",
    "teal",
    "x",
  ];

  it.each(TARGETS)("gets a value for every variable on %s", (target) => {
    for (const [i, background] of COLORS.entries()) {
      for (const text of COLORS) {
        const palette: Palette = {
          ...slate,
          colors: slate.colors.map((color, j) => ({
            ...color,
            value:
              color.key === "background"
                ? background
                : color.key === "textColor" || color.key === "primaryTextColor"
                  ? text
                  : COLORS[(i + j) % COLORS.length],
          })),
        };
        for (const { id } of DIAGRAM_CAPABILITIES) {
          const overlay = familyThemeOverlay(palette, id, target);
          for (const [name, value] of Object.entries(overlay)) {
            const values = typeof value === "string" ? [value] : Object.values(value);
            expect(
              values.every((entry) => typeof entry === "string" && !/undefined|NaN/.test(entry)),
              `${id} ${name}`
            ).toBe(true);
          }
        }
      }
    }
  });
});
