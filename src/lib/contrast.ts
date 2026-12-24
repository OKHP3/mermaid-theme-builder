/**
 * Color contrast math for the legibility check.
 *
 * Implements the WCAG 2.x relative luminance and contrast ratio formulas.
 * Pure functions only. No DOM access, so every export is unit-testable.
 *
 * Reference: https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
 */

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

/** WCAG 2.x thresholds for text contrast. */
export const CONTRAST_AA_NORMAL = 4.5;
export const CONTRAST_AA_LARGE = 3;
export const CONTRAST_AAA_NORMAL = 7;
export const CONTRAST_AAA_LARGE = 4.5;

export type ContrastLevel = "AAA" | "AA" | "fail";

/** Headroom added to a suggested replacement color. */
const SUGGESTION_MARGIN = 0.1;

const NAMED_COLORS: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  gray: "#808080",
  grey: "#808080",
  silver: "#c0c0c0",
  red: "#ff0000",
  green: "#008000",
  blue: "#0000ff",
  yellow: "#ffff00",
  orange: "#ffa500",
  purple: "#800080",
  navy: "#000080",
  teal: "#008080",
  lightgrey: "#d3d3d3",
  lightgray: "#d3d3d3",
  darkgrey: "#a9a9a9",
  darkgray: "#a9a9a9",
};

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

function clampUnit(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function parseAlpha(token: string | undefined): number {
  if (token === undefined) return 1;
  const t = token.trim();
  if (!t) return 1;
  const value = t.endsWith("%") ? Number.parseFloat(t) / 100 : Number.parseFloat(t);
  return Number.isFinite(value) ? clampUnit(value) : 1;
}

function parseChannel(token: string): number | null {
  const t = token.trim();
  const value = t.endsWith("%") ? (Number.parseFloat(t) / 100) * 255 : Number.parseFloat(t);
  return Number.isFinite(value) ? clampByte(value) : null;
}

/** Split the arguments of a CSS color function written with commas or spaces. */
function splitArgs(body: string): { channels: string[]; alpha?: string } {
  const [main, slashAlpha] = body.split("/");
  const parts = main
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (slashAlpha !== undefined) return { channels: parts.slice(0, 3), alpha: slashAlpha };
  return { channels: parts.slice(0, 3), alpha: parts[3] };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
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

/**
 * Parse a CSS color string into RGBA.
 *
 * Supports hex (3, 4, 6, 8 digits), rgb(), rgba(), hsl(), hsla(),
 * color(srgb ...), `transparent`, and a small set of named colors.
 * Returns null for `none`, empty strings, gradients, and anything else it
 * cannot read. Callers treat null as "not measured", never as a pass.
 */
export function parseColor(input: string | null | undefined): Rgba | null {
  if (!input) return null;
  const value = input.trim().toLowerCase();
  if (!value || value === "none" || value === "currentcolor") return null;
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };

  const named = NAMED_COLORS[value];
  const source = named ?? value;

  if (source.startsWith("#")) {
    const hex = source.slice(1);
    if (!/^[0-9a-f]+$/.test(hex)) return null;
    if (hex.length === 3 || hex.length === 4) {
      const [r, g, b, a] = hex.split("").map((c) => Number.parseInt(c + c, 16));
      return { r, g, b, a: a === undefined ? 1 : a / 255 };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = Number.parseInt(hex.slice(0, 2), 16);
      const g = Number.parseInt(hex.slice(2, 4), 16);
      const b = Number.parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }
    return null;
  }

  const fn = /^([a-z]+)\((.*)\)$/.exec(source);
  if (!fn) return null;
  const [, name, body] = fn;

  if (name === "rgb" || name === "rgba") {
    const { channels, alpha } = splitArgs(body);
    if (channels.length < 3) return null;
    const [r, g, b] = channels.map(parseChannel);
    if (r === null || g === null || b === null) return null;
    return { r, g, b, a: parseAlpha(alpha) };
  }

  if (name === "hsl" || name === "hsla") {
    const { channels, alpha } = splitArgs(body);
    if (channels.length < 3) return null;
    const h = Number.parseFloat(channels[0]);
    const s = Number.parseFloat(channels[1]) / 100;
    const l = Number.parseFloat(channels[2]) / 100;
    if (![h, s, l].every(Number.isFinite)) return null;
    return { ...hslToRgb(h, s, l), a: parseAlpha(alpha) };
  }

  if (name === "color") {
    const [main, slashAlpha] = body.split("/");
    const [space, ...rest] = main.trim().split(/\s+/);
    if (space !== "srgb" || rest.length < 3) return null;
    const [r, g, b] = rest.slice(0, 3).map((c) => Number.parseFloat(c) * 255);
    if (![r, g, b].every(Number.isFinite)) return null;
    return { r: clampByte(r), g: clampByte(g), b: clampByte(b), a: parseAlpha(slashAlpha) };
  }

  return null;
}

export function toHex(color: { r: number; g: number; b: number }): string {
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
export function relativeLuminance(color: { r: number; g: number; b: number }): number {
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
