import { describe, it, expect } from "vitest";
import {
  DECLARED_PAIRINGS,
  type MeasuredLabel,
  auditDeclaredPairings,
  buildContrastGrid,
  declaredCanvas,
  describeReport,
  resolveHtmlLabelColors,
  resolveLabelColors,
  suggestTextFix,
  summarizePairs,
} from "@/lib/legibility";
import { contrastRatio, contrastRatioOf, toHex } from "@/lib/contrast";
import { BUILTIN_PALETTES, type ThemeColor } from "@/lib/palettes";

function colors(map: Record<string, string>): ThemeColor[] {
  return Object.entries(map).map(([key, value]) => ({ key, label: key, value }));
}

function label(overrides: Partial<MeasuredLabel>): MeasuredLabel {
  return {
    text: "Label",
    foreground: "#000000",
    background: "#ffffff",
    ratio: 21,
    large: false,
    level: "AAA",
    onCanvas: false,
    rect: { left: 0, top: 0, width: 10, height: 10 },
    ...overrides,
  };
}

describe("buildContrastGrid", () => {
  const grid = buildContrastGrid(
    colors({
      primaryColor: "#1a4f8a",
      primaryTextColor: "#3d3937",
      mainBkg: "#dbeafe",
      background: "#f0f9ff",
      titleColor: "#1e3a5f",
      fontFamily: "DM Sans",
    })
  );

  it("has one row per declared text color and one cell per declared fill", () => {
    expect(grid.rows.map((row) => row.textKey)).toEqual(["primaryTextColor", "titleColor"]);
    expect(grid.fills.map((fill) => fill.key)).toEqual(["primaryColor", "mainBkg", "background"]);
    for (const row of grid.rows) expect(row.cells).toHaveLength(3);
  });

  it("reports the dark-on-dark pairing as unsafe and the node pairing as safe", () => {
    const primaryText = grid.rows[0];
    expect(primaryText.unsafeOn).toEqual(["primaryColor"]);
    expect(primaryText.safeOn).toEqual(["mainBkg", "background"]);
    const cell = primaryText.cells.find((c) => c.fillKey === "primaryColor")!;
    expect(cell.ratio).toBeCloseTo(1.38, 1);
    expect(cell.level).toBe("fail");
  });

  it("skips values it cannot read instead of guessing", () => {
    const partial = buildContrastGrid(
      colors({ primaryTextColor: "var(--ink)", mainBkg: "#ffffff", titleColor: "#000000" })
    );
    expect(partial.rows.map((row) => row.textKey)).toEqual(["titleColor"]);
  });
});

