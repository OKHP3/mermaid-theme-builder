/**
 * Legibility guard: every text variable the theme engine derives must reach
 * WCAG AA on the fill it is drawn on.
 *
 * Background: before 0.13.0 the family overlays paired `primaryTextColor`
 * with fills it was never designed for. Ocean Depth, Forest Sage, and Violet
 * Mist drew dark actor labels on a dark primary fill at about 1.4:1. A browser
 * measurement across all built-in themes and gallery examples found 1,135 of
 * 8,436 labels below AA. See docs/legibility.md.
 *
 * These tests hold the pairings at the variable level, so they run without a
 * browser. The Playwright suite measures rendered diagrams.
 */

import { describe, it, expect } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import {
  familyThemeOverlay,
  neoColors,
  pageTextColors,
  readsOnAnyPage,
} from "@/lib/family-theming";
import { BUILTIN_PALETTES, type Palette, REQUIRED_COLOR_KEYS } from "@/lib/palettes";
import {
  compositeOver,
  contrastRatioOf,
  DARK_PAGE,
  LIGHT_PAGE,
  parseColor,
  toHex,
} from "@/lib/contrast";
import type { DiagramFamily } from "@/lib/detector";

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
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
    ["signalTextColor", "rectBkgColor"],
    ["loopTextColor", "rectBkgColor"],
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
  journey: range(8).map((i) => ["textColor", `fillType${i}`]),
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
    ["treeViewDirLabelColor", "treeViewHighlightBg"],
    ["treeViewDescriptionColor", "treeViewHighlightBg"],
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
  cynefin: ["cynefinTextColor", "cynefinLabelColor"].flatMap((ink) => [
    ...["Complex", "Complicated", "Chaotic", "Clear", "Confusion"].map(
      (domain): [string, string] => [ink, `cynefin${domain}Bg`]
    ),
    ...onPage(ink),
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

/** What the Neo look draws in other places. */
const NEO_PAIRS: typeof PAIRS = {
  mindmap: numbered("cScaleLabel", "cScale", 12),
  gitGraph: [
    ["gitTextInk", "mainBkg"],
    ...range(7).map((i): [string, string] => [`gitBranchLabel${i + 1}`, "mainBkg"]),
  ],
};

const tokens = (palette: Palette) =>
  Object.fromEntries(palette.colors.map((color) => [color.key, color.value]));

function variables(palette: Palette, family: DiagramFamily, look: "classic" | "neo") {
  return {
    // What Mermaid falls back to when a theme sets neither.
    edgeLabelBackground: tokens(palette).background,
    textColor: tokens(palette).primaryTextColor,
    ...familyThemeOverlay(palette, family, "mermaid-13"),
    ...(look === "neo" && neoColors(palette, family, true)),
    ...tokens(palette),
  } as Record<string, string>;
}

/** Pairs below AA. A pair of two colors that the palette declares is the author's to fix. */
function failing(palette: Palette, pairs: typeof PAIRS, look: "classic" | "neo"): string[] {
  const declared = tokens(palette);
  return (Object.entries(pairs) as [DiagramFamily, [string, string][]][]).flatMap(
    ([family, list]) => {
      const vars = variables(palette, family, look);
      return list
        .filter(([ink, fill]) => !(ink in declared && fill in declared))
        .filter(([ink, fill]) => !((contrastRatioOf(vars[ink], vars[fill]) ?? 0) >= 4.5))
        .map(
          ([ink, fill]) => `${palette.id} ${family} ${ink} ${vars[ink]} on ${fill} ${vars[fill]}`
        );
    }
  );
}

const themeOf = (id: string, colors: Record<string, string>): Palette => ({
  ...BUILTIN_PALETTES[0],
  id,
  colors: Object.entries(colors).map(([key, value]) => ({ key, label: key, value })),
});

/** Deterministic palettes that stress the guard: mid-tones, inversions, low contrast. */
function syntheticPalettes(count: number): Palette[] {
  let seed = 20261223;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const channel = () =>
    Math.floor(next() * 256)
      .toString(16)
      .padStart(2, "0");
  return range(count).map((index) =>
    themeOf(
      `synthetic-${index}`,
      Object.fromEntries(
        REQUIRED_COLOR_KEYS.map((key) => [key, `#${channel()}${channel()}${channel()}`])
      )
    )
  );
}

/** Brand color on the nodes with white text, on a white page, and the same thing in the dark. */
const DARK_NODES = themeOf("dark-nodes", {
  primaryColor: "#0b3d5c",
  primaryTextColor: "#ffffff",
  primaryBorderColor: "#072a40",
  secondaryColor: "#7a3b12",
  tertiaryColor: "#3f5b6b",
  lineColor: "#b0531a",
  background: "#ffffff",
  mainBkg: "#0b3d5c",
  nodeBorder: "#072a40",
  clusterBkg: "#eef3f6",
  titleColor: "#0b3d5c",
});
const LIGHT_NODES = themeOf("light-nodes", {
  ...tokens(DARK_NODES),
  primaryColor: "#cfe6f5",
  primaryTextColor: "#0b1a24",
  secondaryColor: "#f3d3bd",
  tertiaryColor: "#c9d6de",
  background: "#0b1a24",
  mainBkg: "#cfe6f5",
  clusterBkg: "#12303f",
  titleColor: "#cfe6f5",
});

describe.each([
  ["built-in themes", BUILTIN_PALETTES],
  ["themes whose node text cannot be read on the page", [DARK_NODES, LIGHT_NODES]],
  ["60 generated palettes", syntheticPalettes(60)],
])("legibility guard: %s", (_label, palettes) => {
  it.each(["classic", "neo"] as const)("derived labels reach AA on their fills in %s", (look) => {
    const pairs = look === "neo" ? { ...PAIRS, ...NEO_PAIRS } : PAIRS;
    expect(palettes.flatMap((palette) => failing(palette, pairs, look))).toEqual([]);
  });
});

describe("legibility guard: text on nodes and on the page", () => {
  it.each([DARK_NODES, LIGHT_NODES])("needs two inks in $id", (palette) => {
    const { nodeTextColor, mainBkg, textColor, background } = variables(
      palette,
      "flowchart",
      "classic"
    );
    expect(contrastRatioOf(nodeTextColor, mainBkg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatioOf(textColor, background)).toBeGreaterThanOrEqual(4.5);
    const { rowEven } = variables(palette, "erDiagram", "classic");
    expect(contrastRatioOf(nodeTextColor, rowEven)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps one ink where it reads on both", () => {
    for (const palette of BUILTIN_PALETTES) {
      expect(familyThemeOverlay(palette, "flowchart", "mermaid-13")).toEqual({});
    }
  });
});

describe("legibility guard: a host page that is light or dark", () => {
  /** What a named host gets, with a figure whose name is on the page. */
  const hostVariables = (palette: Palette, family: DiagramFamily) =>
    ({
      ...variables(palette, family, "classic"),
      ...familyThemeOverlay(palette, family, "legacy", "sequenceDiagram\n  actor Reader"),
      ...tokens(palette),
      ...pageTextColors(palette, family),
    }) as Record<string, string>;
  /** A fill as it looks on each page, which differs only where the page shows through it. */
  const surfaces = (fill: string) =>
    [LIGHT_PAGE, DARK_PAGE].map((page) =>
      toHex(compositeOver(parseColor(fill)!, parseColor(page)!))
    );

  it.each(BUILTIN_PALETTES)("text reads on both pages and in its shapes in $id", (palette) => {
    const unreadable = (Object.entries(PAIRS) as [DiagramFamily, [string, string][]][])
      .filter(([family]) => readsOnAnyPage(family))
      .flatMap(([family, pairs]) => {
        const vars = hostVariables(palette, family);
        return pairs.flatMap(([ink, fill]) =>
          (fill === PAGE ? [LIGHT_PAGE, DARK_PAGE] : surfaces(vars[fill]))
            // A shape that shares its ink with the page cannot reach AA, only come close.
            .filter((surface) => !((contrastRatioOf(vars[ink], surface) ?? 0) >= 3.5))
            .map((surface) => `${family} ${ink} ${vars[ink]} on ${fill} ${surface}`)
        );
      });
    expect(unreadable).toEqual([]);
  });

  it("keeps the names in boxes at full strength where no name is on the page", () => {
    const [palette] = BUILTIN_PALETTES;
    const boxes = "sequenceDiagram\n  participant Reader";
    const { actorTextColor, actorBkg } = familyThemeOverlay(
      palette,
      "sequenceDiagram",
      "legacy",
      boxes
    ) as Record<string, string>;
    expect(contrastRatioOf(actorTextColor, actorBkg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("legibility guard: boundaries", () => {
  it("never rewrites a color the palette declares", () => {
    for (const palette of BUILTIN_PALETTES) {
      for (const { id } of DIAGRAM_CAPABILITIES) {
        const vars = variables(palette, id, "neo");
        for (const { key, value } of palette.colors) expect(vars[key], `${id} ${key}`).toBe(value);
      }
    }
  });

  it("passes unreadable palette values through instead of inventing colors", () => {
    const palette = themeOf("css", { ...tokens(DARK_NODES), primaryColor: "var(--brand)" });
    expect(familyThemeOverlay(palette, "stateDiagram", "mermaid-13").stateBkg).toBe("var(--brand)");
  });
});
