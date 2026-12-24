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
import { familyThemeOverlay } from "@/lib/family-theming";
import { BUILTIN_PALETTES, type Palette, REQUIRED_COLOR_KEYS } from "@/lib/palettes";
import { contrastRatioOf } from "@/lib/contrast";
import { isLegibleOn, lightnessVariants, mixColors } from "@/lib/legible-colors";
import type { DiagramFamily } from "@/lib/detector";

type Vars = Record<string, string>;
/** A text variable and the fills it is drawn on. Names resolve in the overlay, then the palette. */
type Pairing = [text: string, fills: string[]];

function paletteVars(palette: Palette): Vars {
  return Object.fromEntries(palette.colors.map((color) => [color.key, color.value]));
}

function resolve(palette: Palette, family: DiagramFamily, look: "classic" | "neo" = "classic") {
  const overlay = familyThemeOverlay(palette, family, true, look);
  const vars: Vars = { ...paletteVars(palette) };
  for (const [key, value] of Object.entries(overlay)) {
    if (typeof value === "string") vars[key] = value;
  }
  return vars;
}

const indices = (count: number, from = 0) => Array.from({ length: count }, (_, i) => i + from);

/** Pairings with a single fill, or fills the engine controls. Always satisfiable. */
const GUARANTEED: Partial<Record<DiagramFamily, Pairing[]>> = {
  eventModeling: [
    [
      "emTextColor",
      ["emCommandFill", "emEventFill", "emReadModelFill", "emProcessorFill", "emUiFill"],
    ],
    ["emSwimlaneLabelColor", ["background", "emSwimlaneBackgroundOdd"]],
  ],
  cynefin: ["cynefinLabelColor", "cynefinTextColor"].map((key) => [
    key,
    [
      "background",
      "cynefinClearBg",
      "cynefinComplexBg",
      "cynefinComplicatedBg",
      "cynefinChaoticBg",
      "cynefinConfusionBg",
    ],
  ]),
  railroad: [
    ["railroadRuleNameColor", ["background"]],
    ["railroadTerminalTextColor", ["railroadTerminalFill"]],
    ["railroadNonTerminalTextColor", ["railroadNonTerminalFill"]],
  ],
  treeView: [
    ["treeViewLabelColor", ["background", "treeViewHighlightBg"]],
    ["treeViewDirLabelColor", ["background", "treeViewHighlightBg"]],
    ["treeViewDescriptionColor", ["background", "treeViewHighlightBg"]],
  ],
  sequenceDiagram: [
    ["actorTextColor", ["actorBkg", "background"]],
    ["labelTextColor", ["labelBoxBkgColor"]],
    ["noteTextColor", ["noteBkgColor"]],
    ["signalTextColor", ["background"]],
    ["loopTextColor", ["background"]],
    ["sequenceNumberColor", ["signalColor"]],
  ],
  stateDiagram: [
    ["stateLabelColor", ["stateBkg"]],
    ["compositeTitleColor", ["compositeTitleBackground"]],
    ["transitionLabelColor", ["stateEdgeLabelBackground"]],
    ["stateEdgeLabelColor", ["stateEdgeLabelBackground"]],
  ],
  erDiagram: [
    ["erRowOddTextColor", ["rowOdd"]],
    ["erRowEvenTextColor", ["rowEven"]],
    ["erEdgeLabelColor", ["erEdgeLabelBackground"]],
  ],
  classDiagram: [["classEdgeLabelColor", ["classEdgeLabelBackground"]]],
  gantt: [
    ["taskTextColor", ["taskBkgColor"]],
    ["critTextColor", ["critBkgColor"]],
  ],
  gitGraph: [
    ...indices(8).map((i): Pairing => [`gitBranchLabel${i}`, [`git${i}`]]),
    ["tagLabelColor", ["tagLabelBackground"]],
    ["commitLabelColor", ["commitLabelBackground"]],
  ],
  quadrantChart: [
    ...indices(4, 1).map((n): Pairing => [`quadrant${n}TextFill`, [`quadrant${n}Fill`]]),
    ["quadrantPointTextFill", ["quadrant1Fill", "quadrant2Fill", "quadrant3Fill", "quadrant4Fill"]],
    ["quadrantTitleFill", ["background"]],
    ["quadrantXAxisTextFill", ["background"]],
    ["quadrantYAxisTextFill", ["background"]],
  ],
  c4Diagram: [
    [
      "c4ElementTextColor",
      [
        "c4PersonBgColor",
        "c4SystemBgColor",
        "c4ContainerBgColor",
        "c4ComponentBgColor",
        "c4ExternalSystemBgColor",
      ],
    ],
    ["c4TitleColor", ["background"]],
    ["c4EdgeLabelColor", ["c4EdgeLabelBackground"]],
  ],
  packet: [
    ["packetLabelColor", ["packetBlockFillColor"]],
    ["packetStartByteColor", ["background"]],
    ["packetEndByteColor", ["background"]],
    ["packetTitleColor", ["background"]],
  ],
  venn: [
    ["vennSetTextColor", ["background"]],
    ["vennTitleTextColor", ["background"]],
  ],
};