describe("auditDeclaredPairings", () => {
  it("flags only pairings the author controls directly", () => {
    const grid = buildContrastGrid(
      colors({
        primaryColor: "#1a4f8a",
        primaryTextColor: "#3d3937",
        mainBkg: "#dbeafe",
        background: "#f0f9ff",
      })
    );
    // Primary text on the dark primary fails, but that pairing is derived.
    expect(auditDeclaredPairings(grid)).toEqual([]);
  });

  it("suggests a replacement that reaches AA on every declared fill", () => {
    const grid = buildContrastGrid(
      colors({
        titleColor: "#d94f63",
        background: "#fff7f1",
        clusterBkg: "#f9f3ef",
        mainBkg: "#fffdfa",
      })
    );
    const [issue] = auditDeclaredPairings(grid);
    expect(issue.textKey).toBe("titleColor");
    expect(issue.failingFills.map((fill) => fill.key).sort()).toEqual(
      ["background", "clusterBkg", "mainBkg"].sort()
    );
    expect(issue.suggestion).not.toBeNull();
    for (const fill of ["#fff7f1", "#f9f3ef", "#fffdfa"]) {
      expect(contrastRatioOf(issue.suggestion!, fill)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("reports no suggestion when the declared fills are too far apart", () => {
    const grid = buildContrastGrid(
      colors({
        titleColor: "#d94f63",
        background: "#000000",
        clusterBkg: "#ffffff",
        mainBkg: "#777777",
      })
    );
    const [issue] = auditDeclaredPairings(grid);
    expect(issue.suggestion).toBeNull();
  });

  it("every built-in theme passes its declared pairings", () => {
    for (const palette of BUILTIN_PALETTES) {
      const issues = auditDeclaredPairings(buildContrastGrid(palette.colors));
      expect(issues, `${palette.name} has declared pairings below AA`).toEqual([]);
    }
  });

  it("only names keys the palette schema knows", () => {
    for (const [textKey, fills] of Object.entries(DECLARED_PAIRINGS)) {
      expect(textKey).toMatch(/Color$/);
      expect(fills.length).toBeGreaterThan(0);
    }
  });
});

describe("suggestTextFix", () => {
  it("returns null for unknown rows or fills", () => {
    const grid = buildContrastGrid(colors({ titleColor: "#000000", background: "#ffffff" }));
    expect(suggestTextFix(grid, "missing", ["background"])).toBeNull();
    expect(suggestTextFix(grid, "titleColor", ["missing"])).toBeNull();
  });
});

describe("summarizePairs", () => {
  it("groups labels by pairing, counts them, and lists failures first", () => {
    const pairs = summarizePairs([
      label({ text: "A" }),
      label({ text: "B" }),
      label({ text: "C", foreground: "#777777", ratio: 4.48, level: "fail" }),
    ]);
    expect(pairs).toHaveLength(2);
    expect(pairs[0]).toMatchObject({ level: "fail", count: 1, sample: "C" });
    expect(pairs[1]).toMatchObject({ level: "AAA", count: 2, sample: "A" });
  });

  it("adds white-page and dark-page ratios for labels on the open canvas", () => {
    const [pair] = summarizePairs([label({ onCanvas: true })]);
    expect(pair.onLightPage).toBeCloseTo(21, 1);
    expect(pair.onDarkPage).toBeLessThan(1.2);
    const [shapePair] = summarizePairs([label({ onCanvas: false })]);
    expect(shapePair.onLightPage).toBeUndefined();
  });
});

describe("describeReport and declaredCanvas", () => {
  const base = { labels: [], pairs: [], truncated: false, canvas: "#ffffff" };

  it("summarizes pass, fail, and unmeasured states", () => {
    expect(describeReport({ ...base, total: 7, passing: 7, failing: 0, unmeasured: 0 })).toBe(
      "Contrast: all 7 labels pass AA"
    );
    expect(describeReport({ ...base, total: 1, passing: 1, failing: 0, unmeasured: 0 })).toBe(
      "Contrast: all 1 label passes AA"
    );
    expect(describeReport({ ...base, total: 49, passing: 47, failing: 2, unmeasured: 0 })).toBe(
      "Contrast: 2 of 49 labels below AA"
    );
    expect(describeReport({ ...base, total: 0, passing: 0, failing: 0, unmeasured: 12 })).toBe(
      "Contrast not measured"
    );
    expect(describeReport({ ...base, total: 0, passing: 0, failing: 0, unmeasured: 0 })).toBe(
      "No labels to check"
    );
  });

  it("returns the declared page color only when it is a readable opaque color", () => {
    expect(declaredCanvas(colors({ background: "#0f172a" }))).toBe("#0f172a");
    expect(declaredCanvas(colors({ background: "transparent" }))).toBeUndefined();
    expect(declaredCanvas(colors({ primaryColor: "#000000" }))).toBeUndefined();
  });
});

describe("resolveLabelColors", () => {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };

  it("blends a label over the page when no shape is behind it", () => {
    const colors = resolveLabelColors({ text: black, textAlpha: 0.5, behind: white });
    expect(toHex(colors.foreground)).toBe("#808080");
    expect(toHex(colors.background)).toBe("#ffffff");
  });

  it("blends a faded label over its own opaque shape", () => {
    const colors = resolveLabelColors({ text: white, textAlpha: 0.5, behind: white, top: black });
    expect(toHex(colors.background)).toBe("#000000");
    expect(toHex(colors.foreground)).toBe("#808080");
  });

  it("fades a shared group as one layer, keeping the contrast inside it", () => {
    // White text on a black rectangle inside a group at 60% opacity, over a
    // white page. The group is painted, then faded: text stays white on #666.
    const colors = resolveLabelColors({
      text: white,
      textAlpha: 0.6,
      behind: white,
      top: { ...black, a: 0.6 },
      shared: 0.6,
    });
    expect(toHex(colors.background)).toBe("#666666");
    expect(toHex(colors.foreground)).toBe("#ffffff");
    expect(contrastRatio(colors.foreground, colors.background)).toBeCloseTo(5.74, 1);
  });

  it("still fades text that has its own opacity inside a shared group", () => {
    const colors = resolveLabelColors({
      text: white,
      textAlpha: 0.3, // 0.5 of its own, inside a group at 0.6
      behind: white,
      top: { ...black, a: 0.6 },
      shared: 0.6,
    });
    // Inside the group: 50% white on black is #808080. Faded 60% over white.
    expect(toHex(colors.foreground)).toBe("#b3b3b3");
    expect(toHex(colors.background)).toBe("#666666");
  });

  it("treats a fully transparent shared group like independent layers", () => {
    const colors = resolveLabelColors({
      text: black,
      textAlpha: 1,
      behind: white,
      top: black,
      shared: 0,
    });
    expect(toHex(colors.background)).toBe("#000000");
  });
});

describe("resolveHtmlLabelColors", () => {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };

  it("reports no painted background when no element has one", () => {
    const colors = resolveHtmlLabelColors({
      text: black,
      levels: [{ opacity: 1 }, { background: { ...white, a: 0 }, opacity: 1 }],
      outerOpacity: 1,
      backdrop: white,
    });
    expect(colors.painted).toBe(false);
    expect(toHex(colors.background)).toBe("#ffffff");
    expect(toHex(colors.foreground)).toBe("#000000");
  });

  it("uses a CSS background the label paints over the SVG backdrop", () => {
    // White text on a white CSS background over a black SVG shape is 1:1.
    const colors = resolveHtmlLabelColors({
      text: white,
      levels: [{ background: white, opacity: 1 }],
      outerOpacity: 1,
      backdrop: black,
    });
    expect(colors.painted).toBe(true);
    expect(contrastRatio(colors.foreground, colors.background)).toBeCloseTo(1, 5);
  });

  it("fades the background and the text together under an ancestor's opacity", () => {
    // White text on a black background, inside a transparent parent at 50%
    // opacity, over a white backdrop. The browser paints white on mid gray.
    const colors = resolveHtmlLabelColors({
      text: white,
      levels: [{ background: black, opacity: 1 }, { opacity: 0.5 }],
      outerOpacity: 1,
      backdrop: white,
    });
    expect(toHex(colors.background)).toBe("#808080");
    expect(toHex(colors.foreground)).toBe("#ffffff");
    expect(contrastRatio(colors.foreground, colors.background)).toBeCloseTo(3.95, 1);
  });

  it("applies opacity from the foreignObject and its SVG ancestors to both", () => {
    const colors = resolveHtmlLabelColors({
      text: white,
      levels: [{ background: black, opacity: 1 }],
      outerOpacity: 0.5,
      backdrop: white,
    });
    expect(toHex(colors.background)).toBe("#808080");
    expect(toHex(colors.foreground)).toBe("#ffffff");
  });

  it("composites nested translucent backgrounds from the label outward", () => {
    const colors = resolveHtmlLabelColors({
      text: black,
      levels: [
        { background: { ...white, a: 0.5 }, opacity: 1 },
        { background: black, opacity: 1 },
      ],
      outerOpacity: 1,
      backdrop: white,
    });
    // 50% white over opaque black is mid gray. Opaque black text stays black.
    expect(toHex(colors.background)).toBe("#808080");
    expect(toHex(colors.foreground)).toBe("#000000");
  });
});
