/**
 * WCAG 2 contrast for theme colors.
 *
 * A palette names one text color, but diagram types put text on many fills.
 * These helpers pick an ink that can be read on the fill it sits on, and they
 * keep the palette's own color whenever that color already passes.
 */

import { CSS_COLOR_NAMES } from "../data/css-color-names";

/** WCAG 2 level AA for normal text. */
export const AA_TEXT = 4.5;
/** WCAG 2 level AA for large text: 24px, or 18.66px bold. */
export const AA_LARGE_TEXT = 3;

/** Pages that a theme has to survive on. Most hosts do not paint a theme's own background. */
export const LIGHT_PAGE = "#ffffff";
/** The default canvas of GitHub's dark mode. */
export const DARK_PAGE = "#0d1117";

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX = /^#(?:([0-9a-f]{3,4})|([0-9a-f]{6})(?:[0-9a-f]{2})?)$/i;
const NUMBER = String.raw`(\d+(?:\.\d+)?)`;
const ALPHA = String.raw`(?:[\s,/]+[\d.]+%?)?\s*\)$`;
const RGB = new RegExp(String.raw`^rgba?\(\s*${NUMBER}[\s,]+${NUMBER}[\s,]+${NUMBER}${ALPHA}`, "i");
const HSL = new RegExp(
  String.raw`^hsla?\(\s*${NUMBER}(?:deg)?[\s,]+${NUMBER}%[\s,]+${NUMBER}%${ALPHA}`,
  "i"
);

/**
 * Read a hex, rgb(), hsl() or named color. Alpha is ignored. Returns null for anything else, so
 * a color that can be read is also safe to write into a stylesheet.
 */
export function parseColor(value: string): Rgb | null {
  const text = CSS_COLOR_NAMES.get(value.trim().toLowerCase()) ?? value.trim();
  const hex = HEX.exec(text);
  if (hex) {
    const digits = hex[1] ? [...hex[1].slice(0, 3)].map((digit) => digit + digit).join("") : hex[2];
    const number = parseInt(digits, 16);
    return { r: number >> 16, g: (number >> 8) & 255, b: number & 255 };
  }
  const hsl = HSL.exec(text);
  if (hsl) {
    const [hue, saturation, lightness] = hsl.slice(1, 4).map(Number);
    return parseColor(
      fromHsl(hue % 360, Math.min(1, saturation / 100), Math.min(1, lightness / 100))
    );
  }
  const rgb = RGB.exec(text);
  if (!rgb) return null;
  const [r, g, b] = rgb.slice(1, 4).map((channel) => Math.min(255, Number(channel)));
  return { r, g, b };
}

export function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function luminance({ r, g, b }: Rgb): number {
  const [red, green, blue] = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Contrast ratio from 1 to 21, or null when a color cannot be read. */
export function contrastRatio(first: string, second: string): number | null {
  const a = parseColor(first);
  const b = parseColor(second);
  if (!a || !b) return null;
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** True when the pair passes, or when it cannot be judged. */
export function passesContrast(ink: string, fill: string, minimum = AA_TEXT): boolean {
  const ratio = contrastRatio(ink, fill);
  return ratio === null || ratio >= minimum;
}

export function isDarkColor(value: string): boolean {
  const color = parseColor(value);
  // Mid-gray by contrast: white text reads better below this point, black text above it.
  return color !== null && luminance(color) < 0.179;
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
  minimum = AA_TEXT
): string {
  const [preferred] = candidates;
  if (!parseColor(fill)) return preferred;
  const inks = [...candidates, "#ffffff", "#111827", "#000000"];
  const passing = inks.find((ink) => {
    const ratio = contrastRatio(ink, fill);
    return ratio !== null && ratio >= minimum;
  });
  return passing ?? preferred;
}

function toHsl({ r, g, b }: Rgb): [number, number, number] {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return [0, 0, lightness];
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (max === red) hue = ((green - blue) / delta + 6) % 6;
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return [hue * 60, saturation, lightness];
}

function fromHsl(hue: number, saturation: number, lightness: number): string {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12;
    const value = lightness - (chroma / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.min(1, Math.max(0, value)) * 255;
  };
  return toHex({ r: channel(0), g: channel(8), b: channel(4) });
}

/**
 * Move a color's lightness just far enough to be read on `fill`, keeping its
 * hue and saturation. A brand accent stays recognizable where a swap to black
 * or white would lose it.
 */
export function adjustForContrast(color: string, fill: string, minimum = AA_TEXT): string {
  const rgb = parseColor(color);
  if (!rgb || !parseColor(fill) || passesContrast(color, fill, minimum)) return color;
  const [hue, saturation, lightness] = toHsl(rgb);
  const target = isDarkColor(fill) ? 1 : 0;
  // The ratio rises steadily toward the target, so a bisection finds the nearest passing step.
  let failing = lightness;
  let passing = target;
  for (let step = 0; step < 16; step++) {
    const middle = (failing + passing) / 2;
    if (passesContrast(fromHsl(hue, saturation, middle), fill, minimum)) passing = middle;
    else failing = middle;
  }
  return fromHsl(hue, saturation, passing);
}

/**
 * The same hue at the lightness that reads equally well on a light and a dark page, for text that
 * lands on a page whose color the reader chooses. No color reaches 4.5:1 on both pages. The best
 * possible is 4.35:1, and this comes within rounding of it.
 */
export function inkForAnyPage(color: string): string {
  const rgb = parseColor(color);
  if (!rgb) return color;
  const [hue, saturation] = toHsl(rgb);
  let tooDark = 0;
  let tooLight = 1;
  for (let step = 0; step < 16; step++) {
    const middle = (tooDark + tooLight) / 2;
    const ink = fromHsl(hue, saturation, middle);
    if (contrastRatio(ink, LIGHT_PAGE)! > contrastRatio(ink, DARK_PAGE)!) tooDark = middle;
    else tooLight = middle;
  }
  return fromHsl(hue, saturation, tooLight);
}

/**
 * For a type that writes a large label in the color of its shape, moved by `shift` in lightness
 * (from -1 to 1). Close to the same hue, where the label reads on a light and a dark page and the
 * shape itself shows best on both.
 */
export function fillForShiftedInk(color: string, shift: number): string {
  const rgb = parseColor(color);
  if (!rgb) return color;
  const [hue, saturation] = toHsl(rgb);
  // A strong yellow or teal is so light that its darker twin would be black.
  const at = (lightness: number) =>
    fromHsl(hue, Math.min(saturation, 0.55), Math.min(1, Math.max(0, lightness)));
  const onBothPages = (hex: string) =>
    Math.min(contrastRatio(hex, LIGHT_PAGE)!, contrastRatio(hex, DARK_PAGE)!);
  // The shape is tinted, which takes a little contrast from the label.
  const readable = Array.from({ length: 101 }, (_, i) => i / 100)
    .filter((lightness) => onBothPages(at(lightness + shift)) >= AA_LARGE_TEXT * 1.15)
    .map(at);
  return readable.sort((a, b) => onBothPages(b) - onBothPages(a))[0] ?? color;
}