const SCALE_FAMILIES: DiagramFamily[] = ["timeline", "mindmap", "treemap"];

function expectLegible(vars: Vars, [text, fills]: Pairing, context: string) {
  const textValue = vars[text];
  const fillValues = fills.map((fill) => vars[fill]);
  expect(textValue, `${context}: ${text} is not set`).toBeTruthy();
  for (const [index, fill] of fillValues.entries()) {
    expect(fill, `${context}: ${fills[index]} is not set`).toBeTruthy();
  }
  const worst = Math.min(...fillValues.map((fill) => contrastRatioOf(textValue, fill) ?? 0));
  expect(
    isLegibleOn(textValue, fillValues),
    `${context}: ${text} ${textValue} on ${fills.join(", ")} is ${worst.toFixed(2)}:1`
  ).toBe(true);
}

/** Deterministic palettes that stress the guard: mid-tones, inversions, low contrast. */
function syntheticPalettes(count: number): Palette[] {
  let seed = 20261223;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const hex = () =>
    `#${[0, 0, 0]
      .map(() =>
        Math.floor(next() * 256)
          .toString(16)
          .padStart(2, "0")
      )
      .join("")}`;
  return Array.from({ length: count }, (_, index) => ({
    id: `synthetic-${index}`,
    name: `Synthetic ${index}`,
    description: "Generated for the legibility guard test",
    version: "0.0.0",
    colors: REQUIRED_COLOR_KEYS.map((key) => ({ key, label: key, value: hex() })),
    attribution: {
      enabledByDefault: false,
      label: "",
      url: "",
      themeName: "",
      toolName: "",
      toolVersion: "",
    },
  }));
}

describe.each([
  ["built-in themes", BUILTIN_PALETTES],
  ["60 generated palettes", syntheticPalettes(60)],
])("legibility guard: %s", (_label, palettes) => {
  for (const [family, pairings] of Object.entries(GUARANTEED) as [DiagramFamily, Pairing[]][]) {
    it(`${family}: derived labels reach AA on their fills`, () => {
      for (const palette of palettes) {
        const vars = resolve(palette, family);
        for (const pairing of pairings) expectLegible(vars, pairing, `${palette.id} ${family}`);
      }
    });
  }

  it("pie: the section label reads on every slice at the drawn opacity", () => {
    for (const palette of palettes) {
      const vars = resolve(palette, "pie");
      const slices = indices(12, 1).map((n) => mixColors(vars[`pie${n}`], vars.background, 0.7));
      expect(isLegibleOn(vars.pieSectionTextColor, slices), palette.id).toBe(true);
      expect(isLegibleOn(vars.pieTitleTextColor, [vars.background]), palette.id).toBe(true);
    }
  });

  it("journey: the shared text color reads on every section fill", () => {
    for (const palette of palettes) {
      const vars = resolve(palette, "journey");
      const text = vars.textColor ?? vars.primaryTextColor;
      const fills = indices(8).map((i) => vars[`fillType${i}`]);
      expect(isLegibleOn(text, fills), palette.id).toBe(true);
    }
  });

  for (const family of SCALE_FAMILIES) {
    it(`${family}: every scale label reads on its slot and on the slot's tint`, () => {
      for (const palette of palettes) {
        const vars = resolve(palette, family);
        for (const i of indices(12)) {
          const fill = vars[`cScale${i}`];
          const shades =
            family === "treemap"
              ? [fill, mixColors(fill, vars.background, 0.5)]
              : lightnessVariants(fill);
          expect(
            isLegibleOn(vars[`cScaleLabel${i}`], shades),
            `${palette.id} ${family} slot ${i}: ${vars[`cScaleLabel${i}`]} on ${shades.join(", ")}`
          ).toBe(true);
        }
      }
    });
  }

  it("mindmap: the root label reads on the root fill", () => {
    for (const palette of palettes) {
      const vars = resolve(palette, "mindmap");
      expect(isLegibleOn(vars.gitBranchLabel0, [vars.git0]), palette.id).toBe(true);
    }
  });

  it("neo look: mindmap labels read on the node background", () => {
    for (const palette of palettes) {
      const vars = resolve(palette, "mindmap", "neo");
      for (const i of indices(12)) {
        expect(isLegibleOn(vars[`cScaleLabel${i}`], [vars.mainBkg]), palette.id).toBe(true);
      }
    }
  });
});

