import { describe, expect, it } from "vitest";
import { chartColors } from "@/lib/chart-colors";
import { contrastRatioOf, DARK_PAGE, LIGHT_PAGE, parseColor } from "@/lib/contrast";
import { BUILTIN_PALETTES, paletteColor, type Palette } from "@/lib/palettes";

/** OKLab distance, times 100. Under 15, two colors side by side are hard to tell apart. */
function distance(first: string, second: string): number {
  const lab = (hex: string) => {
    const { r, g, b } = parseColor(hex)!;
    const [red, green, blue] = [r, g, b].map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
    const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
    const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const other = lab(second);
  return 100 * Math.hypot(...lab(first).map((value, i) => value - other[i]));
}

const anchors = (palette: Palette) =>
  ["lineColor", "nodeBorder", "primaryColor"].map((key) => paletteColor(palette, key)!);
const pages = (palette: Palette) => [
  { page: "its own page", surfaces: [paletteColor(palette, "background")!] },
  { page: "a light and a dark page", surfaces: [LIGHT_PAGE, DARK_PAGE] },
];

describe.each(BUILTIN_PALETTES)("$id chart colors", (palette) => {
  it.each(pages(palette))("show on $page and differ from their neighbors", ({ surfaces }) => {
    const colors = chartColors(anchors(palette), surfaces, 8);
    expect(new Set(colors).size).toBe(8);
    for (const [i, color] of colors.entries()) {
      for (const surface of surfaces) {
        expect(contrastRatioOf(color, surface), color).toBeGreaterThanOrEqual(3);
      }
      const next = colors[(i + 1) % colors.length];
      expect(distance(color, next), `${color} ${next}`).toBeGreaterThanOrEqual(12);
    }
  });

  it("can carry text", () => {
    for (const color of chartColors(anchors(palette), [LIGHT_PAGE, DARK_PAGE], 8, {
      ink: "#fff",
    })) {
      expect(contrastRatioOf(color, "#fff"), color).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("chartColors", () => {
  it("starts with the theme's accent where that shows on the page", () => {
    expect(chartColors(["#c46a2c"], ["#111827"], 3)[0]).toBe("#c46a2c");
  });

  it("keeps the accent's hue where the accent itself would be lost", () => {
    const [first] = chartColors(["#ffe0cc"], ["#ffffff"], 1);
    const { r, g, b } = parseColor(first)!;
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });

  it.each([
    ["a mid-tone page", ["#808080"], {}],
    ["a mid-tone ink", ["#ffffff"], { ink: "#808080" }],
    ["a page and an ink that rule each other out", ["#ffffff"], { ink: "#111111" }],
  ])("still finds enough colors for %s", (_name, surfaces, options) => {
    const colors = chartColors(["#c46a2c"], surfaces, 12, options);
    expect(new Set(colors).size).toBe(12);
  });

  it("does not take a gray for a hue, and gives the same colors every time", () => {
    const colors = chartColors(["#808080", "nonsense"], ["#ffffff"], 4);
    expect(colors).toHaveLength(4);
    expect(colors).not.toContain("#808080");
    expect(chartColors(["#808080", "nonsense"], ["#ffffff"], 4)).toEqual(colors);
  });
});
