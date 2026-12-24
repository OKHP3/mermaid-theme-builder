/**
 * Legible color derivation for family-specific theme variables.
 *
 * A palette declares a handful of colors. The theme engine derives many more
 * family-specific variables from them (actor labels, pie slices, branch
 * labels, and so on). These helpers keep each derived text and fill pairing at
 * WCAG AA contrast.
 *
 * Boundary: these helpers are applied to derived variables only. Colors the
 * author declares in a palette are never rewritten by the engine. A declared
 * pairing that is too low in contrast is reported by the legibility check and
 * left for the author to decide.
 */

import {
  CONTRAST_AA_NORMAL,
  type Rgba,
  compositeOver,
  contrastRatio,
  hslToRgb,
  parseColor,
  rgbToHsl,
  toHex,
} from "./contrast";

/**
 * Extra contrast required of a color the guard moves. A color that already
 * passes is kept as is. A color that has to move goes slightly past the
 * threshold, so rounding in a renderer cannot pull it back under.
 */
const MOVE_MARGIN = 0.1;

const NEAR_BLACK = "#141414";
const BLACK = "#000000";
const WHITE = "#ffffff";

function opaque(value: string): Rgba | null {
  const parsed = parseColor(value);
  return parsed && parsed.a >= 0.99 ? { ...parsed, a: 1 } : null;
}

/** Composite a translucent fill the way a renderer does, rounded to 8-bit channels. */
function drawn(fill: Rgba, opacity: number, backdrop: Rgba): Rgba {
  if (opacity >= 0.99) return fill;
  const mixed = compositeOver({ ...fill, a: opacity }, backdrop);
  return { r: Math.round(mixed.r), g: Math.round(mixed.g), b: Math.round(mixed.b), a: 1 };
}

function shown(ratio: number): number {
  return Math.round(ratio * 100) / 100;
}

function minRatio(text: Rgba, fills: Rgba[]): number {
  return Math.min(...fills.map((fill) => contrastRatio(text, fill)));
}

/** Lightness search that keeps hue and saturation. Returns the closest passing color. */
function nearestLightness(color: Rgba, passes: (candidate: Rgba) => boolean): Rgba | null {
  const { h, s, l } = rgbToHsl(color.r, color.g, color.b);
  let best: { color: Rgba; distance: number } | null = null;
  for (let step = 0; step <= 200; step++) {
    const lightness = step / 200;
    const candidate: Rgba = { ...hslToRgb(h, s, lightness), a: 1 };
    if (!passes(candidate)) continue;
    const distance = Math.abs(lightness - l);
    if (!best || distance < best.distance) best = { color: candidate, distance };
  }
  return best?.color ?? null;
}

/**
 * Text color for a derived variable.
 *
 * Returns `preferred` unchanged when it reaches AA on every fill. Otherwise
 * returns the nearest lightness of the same hue that does. When the fills are
 * too far apart for any single color, returns whichever of near-black and
 * white has the best worst-case contrast. Unreadable inputs pass through.
 */
export function legibleText(
  preferred: string,
  fills: string[],
  target: number = CONTRAST_AA_NORMAL
): string {
  const text = opaque(preferred);
  const backgrounds = fills.map(opaque).filter((fill): fill is Rgba => fill !== null);
  if (!text || backgrounds.length === 0) return preferred;
  if (shown(minRatio(text, backgrounds)) >= target) return preferred;

  const shifted =
    nearestLightness(text, (candidate) =>
      backgrounds.every((fill) => shown(contrastRatio(candidate, fill)) >= target + MOVE_MARGIN)
    ) ??
    nearestLightness(text, (candidate) =>
      backgrounds.every((fill) => shown(contrastRatio(candidate, fill)) >= target)
    );
  if (shifted) return toHex(shifted);

  let best = { value: WHITE, ratio: -1 };
  for (const candidate of [NEAR_BLACK, BLACK, WHITE]) {
    const ratio = minRatio(opaque(candidate) as Rgba, backgrounds);
    if (shown(ratio) >= target) return candidate;
    if (ratio > best.ratio) best = { value: candidate, ratio };
  }
  return best.value;
}

export interface LegibleFillOptions {
  /** Opacity the renderer applies to the fill, 0 to 1. Defaults to 1. */
  opacity?: number;
  /** Color behind a translucent fill. Defaults to white. */
  backdrop?: string;
  target?: number;
}

/**
 * Fill color for a derived variable that must carry a fixed text color.
 *
 * Returns `fill` unchanged when `text` already reaches AA on it. Otherwise
 * shifts the fill's lightness the smallest amount that does, keeping hue and
 * saturation. Used where a diagram family offers one label color for many
 * fills, so the fills have to move instead of the text.
 */
export function legibleFill(fill: string, text: string, options: LegibleFillOptions = {}): string {
  const { opacity = 1, backdrop = WHITE, target = CONTRAST_AA_NORMAL } = options;
  const base = opaque(fill);
  const ink = opaque(text);
  const behind = opaque(backdrop) ?? (opaque(WHITE) as Rgba);
  if (!base || !ink) return fill;

  const passes = (candidate: Rgba) =>
    shown(contrastRatio(ink, drawn(candidate, opacity, behind))) >= target;

  if (passes(base)) return fill;
  const withMargin = (candidate: Rgba) =>
    shown(contrastRatio(ink, drawn(candidate, opacity, behind))) >= target + MOVE_MARGIN;
  const shifted = nearestLightness(base, withMargin) ?? nearestLightness(base, passes);
  return shifted ? toHex(shifted) : fill;
}

/**
 * One text color for many fills, plus the fills adjusted to carry it.
 *
 * Picks the text candidate (preferred, near-black, or white) that already
 * suits the most fills, then shifts only the remaining fills.
 */
