/**
 * Color contrast for theme colors and for diagrams that were drawn.
 *
 * Implements the WCAG 2.x relative luminance and contrast ratio formulas, and helpers that pick or
 * move a color until it can be read. Pure functions only. No DOM access, so every export is
 * unit-testable.
 *
 * Reference: https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
 */

import { CSS_COLOR_NAMES } from "../data/css-color-names";

export interface Rgba {
  /** Red, 0 to 255. */
  r: number;
  /** Green, 0 to 255. */
  g: number;
  /** Blue, 0 to 255. */
  b: number;
  /** Alpha, 0 to 1. */
  a: number;
}

export type Rgb = Omit<Rgba, "a">;

/** WCAG 2.x thresholds for text contrast. */
export const CONTRAST_AA_NORMAL = 4.5;
export const CONTRAST_AA_LARGE = 3;
export const CONTRAST_AAA_NORMAL = 7;
export const CONTRAST_AAA_LARGE = 4.5;

/** Pages that a theme has to survive on. Most hosts do not paint a theme's own background. */
export const LIGHT_PAGE = "#ffffff";
/** The default canvas of GitHub's dark mode. */
export const DARK_PAGE = "#0d1117";

export type ContrastLevel = "AAA" | "AA" | "fail";

/** Headroom added to a suggested replacement color. */
const SUGGESTION_MARGIN = 0.1;

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

function clampUnit(n: number): number {
  return Math.min(1, Math.max(0, n));
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
  const hue = (((h % 360) + 360) % 360) / 360;
  const sat = clampUnit(s);
  const light = clampUnit(l);
  if (sat === 0) {
    const v = clampByte(light * 255);
    return { r: v, g: v, b: v };
  }
  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
  const p = 2 * light - q;
  const channel = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return {
    r: clampByte(channel(hue + 1 / 3) * 255),
    g: clampByte(channel(hue) * 255),
    b: clampByte(channel(hue - 1 / 3) * 255),
  };
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/;
const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?`;
/** A color function with three channels and an alpha, written with commas or spaces. */
const FUNCTION = new RegExp(
  String.raw`^(rgba?|hsla?|color)\(\s*(srgb\s+)?` +
    String.raw`(${NUMBER}%?)(?:deg)?[\s,]+(${NUMBER}%?)[\s,]+(${NUMBER}%?)` +
    String.raw`(?:[\s,/]+(${NUMBER}%?))?\s*\)$`
);

/**
 * Parse a CSS color string into RGBA.
 *
 * Supports hex (3, 4, 6, 8 digits), rgb(), rgba(), hsl(), hsla(), color(srgb ...), `transparent`
 * and named colors. Returns null for `none`, empty strings, gradients, and anything else it cannot
 * read. Callers treat null as "not measured", never as a pass. The whole value has to be a color,
 * so one that can be read is also safe to write into a stylesheet.
 */
export function parseColor(input: string | null | undefined): Rgba | null {
  const value = input?.trim().toLowerCase() ?? "";
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const text = CSS_COLOR_NAMES.get(value) ?? value;

  if (HEX.test(text)) {
    const size = text.length > 5 ? 2 : 1;
    const [r, g, b, a = 255] = (text.slice(1).match(size === 2 ? /../g : /./g) ?? []).map((part) =>
      Number.parseInt(size === 2 ? part : part + part, 16)
    );
    return { r, g, b, a: a / 255 };
  }

  const [, name, space, first, second, third, alpha = "1"] = FUNCTION.exec(text) ?? [];
  if (!name || (name === "color") !== Boolean(space)) return null;
  const unit = (token: string) =>
    token.endsWith("%") ? Number.parseFloat(token) / 100 : Number.parseFloat(token);
  const a = clampUnit(unit(alpha));
  if (name.startsWith("hsl")) {
    const percent = (token: string) => Number.parseFloat(token) / 100;
    return { ...hslToRgb(Number.parseFloat(first), percent(second), percent(third)), a };
  }
  const channel = (token: string) =>
    clampByte(token.endsWith("%") || space ? unit(token) * 255 : unit(token));
  return { r: channel(first), g: channel(second), b: channel(third), a };
}

export function toHex(color: Rgb): string {
  const part = (n: number) => clampByte(n).toString(16).padStart(2, "0");
  return `#${part(color.r)}${part(color.g)}${part(color.b)}`;
}

