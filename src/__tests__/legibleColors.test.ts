import { describe, it, expect } from "vitest";
import { contrastRatioOf, parseColor, rgbToHsl } from "@/lib/contrast";
import {
  isLegibleOn,
  legibleFill,
  legibleSeries,
  legibleSlot,
  legibleText,
  legibleTextPair,
  lightnessVariants,
  mixColors,
} from "@/lib/legible-colors";

function hue(hex: string): number {
  const { r, g, b } = parseColor(hex)!;
  return rgbToHsl(r, g, b).h;
}

describe("legibleText", () => {
  it("keeps a color that already reaches AA on every fill", () => {
    expect(legibleText("#3d3937", ["#dbeafe", "#f0f9ff"])).toBe("#3d3937");
  });

  it("fixes the Ocean Depth actor label: dark text on a dark primary", () => {
    const fixed = legibleText("#3d3937", ["#1a4f8a"]);
    expect(fixed).not.toBe("#3d3937");
    expect(contrastRatioOf(fixed, "#1a4f8a")).toBeGreaterThanOrEqual(4.5);
  });

  it("falls back to the best neutral when the fills are too far apart", () => {
    const text = legibleText("#d94f63", ["#000000", "#ffffff", "#777777"]);
    expect(["#141414", "#000000", "#ffffff"]).toContain(text);
  });

  it("passes unreadable input through unchanged", () => {
    expect(legibleText("var(--x)", ["#ffffff"])).toBe("var(--x)");
    expect(legibleText("#000000", ["url(#g)"])).toBe("#000000");
  });
});

describe("legibleFill", () => {
  it("keeps a fill the text already reads on", () => {
    expect(legibleFill("#1a4f8a", "#ffffff")).toBe("#1a4f8a");
  });

  it("shifts lightness and keeps the hue when the text does not read", () => {
    const moved = legibleFill("#1a4f8a", "#141414");
    expect(moved).not.toBe("#1a4f8a");
    expect(isLegibleOn("#141414", [moved])).toBe(true);
    expect(Math.abs(hue(moved) - hue("#1a4f8a"))).toBeLessThan(3);
  });

  it("accounts for the opacity the renderer applies", () => {
    const moved = legibleFill("#e0f2fe", "#ffffff", { opacity: 0.7, backdrop: "#f0f9ff" });
    expect(isLegibleOn("#ffffff", [mixColors(moved, "#f0f9ff", 0.7)])).toBe(true);
  });
});

describe("legibleSeries", () => {
  it("returns one text color that reads on every returned fill", () => {
    const fills = ["#1a4f8a", "#0ea5e9", "#e0f2fe", "#2563eb", "#1d4ed8"];
    const series = legibleSeries("#3d3937", fills);
    expect(series.fills).toHaveLength(fills.length);
    expect(isLegibleOn(series.text, series.fills)).toBe(true);
  });

  it("changes nothing when the preferred text already suits every fill", () => {
    const fills = ["#fdfbf7", "#f6f2ee", "#e1ecef"];
    expect(legibleSeries("#2e2b29", fills)).toEqual({ text: "#2e2b29", fills });
  });
});

describe("legibleSlot", () => {
  it("keeps a fill whose label reads on it and on its tint", () => {
    const slot = legibleSlot("#fdfbf7", "#2e2b29");
    expect(slot).toEqual({ fill: "#fdfbf7", text: "#2e2b29" });
  });

  it("moves a mid-tone fill so one label reads on every shade", () => {
    // White reads on #2563eb but not on its lighter tint. Black is the reverse.
    const slot = legibleSlot("#2563eb", "#3d3937");
    expect(isLegibleOn(slot.text, lightnessVariants(slot.fill))).toBe(true);
    expect(Math.abs(hue(slot.fill) - hue("#2563eb"))).toBeLessThan(3);
  });
});

describe("legibleTextPair", () => {
  it("returns a dark and a light option for mixed fills", () => {
    const pair = legibleTextPair("#3d3937", ["#1a4f8a", "#e0f2fe"]);
    expect(isLegibleOn(pair.text, ["#e0f2fe"])).toBe(true);
    expect(isLegibleOn(pair.alt, ["#1a4f8a"])).toBe(true);
  });
});

describe("helpers", () => {
  it("mixes colors by weight", () => {
    expect(mixColors("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixColors("#000000", "#ffffff", 1)).toBe("#000000");
  });

  it("isLegibleOn is false for unreadable input rather than a pass", () => {
    expect(isLegibleOn("#000000", ["url(#g)"])).toBe(false);
    expect(isLegibleOn("nope", ["#ffffff"])).toBe(false);
  });
});