export function legibleSeries(
  preferred: string,
  fills: string[],
  options: LegibleFillOptions = {}
): { text: string; fills: string[] } {
  const { opacity = 1, backdrop = WHITE, target = CONTRAST_AA_NORMAL } = options;
  const behind = opaque(backdrop) ?? (opaque(WHITE) as Rgba);
  const reads = (ink: Rgba, fill: string) => {
    const parsed = opaque(fill);
    return !parsed || shown(contrastRatio(ink, drawn(parsed, opacity, behind))) >= target;
  };

  // The preferred color first, then the same hue moved to suit every fill,
  // then neutral fallbacks. The winner is the color every fill can carry after
  // shifting, with the fewest fills moved. Ties keep the earlier candidate.
  const candidates = [preferred, legibleText(preferred, fills, target), NEAR_BLACK, BLACK, WHITE];
  let best: { text: string; fills: string[]; carried: number; kept: number } | null = null;
  for (const candidate of candidates) {
    const ink = opaque(candidate);
    if (!ink) continue;
    const moved = fills.map((fill) => legibleFill(fill, candidate, { opacity, backdrop, target }));
    const carried = moved.filter((fill) => reads(ink, fill)).length;
    const kept = fills.filter((fill) => reads(ink, fill)).length;
    if (!best || carried > best.carried || (carried === best.carried && kept > best.kept)) {
      best = { text: candidate, fills: moved, carried, kept };
    }
  }
  return best ? { text: best.text, fills: best.fills } : { text: preferred, fills };
}

/**
 * Two text colors of opposite polarity for renderers that choose between a
 * primary and an alternate label color per element.
 *
 * `text` is tuned for the fills where the preferred color's polarity works.
 * `alt` is tuned for the rest.
 */
export function legibleTextPair(
  preferred: string,
  fills: string[],
  target: number = CONTRAST_AA_NORMAL
): { text: string; alt: string } {
  const ink = opaque(preferred);
  const backgrounds = fills.map(opaque).filter((fill): fill is Rgba => fill !== null);
  if (!ink || backgrounds.length === 0) return { text: preferred, alt: preferred };

  const dark = opaque(NEAR_BLACK) as Rgba;
  const light = opaque(WHITE) as Rgba;
  const preferredIsDark = contrastRatio(ink, light) >= contrastRatio(ink, dark);

  const suitsDark: string[] = [];
  const suitsLight: string[] = [];
  for (const fill of backgrounds) {
    const bucket = contrastRatio(dark, fill) >= contrastRatio(light, fill) ? suitsDark : suitsLight;
    bucket.push(toHex(fill));
  }

  const own = preferredIsDark ? suitsDark : suitsLight;
  const other = preferredIsDark ? suitsLight : suitsDark;
  const fallback = preferredIsDark ? WHITE : NEAR_BLACK;
  return {
    text: own.length > 0 ? legibleText(preferred, own, target) : preferred,
    alt: other.length > 0 ? legibleText(fallback, other, target) : fallback,
  };
}

/** The fill plus a slightly lighter version, for renderers that tint a slot. */
export function lightnessVariants(fill: string, delta = 0.08): string[] {
  const base = opaque(fill);
  if (!base) return [fill];
  const { h, s, l } = rgbToHsl(base.r, base.g, base.b);
  return [fill, toHex(hslToRgb(h, s, Math.min(1, l + delta)))];
}

/** Mix two opaque colors. `weight` is the share of `a`, 0 to 1. */
export function mixColors(a: string, b: string, weight: number): string {
  const first = opaque(a);
  const second = opaque(b);
  if (!first || !second) return a;
  return toHex(compositeOver({ ...first, a: weight }, second));
}

/**
 * A fill and its label for one slot of a color scale.
 *
 * `variantsOf` lists every shade the renderer may draw for the slot. The fill
 * is kept when one label color reads on all of them. Otherwise the fill moves
 * by the smallest lightness shift that lets white or black read on every shade.
 */
export function legibleSlot(
  fill: string,
  preferredText: string,
  variantsOf: (fill: string) => string[] = lightnessVariants
): { fill: string; text: string } {
  const direct = legibleText(preferredText, variantsOf(fill));
  if (isLegibleOn(direct, variantsOf(fill))) return { fill, text: direct };

  const base = opaque(fill);
  if (!base) return { fill, text: direct };
  const original = rgbToHsl(base.r, base.g, base.b).l;
  let best: { fill: string; text: string; shift: number } | null = null;
  for (const ink of [preferredText, WHITE, BLACK]) {
    const inkColor = opaque(ink);
    if (!inkColor) continue;
    const moved =
      nearestLightness(base, (candidate) =>
        isLegibleOn(ink, variantsOf(toHex(candidate)), CONTRAST_AA_NORMAL + MOVE_MARGIN)
      ) ?? nearestLightness(base, (candidate) => isLegibleOn(ink, variantsOf(toHex(candidate))));
    if (!moved) continue;
    const shift = Math.abs(rgbToHsl(moved.r, moved.g, moved.b).l - original);
    if (!best || shift < best.shift) best = { fill: toHex(moved), text: ink, shift };
  }
  return best ? { fill: best.fill, text: best.text } : { fill, text: direct };
}

/** True when `text` reaches the target contrast on every fill. */
export function isLegibleOn(
  text: string,
  fills: string[],
  target: number = CONTRAST_AA_NORMAL
): boolean {
  const ink = opaque(text);
  const backgrounds = fills.map(opaque);
  if (!ink || backgrounds.some((fill) => fill === null)) return false;
  return shown(minRatio(ink, backgrounds as Rgba[])) >= target;
}