/** Composite a possibly translucent color over an opaque backdrop. */
export function compositeOver(top: Rgba, backdrop: Rgba): Rgba {
  const a = clampUnit(top.a);
  return {
    r: top.r * a + backdrop.r * (1 - a),
    g: top.g * a + backdrop.g * (1 - a),
    b: top.b * a + backdrop.b * (1 - a),
    a: 1,
  };
}

function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of an opaque sRGB color, 0 (black) to 1 (white). */
export function relativeLuminance(color: Rgb): number {
  return 0.2126 * linearize(color.r) + 0.7152 * linearize(color.g) + 0.0722 * linearize(color.b);
}

/**
 * WCAG contrast ratio between text and its background, 1 to 21.
 * A translucent text color is composited over the background first.
 * The background must already be opaque.
 */
export function contrastRatio(foreground: Rgba, background: Rgba): number {
  const fg = foreground.a < 1 ? compositeOver(foreground, background) : foreground;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Contrast ratio for two CSS color strings, or null when either is unreadable. */
export function contrastRatioOf(foreground: string, background: string): number | null {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg || bg.a < 1) return null;
  return contrastRatio(fg, bg);
}

/** True when the pair passes, or when it cannot be judged. */
export function passesContrast(ink: string, fill: string, minimum = CONTRAST_AA_NORMAL): boolean {
  const ratio = contrastRatioOf(ink, fill);
  return ratio === null || ratio >= minimum;
}

/**
 * Large text per WCAG: at least 24 CSS px, or at least 18.66 CSS px when bold.
 */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  if (!Number.isFinite(fontSizePx)) return false;
  if (fontSizePx >= 24) return true;
  return fontSizePx >= 18.66 && fontWeight >= 700;
}

export function contrastLevel(ratio: number, large = false): ContrastLevel {
  const aaa = large ? CONTRAST_AAA_LARGE : CONTRAST_AAA_NORMAL;
  const aa = large ? CONTRAST_AA_LARGE : CONTRAST_AA_NORMAL;
  // Compare on the two-decimal value people read, so a displayed 4.50 passes.
  const shown = Math.round(ratio * 100) / 100;
  if (shown >= aaa) return "AAA";
  if (shown >= aa) return "AA";
  return "fail";
}

export function formatRatio(ratio: number): string {
  return `${(Math.round(ratio * 100) / 100).toFixed(2)}:1`;
}

/**
 * Find the closest color to `foreground` that reaches `target` contrast on
 * every background. Hue and saturation are kept; only lightness moves.
 *
 * Returns the original color when it already passes, the nearest passing
 * lightness otherwise, and null when no lightness of that hue satisfies all
 * backgrounds at once. A null result means a fill has to change instead.
 */
