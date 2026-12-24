/**
 * Colors for things that only their color tells apart: chart series, pie slices, branches, people.
 *
 * A brand palette often holds one accent and a few near-neutrals, so repeating it draws two series
 * in one color, or a bar in the color of the page. These colors start from the theme's own hues and
 * add others at a matching strength. Every one shows on the page, and the distances between them
 * are measured for full color vision and for red-green color blindness.
 */

import {
  CONTRAST_AA_NORMAL,
  contrastRatioOf,
  isDarkColor,
  parseColor,
  toHex,
  type Rgb,
} from "./contrast";

type Lab = [lightness: number, a: number, b: number];

/** WCAG 2 level AA for graphics. */
const VISIBLE = 3;
/** OKLab distances, times 100, at which two marks are easy to tell apart. */
const DISTINCT = 15;
const DISTINCT_COLOR_BLIND = 8;
const STRENGTH = 0.14;
const HUE_STEP = 12;
const LIGHTNESS = [0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85];
/** Lighter than this, a strong color glows on a dark page. */
const LIGHTEST_ON_DARK = 0.7;

const toLinear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (value: number) =>
  255 * (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055);

function linearToLab([r, g, b]: number[]): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The sRGB color at an OKLCH position, with less chroma where the screen cannot show it. */
function fromLch(lightness: number, chroma: number, hue: number): Rgb {
  for (let c = chroma; ; c -= 0.005) {
    const a = c * Math.cos((hue * Math.PI) / 180);
    const b = c * Math.sin((hue * Math.PI) / 180);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const linear = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (c <= 0 || linear.every((value) => value > -0.0001 && value < 1.0001)) {
      const [r, g, blue] = linear.map((v) => fromLinear(Math.min(1, Math.max(0, v))));
      return { r, g, b: blue };
    }
  }
}

/** Red-blind and green-blind vision, after Machado, Oliveira and Fernandes (2009). */
const COLOR_BLINDNESS = [
  [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
];

/** How a color looks: to full color vision first, then with each kind of color blindness. */
function views({ r, g, b }: Rgb): Lab[] {
  const linear = [r, g, b].map(toLinear);
  const seen = COLOR_BLINDNESS.map((matrix) =>
    matrix.map((row) => Math.max(0, row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2]))
  );
  return [linear, ...seen].map(linearToLab);
}

/** Below 1, two colors are hard to tell apart in at least one view. */
function separation(first: Lab[], second: Lab[]): number {
  return Math.min(
    ...first.map((lab, view) => {
      const distance = 100 * Math.hypot(...lab.map((value, i) => value - second[view][i]));
      return distance / (view === 0 ? DISTINCT : DISTINCT_COLOR_BLIND);
    })
  );
}

interface Candidate {
  hex: string;
  views: Lab[];
}

interface ChartColorOptions {
  /** Text to be read on the colors. */
  ink?: string;
  /** Contrast with the page. Less than 3 is for marks that something else outlines or names. */
  visible?: number;
}

/**
 * Pick `count` colors, starting from the hues in `anchors`. All of them show on every one of
 * `surfaces`, as far as those allow it.
 */
export function chartColors(
  anchors: readonly string[],
  surfaces: readonly string[],
  count: number,
  { ink, visible = VISIBLE }: ChartColorOptions = {}
): string[] {
  const steps = surfaces.some(isDarkColor)
    ? LIGHTNESS.filter((step) => step <= LIGHTEST_ON_DARK)
    : LIGHTNESS;
  const candidate = (hex: string): Candidate => ({ hex, views: views(parseColor(hex)!) });
  const atHue = (hue: number, chroma: number) =>
    steps.map((lightness) => candidate(toHex(fromLch(lightness, chroma, hue))));
  const hues = Array.from({ length: 360 / HUE_STEP }, (_, i) => atHue(i * HUE_STEP, STRENGTH))
    .flat()
    .filter(({ views: [[, a, b]] }) => Math.hypot(a, b) >= 0.1);

  /** How much of the asked contrast to insist on, from 1 down to 0: with the text, then the page. */
  const clears = (hex: string, [text, page]: readonly [number, number]) =>
    surfaces.every(
      (surface) => (contrastRatioOf(hex, surface) ?? 21) >= 1 + (visible - 1) * page
    ) &&
    (!ink || (contrastRatioOf(hex, ink) ?? 21) >= 1 + (CONTRAST_AA_NORMAL - 1) * text);
  // On a mid-tone page hardly any color clears both, so the page gives way before the text does.
  const shares = [
    [1, 1],
    [1, 0.75],
    [1, 0.5],
    [1, 0.25],
    [0.75, 0.25],
    [0.5, 0.25],
    [0.25, 0.25],
  ] as const;
  const share =
    shares.find((step) => hues.filter(({ hex }) => clears(hex, step)).length >= count) ??
    ([0, 0] as const);
  const fits = ({ hex }: { hex: string }) => clears(hex, share);
  const wheel = hues.filter(fits);

  const own = anchors.flatMap((color) => {
    const rgb = parseColor(color);
    if (!rgb) return [];
    const [[, a, b]] = views(rgb);
    // A near-neutral has no hue to speak of.
    if (Math.hypot(a, b) < 0.028) return [];
    const hex = toHex(rgb);
    if (fits({ hex }) && Math.hypot(a, b) >= 0.06) return [[candidate(hex)]];
    const hue = (Math.atan2(b, a) * 180) / Math.PI;
    return [atHue(hue, Math.max(STRENGTH, Math.hypot(a, b))).filter(fits)];
  });

  const chosen: Candidate[] = [];
  const distance = (color: Candidate, neighborWeight: number) =>
    Math.min(
      9,
      ...chosen.map(
        (other, i) =>
          separation(color.views, other.views) * (i === chosen.length - 1 ? neighborWeight : 1)
      )
    );
  const pickFrom = (colors: Candidate[], neighborWeight: number) =>
    colors
      .map((color) => ({ color, space: distance(color, neighborWeight) }))
      .reduce((best, next) => (next.space > best.space ? next : best));

  for (const options of own) {
    if (options.length === 0 || chosen.length === count) continue;
    const { color, space } = pickFrom(options, 1);
    if (space >= 1) chosen.push(color);
  }
  while (chosen.length < count) {
    // Neighbors touch in a pie or a group of bars, so they have to differ the most.
    chosen.push(pickFrom(wheel, 0.4).color);
  }
  return chosen.map(({ hex }) => hex);
}