describe("legibility guard: built-in themes, multi-fill pairings", () => {
  it("gantt: labels on active and done bars, and labels outside bars, reach AA", () => {
    for (const palette of BUILTIN_PALETTES) {
      const vars = resolve(palette, "gantt");
      expectLegible(
        vars,
        ["taskTextDarkColor", ["activeTaskBkgColor", "doneTaskBkgColor"]],
        `${palette.id} gantt`
      );
      const rows = ["sectionBkgColor", "altSectionBkgColor", "sectionBkgColor2"].map((key) =>
        mixColors(vars[key], vars.background, 0.2)
      );
      expect(isLegibleOn(vars.taskTextOutsideColor, rows), palette.id).toBe(true);
      // Section names are drawn in the declared title color on the same rows.
      expect(isLegibleOn(vars.titleColor, rows), `${palette.id} section names`).toBe(true);
    }
  });

  it("neo look: branch colors double as label text and reach AA on the node and the page", () => {
    for (const palette of BUILTIN_PALETTES) {
      const vars = resolve(palette, "gitGraph", "neo");
      for (const i of indices(8)) {
        expect(isLegibleOn(vars[`git${i}`], [vars.mainBkg, vars.background]), palette.id).toBe(
          true
        );
      }
    }
  });
});

describe("legibility guard: boundaries", () => {
  it("never rewrites a color the palette declares", () => {
    const declared = new Set<string>(REQUIRED_COLOR_KEYS);
    const families: DiagramFamily[] = [
      "sequenceDiagram",
      "stateDiagram",
      "gantt",
      "pie",
      "gitGraph",
      "quadrantChart",
      "timeline",
      "mindmap",
      "treemap",
      "c4Diagram",
      "journey",
      "packet",
      "venn",
    ];
    for (const palette of BUILTIN_PALETTES) {
      for (const family of families) {
        for (const look of ["classic", "neo"] as const) {
          const overlay = familyThemeOverlay(palette, family, true, look);
          for (const key of Object.keys(overlay)) {
            expect(declared.has(key), `${family} overlay sets declared key ${key}`).toBe(false);
          }
        }
      }
    }
  });

  it("leaves a palette whose pairings already pass untouched", () => {
    const okhp3 = BUILTIN_PALETTES.find((palette) => palette.id === "overkill-hill")!;
    const vars = paletteVars(okhp3);
    const sequence = familyThemeOverlay(okhp3, "sequenceDiagram", true);
    expect(sequence.actorBkg).toBe(vars.primaryColor);
    expect(sequence.actorTextColor).toBe(vars.primaryTextColor);
    const pie = familyThemeOverlay(okhp3, "pie", true);
    expect(pie.pie1).toBe(vars.primaryColor);
  });

  it("passes unreadable palette values through instead of inventing colors", () => {
    const palette: Palette = {
      ...BUILTIN_PALETTES[0],
      colors: BUILTIN_PALETTES[0].colors.map((color) =>
        color.key === "primaryColor" ? { ...color, value: "var(--brand)" } : color
      ),
    };
    const overlay = familyThemeOverlay(palette, "stateDiagram", true);
    expect(overlay.stateBkg).toBe("var(--brand)");
  });
});
