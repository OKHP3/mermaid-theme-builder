import { describe, it, expect } from "vitest";
import {
  CONTRAST_AA_NORMAL,
  DARK_PAGE,
  LIGHT_PAGE,
  adjustForContrast,
  compositeOver,
  contrastLevel,
  contrastRatio,
  contrastRatioOf,
  formatRatio,
  hslToRgb,
  inkForAnyPage,
  isDarkColor,
  isLargeText,
  nearestAccessibleColor,
  parseColor,
  passesContrast,
  readableInk,
  relativeLuminance,
  rgbToHsl,
  toHex,
} from "@/lib/contrast";

describe("parseColor", () => {
  it("reads 3, 4, 6, and 8 digit hex", () => {
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("#0f08")).toEqual({ r: 0, g: 255, b: 0, a: 0x88 / 255 });
    expect(parseColor("#1A4F8A")).toEqual({ r: 26, g: 79, b: 138, a: 1 });
    expect(parseColor("#00000080")?.a).toBeCloseTo(0.502, 2);
  });

  it("reads rgb and rgba in comma and space syntax", () => {
    expect(parseColor("rgb(26, 79, 138)")).toEqual({ r: 26, g: 79, b: 138, a: 1 });
    expect(parseColor("rgba(26, 79, 138, 0.5)")).toEqual({ r: 26, g: 79, b: 138, a: 0.5 });
    expect(parseColor("rgb(26 79 138 / 50%)")).toEqual({ r: 26, g: 79, b: 138, a: 0.5 });
  });

  it("reads hsl, color(srgb), named colors, and transparent", () => {
    expect(parseColor("hsl(0, 100%, 50%)")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor("color(srgb 1 0 0 / 0.25)")).toEqual({ r: 255, g: 0, b: 0, a: 0.25 });
    expect(parseColor("hsla(480deg 100% 25% / 0.5)")).toEqual({ r: 0, g: 128, b: 0, a: 0.5 });
    expect(parseColor("white")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("RebeccaPurple")).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(parseColor("transparent")?.a).toBe(0);
  });

  it("returns null for values it cannot measure", () => {
    for (const value of ["", "none", "url(#gradient)", "#12", "#zzzzzz", "currentColor", null]) {
      expect(parseColor(value)).toBeNull();
    }
  });
});

describe("a value that goes into a stylesheet", () => {
  it.each(["steel blue", "rgb(1, 2, 3); }", "rgb(1, 2, 3 } a { color: red)", "color(p3 1 0 0)"])(
    "is not read as a color when it is %j",
    (value) => expect(parseColor(value)).toBeNull()
  );
});

describe("WCAG math", () => {
  const black = { r: 0, g: 0, b: 0, a: 1 };
  const white = { r: 255, g: 255, b: 255, a: 1 };

  it("gives 0 and 1 luminance for black and white", () => {
    expect(relativeLuminance(black)).toBe(0);
    expect(relativeLuminance(white)).toBeCloseTo(1, 5);
  });

  it("gives 21:1 for black on white, in either order", () => {
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, black)).toBeCloseTo(21, 5);
  });

  it("matches the published 4.54:1 for #767676 on white", () => {
    expect(contrastRatioOf("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("composites translucent text over the background before measuring", () => {
    const half = { r: 0, g: 0, b: 0, a: 0.5 };
    expect(compositeOver(half, white)).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
    expect(contrastRatio(half, white)).toBeLessThan(contrastRatio(black, white));
  });

  it("refuses a translucent or unreadable background", () => {
    expect(contrastRatioOf("#000000", "rgba(255,255,255,0.5)")).toBeNull();
    expect(contrastRatioOf("#000000", "url(#x)")).toBeNull();
  });

  it("classifies ratios at the AA and AAA thresholds", () => {
    expect(contrastLevel(4.49)).toBe("fail");
    expect(contrastLevel(4.5)).toBe("AA");
    expect(contrastLevel(4.496)).toBe("AA"); // reads as 4.50
    expect(contrastLevel(7)).toBe("AAA");
    expect(contrastLevel(3.2, true)).toBe("AA");
    expect(contrastLevel(2.9, true)).toBe("fail");
    expect(contrastLevel(4.6, true)).toBe("AAA");
  });

  it("treats 24px, or 18.66px bold, as large text", () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(18.66, 700)).toBe(true);
    expect(isLargeText(18.66, 400)).toBe(false);
    expect(isLargeText(16, 700)).toBe(false);
    expect(isLargeText(Number.NaN, 700)).toBe(false);
  });

  it("formats ratios with two decimals", () => {
    expect(formatRatio(4.5)).toBe("4.50:1");
    expect(formatRatio(21)).toBe("21.00:1");
  });
});

describe("color conversion", () => {
  it("round-trips through HSL", () => {
    for (const hex of ["#1a4f8a", "#d94f63", "#c46a2c", "#808080", "#000000", "#ffffff"]) {
      const { r, g, b } = parseColor(hex)!;
      const { h, s, l } = rgbToHsl(r, g, b);
      expect(toHex(hslToRgb(h, s, l))).toBe(hex);
    }
  });
});

describe("nearestAccessibleColor", () => {
  it("returns the color unchanged when it already passes", () => {
    expect(nearestAccessibleColor("#111111", ["#ffffff"])).toBe("#111111");
  });

  it("moves lightness only as far as needed and keeps the hue", () => {
    const fixed = nearestAccessibleColor("#d94f63", ["#fff7f1"]);
    expect(fixed).not.toBeNull();
    expect(contrastRatioOf(fixed!, "#fff7f1")).toBeGreaterThanOrEqual(4.5);
    const before = parseColor("#d94f63")!;
    const after = parseColor(fixed!)!;
    const hueBefore = rgbToHsl(before.r, before.g, before.b).h;
    const hueAfter = rgbToHsl(after.r, after.g, after.b).h;
    expect(Math.abs(hueBefore - hueAfter)).toBeLessThan(2);
    // A smaller shift would not pass: the result sits just past the threshold.
    expect(contrastRatioOf(fixed!, "#fff7f1")).toBeLessThan(5);
  });

  it("returns null when no single lightness suits every background", () => {
    expect(nearestAccessibleColor("#d94f63", ["#000000", "#ffffff", "#777777"])).toBeNull();
  });

  it("returns null for unreadable input", () => {
    expect(nearestAccessibleColor("nope", ["#ffffff"])).toBeNull();
    expect(nearestAccessibleColor("#000000", [])).toBeNull();
    expect(nearestAccessibleColor("#000000", ["url(#x)"])).toBeNull();
  });
});

describe("passesContrast", () => {
  it("does not judge a color it cannot read", () => {
    expect(passesContrast("var(--ink)", "#ffffff")).toBe(true);
    expect(passesContrast("#777777", "#ffffff")).toBe(false);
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
    const ratio = contrastRatioOf(adjusted, fill)!;
    expect(ratio).toBeGreaterThanOrEqual(CONTRAST_AA_NORMAL);
    expect(ratio).toBeLessThan(CONTRAST_AA_NORMAL + 0.15);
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
      const [onLight, onDark] = [LIGHT_PAGE, DARK_PAGE].map((page) => contrastRatioOf(ink, page)!);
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
