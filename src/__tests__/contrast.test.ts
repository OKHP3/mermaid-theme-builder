import { describe, expect, it } from "vitest";
import {
  AA_TEXT,
  DARK_PAGE,
  LIGHT_PAGE,
  adjustForContrast,
  contrastRatio,
  inkForAnyPage,
  isDarkColor,
  parseColor,
  passesContrast,
  readableInk,
} from "@/lib/contrast";

describe("parseColor", () => {
  it.each([
    ["#fff", { r: 255, g: 255, b: 255 }],
    ["#1a4f8a", { r: 26, g: 79, b: 138 }],
    ["#1a4f8a80", { r: 26, g: 79, b: 138 }],
    ["rgb(26, 79, 138)", { r: 26, g: 79, b: 138 }],
    ["hsl(120, 100%, 25%)", { r: 0, g: 128, b: 0 }],
    ["hsla(480deg 100% 25% / 0.5)", { r: 0, g: 128, b: 0 }],
    ["RebeccaPurple", { r: 102, g: 51, b: 153 }],
    ["rgba(26 79 138 / 50%)", { r: 26, g: 79, b: 138 }],
  ])("reads %s", (value, expected) => {
    expect(parseColor(value)).toEqual(expected);
  });

  it.each(["", "transparent", "currentColor", "steel blue", "#12", "url(#a)", "rgb(1, 2, 3); }"])(
    "refuses %j",
    (value) => {
      expect(parseColor(value)).toBeNull();
    }
  );
});

describe("contrastRatio", () => {
  // Reference values from the WCAG 2 formula.
  it.each([
    ["#000000", "#ffffff", 21],
    ["#ffffff", "#ffffff", 1],
    ["#777777", "#ffffff", 4.48],
    ["#767676", "#ffffff", 4.54],
  ])("%s on %s is %d", (ink, fill, expected) => {
    expect(contrastRatio(ink, fill)).toBeCloseTo(expected, 2);
  });

  it("does not depend on the order of the colors", () => {
    expect(contrastRatio("#1a4f8a", "#e0f2fe")).toBe(contrastRatio("#e0f2fe", "#1a4f8a"));
  });

  it("does not judge a color it cannot read", () => {
    expect(contrastRatio("transparent", "#ffffff")).toBeNull();
    expect(passesContrast("transparent", "#ffffff")).toBe(true);
  });
});

describe("readableInk", () => {
  it("keeps the preferred ink when it passes", () => {
    expect(readableInk("#dbeafe", ["#3d3937", "#1e3a5f"])).toBe("#3d3937");
  });

  it("falls back to another palette color before black or white", () => {
    expect(readableInk("#1a4f8a", ["#3d3937", "#f0f9ff"])).toBe("#f0f9ff");
  });

  it("finds a passing ink on every gray", () => {
    for (let level = 0; level < 256; level++) {
      const fill = `#${level.toString(16).padStart(2, "0").repeat(3)}`;
      expect(passesContrast(readableInk(fill, ["#808080"]), fill), fill).toBe(true);
    }
  });

  it("leaves the preferred ink alone on a fill it cannot read", () => {
    expect(readableInk("transparent", ["#808080"])).toBe("#808080");
  });
});

describe("adjustForContrast", () => {
  it("returns a passing color unchanged", () => {
    expect(adjustForContrast("#1e3a5f", LIGHT_PAGE)).toBe("#1e3a5f");
  });

  it.each([
    ["#d94f63", "#fff7f1"],
    ["#c46a2c", LIGHT_PAGE],
    ["#1a4f8a", DARK_PAGE],
    ["#6d28d9", DARK_PAGE],
  ])("moves %s just past 4.5:1 on %s and keeps its hue", (color, fill) => {
    const adjusted = adjustForContrast(color, fill);
    const ratio = contrastRatio(adjusted, fill)!;
    expect(ratio).toBeGreaterThanOrEqual(AA_TEXT);
    expect(ratio).toBeLessThan(AA_TEXT + 0.15);
    const dominant = (value: string) => {
      const { r, g, b } = parseColor(value)!;
      return [r, g, b].indexOf(Math.max(r, g, b));
    };
    expect(dominant(adjusted)).toBe(dominant(color));
  });
});

describe("inkForAnyPage", () => {
  it.each(["#e5e7eb", "#c46a2c", "#1e3a5f", "#000000", "#ffffff", "#3d3937"])(
    "moves %s to a lightness that reads on a light and a dark page",
    (color) => {
      const ink = inkForAnyPage(color);
      const [onLight, onDark] = [LIGHT_PAGE, DARK_PAGE].map((page) => contrastRatio(ink, page)!);
      expect(onLight).toBeGreaterThan(4.25);
      expect(onDark).toBeGreaterThan(4.25);
    }
  );

  it("leaves a value it cannot read alone", () => {
    expect(inkForAnyPage("inherit")).toBe("inherit");
  });
});

describe("isDarkColor", () => {
  it("separates the two page colors", () => {
    expect(isDarkColor(DARK_PAGE)).toBe(true);
    expect(isDarkColor(LIGHT_PAGE)).toBe(false);
  });
});