export function nearestAccessibleColor(
  foreground: string,
  backgrounds: string[],
  target: number = CONTRAST_AA_NORMAL
): string | null {
  const fg = parseColor(foreground);
  const bgs = backgrounds.map(parseColor);
  if (!fg || bgs.length === 0 || bgs.some((bg) => !bg || bg.a < 1)) return null;
  const opaqueBgs = bgs as Rgba[];

  const reaches = (candidate: Rgba, goal: number) =>
    opaqueBgs.every((bg) => Math.round(contrastRatio(candidate, bg) * 100) / 100 >= goal);

  const opaqueFg: Rgba = { ...fg, a: 1 };
  if (reaches(opaqueFg, target)) return toHex(opaqueFg);

  const { h, s, l } = rgbToHsl(fg.r, fg.g, fg.b);
  // A color that has to move goes slightly past the threshold when it can, so
  // the suggestion does not sit on a rounding edge.
  for (const goal of [target + SUGGESTION_MARGIN, target]) {
    let best: { color: Rgba; distance: number } | null = null;
    for (let step = 0; step <= 200; step++) {
      const lightness = step / 200;
      const candidate: Rgba = { ...hslToRgb(h, s, lightness), a: 1 };
      if (!reaches(candidate, goal)) continue;
      const distance = Math.abs(lightness - l);
      if (!best || distance < best.distance) best = { color: candidate, distance };
    }
    if (best) return toHex(best.color);
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Choosing colors for the theme engine                                */
/* ------------------------------------------------------------------ */

export function isDarkColor(value: string): boolean {
  const color = parseColor(value);
  // Mid-gray by contrast: white text reads better below this point, black text above it.
  return color !== null && relativeLuminance(color) < 0.179;
}

/**
 * Pick the first candidate that can be read on `fill`.
 *
 * List the palette's preferred ink first. White and near-black follow, and one
 * of white or black always reaches 4.5:1. An unreadable fill, such as a CSS
 * keyword, leaves the preferred ink alone.
 */
export function readableInk(
  fill: string,
  candidates: readonly string[],
  minimum = CONTRAST_AA_NORMAL
): string {
  const [preferred] = candidates;
  const inks = [...candidates, "#ffffff", "#111827", "#000000"];
  return inks.find((ink) => (contrastRatioOf(ink, fill) ?? 0) >= minimum) ?? preferred;
}

/**
 * Move a color's lightness just far enough to be read on `fill`, keeping its
 * hue and saturation. A brand accent stays recognizable where a swap to black
 * or white would lose it. The engine calls this for every derived color, so it
 * takes 16 steps where `nearestAccessibleColor` tries 200. `toward` is the
 * lightness it moves to, 0 or 1.
 */
export function adjustForContrast(
  color: string,
  fill: string,
  minimum = CONTRAST_AA_NORMAL,
  toward = isDarkColor(fill) ? 1 : 0
): string {
  const rgb = parseColor(color);
  if (!rgb || passesContrast(color, fill, minimum)) return color;
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const at = (lightness: number) => toHex(hslToRgb(h, s, lightness));
  // The ratio rises steadily toward black or white, so a bisection finds the nearest passing step.
  let failing = l;
  let passing = toward;
  for (let step = 0; step < 16; step++) {
    const middle = (failing + passing) / 2;
    if (passesContrast(at(middle), fill, minimum)) passing = middle;
    else failing = middle;
  }
  return at(passing);
}

/** The same hue at the lightness that reads equally well on a light and a dark fill. */
export function inkBetween(color: string, light: string, dark: string): string {
  const rgb = parseColor(color);
  if (!rgb || contrastRatioOf(light, dark) === null) return color;
  const { h, s } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const at = (lightness: number) => toHex(hslToRgb(h, s, lightness));
  let tooDark = 0;
  let tooLight = 1;
  for (let step = 0; step < 16; step++) {
    const middle = (tooDark + tooLight) / 2;
    const ink = at(middle);
    if (contrastRatioOf(ink, light)! > contrastRatioOf(ink, dark)!) tooDark = middle;
    else tooLight = middle;
  }
  return at(tooLight);
}

/**
 * The ink for text that lands on a page whose color the reader chooses. No color reaches 4.5:1 on
 * both pages. The best possible is 4.35:1, and this comes within rounding of it.
 */
export function inkForAnyPage(color: string): string {
  return inkBetween(color, LIGHT_PAGE, DARK_PAGE);
}

/**
 * For a type that writes a large label in the color of its shape, moved by `shift` in lightness
 * (from -1 to 1). Close to the same hue, where the label reads on a light and a dark page and the
 * shape itself shows best on both.
 */
export function fillForShiftedInk(color: string, shift: number): string {
  const rgb = parseColor(color);
  if (!rgb) return color;
  const { h, s } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  // A strong yellow or teal is so light that its darker twin would be black.
  const at = (lightness: number) => toHex(hslToRgb(h, Math.min(s, 0.55), lightness));
  const onBothPages = (hex: string) =>
    Math.min(contrastRatioOf(hex, LIGHT_PAGE)!, contrastRatioOf(hex, DARK_PAGE)!);
  // The shape is tinted, which takes a little contrast from the label.
  const readable = Array.from({ length: 101 }, (_, i) => i / 100)
    .filter((lightness) => onBothPages(at(lightness + shift)) >= CONTRAST_AA_LARGE * 1.15)
    .map(at);
  return readable.sort((a, b) => onBothPages(b) - onBothPages(a))[0] ?? color;
}
