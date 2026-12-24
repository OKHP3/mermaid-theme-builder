/**
 * Legibility check: measured text contrast for rendered diagrams, and a
 * contrast grid for the colors a theme declares.
 *
 * Two independent parts:
 *
 * 1. `measureSvgLegibility` reads a rendered Mermaid SVG in the browser. For
 *    every visible label it finds the text color and the fill painted behind
 *    the label, then computes the WCAG contrast ratio. It reports what the
 *    renderer actually drew, so it needs no knowledge of Mermaid internals.
 * 2. `buildContrastGrid` compares every text color in a palette with every
 *    fill color in the same palette. It answers "is this text safe on that
 *    fill" without claiming which pairings a given diagram family uses.
 *
 * Limits, stated plainly: gradient, pattern, and image fills are not
 * measured. Labels on such fills are counted as not measured, never as
 * passing. Contrast is one part of accessibility, not all of it.
 */

import {
  CONTRAST_AA_LARGE,
  CONTRAST_AA_NORMAL,
  type ContrastLevel,
  type Rgba,
  compositeOver,
  contrastLevel,
  contrastRatio,
  isLargeText,
  nearestAccessibleColor,
  parseColor,
  toHex,
} from "./contrast";
import type { ThemeColor } from "./palettes";

/* ------------------------------------------------------------------ */
/* Measured legibility                                                 */
/* ------------------------------------------------------------------ */

/** Reference page colors used to describe labels drawn on the open canvas. */
export const LIGHT_PAGE = "#ffffff";
export const DARK_PAGE = "#0d1117";

export const MAX_MEASURED_LABELS = 600;
export const MAX_MEASURED_SHAPES = 5000;

export interface LabelRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MeasuredLabel {
  text: string;
  /** Text color as drawn, hex. */
  foreground: string;
  /** Effective color behind the label, hex. */
  background: string;
  ratio: number;
  large: boolean;
  level: ContrastLevel;
  /** True when no painted shape sits behind the label. */
  onCanvas: boolean;
  /** Position in viewport coordinates at measurement time. */
  rect: LabelRect;
}

export interface MeasuredPair {
  foreground: string;
  background: string;
  ratio: number;
  large: boolean;
  level: ContrastLevel;
  onCanvas: boolean;
  /** Number of labels drawn with this pairing. */
  count: number;
  /** One representative label. */
  sample: string;
  /** Canvas pairings only: the same text on a white page and on a dark page. */
  onLightPage?: number;
  onDarkPage?: number;
}

export interface LegibilityReport {
  labels: MeasuredLabel[];
  pairs: MeasuredPair[];
  total: number;
  passing: number;
  failing: number;
  /** Labels on gradient, pattern, or unreadable fills. */
  unmeasured: number;
  /** True when the diagram exceeded the measurement caps. */
  truncated: boolean;
  /** Canvas color the open-canvas labels were measured against, hex. */
  canvas: string;
}

export interface MeasureOptions {
  /**
   * Background the theme declares for the page. Labels with no shape behind
   * them are measured against it. When omitted, the color actually painted
   * behind the preview is used.
   */
  canvasColor?: string;
}

const SKIP_CONTAINERS =
  "defs, marker, clipPath, mask, pattern, symbol, linearGradient, radialGradient, filter, title, desc, style";
const SHAPE_SELECTOR = "rect, path, polygon, circle, ellipse";

interface ShapeInfo {
  element: SVGGeometryElement;
  /** Position in document order, which is paint order in SVG. */
  order: number;
  rect: DOMRect;
  /** Parsed fill with fill-opacity and group opacity applied. Null when unreadable. */
  fill: Rgba | null;
  /** Sketch-style hatching: a stroke-only path that stands in for a fill. */
  textured?: boolean;
}

/** Subpath count above which a stroke-only path is treated as hatching. */
const HATCH_SUBPATHS = 12;

function isHatching(element: Element, style: CSSStyleDeclaration): boolean {
  if (element.tagName.toLowerCase() !== "path") return false;
  if (!style.stroke || style.stroke === "none") return false;
  const data = element.getAttribute("d") ?? "";
  if (data.length < 200) return false;
  let subpaths = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === "M" && ++subpaths >= HATCH_SUBPATHS) return true;
  }
  return false;
}

function opacityChain(element: Element, root: Element, cache: Map<Element, number>): number {
  const known = cache.get(element);
  if (known !== undefined) return known;
  const own = Number.parseFloat(getComputedStyle(element).opacity);
  const self = Number.isFinite(own) ? own : 1;
  const parent = element.parentElement;
  const value = element === root || !parent ? self : self * opacityChain(parent, root, cache);
  cache.set(element, value);
  return value;
}

function isHidden(style: CSSStyleDeclaration): boolean {
  return style.display === "none" || style.visibility === "hidden";
}

/** Color painted behind the SVG by the page, composited from the root down. */
export function resolveBackdrop(element: Element): Rgba {
  const chain: Element[] = [];
  for (let node: Element | null = element; node; node = node.parentElement) chain.push(node);
  let color: Rgba = { r: 255, g: 255, b: 255, a: 1 };
  for (let i = chain.length - 1; i >= 0; i--) {
    const bg = parseColor(getComputedStyle(chain[i]).backgroundColor);
    if (bg && bg.a > 0) color = compositeOver(bg, color);
  }
  return color;
}

function collectShapes(
  svg: SVGSVGElement,
  opacityCache: Map<Element, number>,
  orderOf: Map<Element, number>
): ShapeInfo[] {
  const shapes: ShapeInfo[] = [];
  for (const element of svg.querySelectorAll<SVGGeometryElement>(SHAPE_SELECTOR)) {
    if (element.closest(SKIP_CONTAINERS)) continue;
    const style = getComputedStyle(element);
    if (isHidden(style)) continue;
    const rawFill = style.fill;
    if (!rawFill || rawFill === "none") {
      // Hand-drawn output replaces solid fills with hatch strokes. A label over
      // hatching cannot be measured, so the shape is recorded as unreadable.
      if (isHatching(element, style)) {
        const hatchRect = element.getBoundingClientRect();
        if (hatchRect.width > 0 && hatchRect.height > 0) {
          shapes.push({
            element,
            order: orderOf.get(element) ?? 0,
            rect: hatchRect,
            fill: null,
            textured: true,
          });
        }
      }
      continue;
    }
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    const parsed = parseColor(rawFill);
    let fill: Rgba | null = null;
    if (parsed) {
      const fillOpacity = Number.parseFloat(style.fillOpacity);
      const alpha =
        parsed.a *
        (Number.isFinite(fillOpacity) ? fillOpacity : 1) *
        opacityChain(element, svg, opacityCache);
      if (alpha <= 0.01) continue;
      fill = { ...parsed, a: Math.min(1, alpha) };
    }
    shapes.push({ element, order: orderOf.get(element) ?? 0, rect, fill });
    if (shapes.length >= MAX_MEASURED_SHAPES) break;
  }
  return shapes;
}

function hitsShape(svg: SVGSVGElement, shape: ShapeInfo, x: number, y: number): boolean {
  const { rect, element } = shape;
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return false;
  if (shape.textured) return true;
  try {
    const matrix = element.getScreenCTM();
    if (!matrix || typeof element.isPointInFill !== "function") return true;
    const point = svg.createSVGPoint();
    point.x = x;
    point.y = y;
    return element.isPointInFill(point.matrixTransform(matrix.inverse()));
  } catch {
    // Fall back to the bounding box when the precise test is unavailable.
    return true;
  }
}

interface TextCandidate {
  /** Element used for document-order comparison and geometry. */
  element: Element;
  /** Element whose computed style carries the text color. */
  styleSource: Element;
  html: boolean;
  text: string;
}

function ownText(element: Element): string {
  let out = "";
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? "";
  }
  return out.trim();
}

function collectTextCandidates(svg: SVGSVGElement): TextCandidate[] {
  const candidates: TextCandidate[] = [];

  for (const text of svg.querySelectorAll<SVGTextElement>("text")) {
    if (text.closest(SKIP_CONTAINERS) || text.closest("foreignObject")) continue;
    const content = (text.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!content) continue;
    // The first tspan that holds characters carries the color actually drawn.
    let styleSource: Element = text;
    for (const span of text.querySelectorAll("tspan")) {
      if (ownText(span)) {
        styleSource = span;
        break;
      }
    }
    candidates.push({ element: text, styleSource, html: false, text: content });
  }

  for (const foreign of svg.querySelectorAll("foreignObject")) {
    if (foreign.closest(SKIP_CONTAINERS)) continue;
    for (const node of foreign.querySelectorAll("*")) {
      const content = ownText(node).replace(/\s+/g, " ");
      if (!content) continue;
      candidates.push({ element: node, styleSource: node, html: true, text: content });
    }
  }

  return candidates;
}

/**
 * Opacity applied by ancestors that the label and a shape have in common.
 * SVG fades such a group as one layer after painting its contents, so the
 * label keeps its contrast against the shape inside the group.
 */
function sharedGroupOpacity(shape: Element, label: Element, root: Element): number {
  const shapeAncestors = new Set<Element>();
  for (let node = shape.parentElement; node; node = node.parentElement) {
    shapeAncestors.add(node);
    if (node === root) break;
  }
  let opacity = 1;
  for (let node = label.parentElement; node; node = node.parentElement) {
    if (shapeAncestors.has(node)) {
      const own = Number.parseFloat(getComputedStyle(node).opacity);
      if (Number.isFinite(own)) opacity *= own;
    }
    if (node === root) break;
  }
  return opacity;
}

export interface LabelLayers {
  /** Text color before any opacity. */
  text: Rgba;
  /** Combined opacity of the text, including every ancestor. */
  textAlpha: number;
  /** Color already painted where the label sits, before the topmost shape. */
  behind: Rgba;
  /** Topmost shape behind the label, with its combined opacity. Absent on the open canvas. */
  top?: Rgba;
  /** Opacity of ancestors the label shares with that shape, 0 to 1. */
  shared?: number;
}

/**
 * The two colors a viewer sees for one label: the text and what is behind it.
 *
 * A label and its shape often share a faded group. That group is painted at
 * full strength and then faded as one layer, so the text is not blended over
 * the already faded shape. Fading both independently would understate the
 * contrast and report readable labels as failing.
 */
export function resolveLabelColors(layers: LabelLayers): { foreground: Rgba; background: Rgba } {
  const { text, textAlpha, behind, top } = layers;
  const shared = Math.min(1, Math.max(0, layers.shared ?? 1));
  if (!top) {
    return {
      foreground: compositeOver({ ...text, a: Math.min(1, textAlpha) }, behind),
      background: behind,
    };
  }
  const background = compositeOver(top, behind);
  if (shared >= 0.99 || shared <= 0.01) {
    return {
      foreground: compositeOver({ ...text, a: Math.min(1, textAlpha) }, background),
      background,
    };
  }
  // Paint the group at full strength, then fade the result over what is behind.
  const shapeInGroup = compositeOver({ ...top, a: Math.min(1, top.a / shared) }, behind);
  const textInGroup = compositeOver({ ...text, a: Math.min(1, textAlpha / shared) }, shapeInGroup);
  return {
    foreground: compositeOver({ ...textInGroup, a: shared }, behind),
    background,
  };
}

/** Source-over for two colors that may both be translucent. */
function layerOver(top: Rgba, bottom: Rgba): Rgba {
  const alpha = top.a + bottom.a * (1 - top.a);
  if (alpha <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (t: number, u: number) => (t * top.a + u * bottom.a * (1 - top.a)) / alpha;
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: alpha };
}

export interface HtmlLabelLevel {
  /** CSS background color of this element. Absent or transparent when it paints none. */
  background?: Rgba | null;
  /** CSS opacity of this element, 0 to 1. */
  opacity: number;
}

export interface HtmlLabelLayers {
  /** Text color, with the alpha of the color value only. */
  text: Rgba;
  /** The label element first, then each ancestor up to the foreignObject. */
  levels: HtmlLabelLevel[];
  /** Combined opacity of the foreignObject and its SVG ancestors. */
  outerOpacity: number;
  /** Opaque color the SVG paints behind the label. */
  backdrop: Rgba;
}

/**
 * The text and background colors a viewer sees for an HTML label.
 *
 * Each element is a group: its background and its children are painted
 * together, then faded by its opacity. Walking outward from the label keeps
 * the text and the background inside the same groups, so an ancestor's opacity
 * fades both of them instead of only the text. Returns `painted: false` when
 * no element paints a background at the label.
 */
export function resolveHtmlLabelColors(layers: HtmlLabelLayers): {
  foreground: Rgba;
  background: Rgba;
  painted: boolean;
} {
  const clear: Rgba = { r: 0, g: 0, b: 0, a: 0 };
  // What the current group has painted at a text pixel and at a pixel beside it.
  let textPixel: Rgba = layers.text;
  let besidePixel: Rgba = clear;
  let painted = false;
  for (const level of layers.levels) {
    const own = level.background && level.background.a > 0.01 ? level.background : null;
    if (own) {
      painted = true;
      textPixel = layerOver(textPixel, own);
      besidePixel = layerOver(besidePixel, own);
    }
    const opacity = Math.min(1, Math.max(0, level.opacity));
    textPixel = { ...textPixel, a: textPixel.a * opacity };
    besidePixel = { ...besidePixel, a: besidePixel.a * opacity };
  }
  const outer = Math.min(1, Math.max(0, layers.outerOpacity));
  return {
    foreground: compositeOver({ ...textPixel, a: textPixel.a * outer }, layers.backdrop),
    background: compositeOver({ ...besidePixel, a: besidePixel.a * outer }, layers.backdrop),
    painted,
  };
}

/**
 * Background and opacity of an HTML label and each ancestor inside its
 * foreignObject, label first. Returns null when a background image or
 * gradient makes the result unmeasurable.
 */
function htmlLabelLevels(
  node: Element
): { levels: HtmlLabelLevel[]; container: Element | null } | null {
  const levels: HtmlLabelLevel[] = [];
  let el: Element | null = node;
  for (; el; el = el.parentElement) {
    if (el.tagName.toLowerCase() === "foreignobject") break;
    const style = getComputedStyle(el);
    if (style.backgroundImage && style.backgroundImage !== "none") return null;
    const opacity = Number.parseFloat(style.opacity);
    levels.push({
      background: parseColor(style.backgroundColor),
      opacity: Number.isFinite(opacity) ? opacity : 1,
    });
  }
  return { levels, container: el };
}

function pairKey(label: MeasuredLabel): string {
  return [label.foreground, label.background, label.large ? "L" : "N", label.onCanvas ? "C" : "S"]
    .join("|")
    .toLowerCase();
}

/** Group labels by the color pairing they share. Failing pairings sort first. */
export function summarizePairs(labels: MeasuredLabel[]): MeasuredPair[] {
  const byKey = new Map<string, MeasuredPair>();
  for (const label of labels) {
    const key = pairKey(label);
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const pair: MeasuredPair = {
      foreground: label.foreground,
      background: label.background,
      ratio: label.ratio,
      large: label.large,
      level: label.level,
      onCanvas: label.onCanvas,
      count: 1,
      sample: label.text,
    };
    if (label.onCanvas) {
      const fg = parseColor(label.foreground);
      const light = parseColor(LIGHT_PAGE);
      const dark = parseColor(DARK_PAGE);
      if (fg && light && dark) {
        pair.onLightPage = contrastRatio(fg, light);
        pair.onDarkPage = contrastRatio(fg, dark);
      }
    }
    byKey.set(key, pair);
  }
  return [...byKey.values()].sort((a, b) => {
    const failA = a.level === "fail" ? 0 : 1;
    const failB = b.level === "fail" ? 0 : 1;
    if (failA !== failB) return failA - failB;
    return a.ratio - b.ratio;
  });
}

/**
 * Measure the contrast of every visible label in a rendered diagram.
 * Browser only: relies on layout, computed styles, and SVG geometry.
 */
export function measureSvgLegibility(
  svg: SVGSVGElement,
  options: MeasureOptions = {}
): LegibilityReport {
  const declared = options.canvasColor ? parseColor(options.canvasColor) : null;
  const canvas: Rgba =
    declared && declared.a > 0
      ? compositeOver(declared, { r: 255, g: 255, b: 255, a: 1 })
      : resolveBackdrop(svg);

  const opacityCache = new Map<Element, number>();
  const orderOf = new Map<Element, number>();
  let position = 0;
  for (const element of svg.querySelectorAll("*")) orderOf.set(element, position++);
  const shapes = collectShapes(svg, opacityCache, orderOf);
  const candidates = collectTextCandidates(svg);
  const truncated = candidates.length > MAX_MEASURED_LABELS || shapes.length >= MAX_MEASURED_SHAPES;

  const labels: MeasuredLabel[] = [];
  let unmeasured = 0;

  for (const candidate of candidates.slice(0, MAX_MEASURED_LABELS)) {
    const style = getComputedStyle(candidate.styleSource);
    if (isHidden(style)) continue;
    const rect = candidate.element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    const rawColor = candidate.html ? style.color : style.fill;
    const parsedText = parseColor(rawColor);
    if (!parsedText) {
      unmeasured += 1;
      continue;
    }
    const fillOpacity = candidate.html ? 1 : Number.parseFloat(style.fillOpacity);
    const textAlpha =
      parsedText.a *
      (Number.isFinite(fillOpacity) ? fillOpacity : 1) *
      opacityChain(candidate.styleSource, svg, opacityCache);
    if (textAlpha <= 0.01) continue;

    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    let background: Rgba = canvas;
    let behind: Rgba = canvas;
    let top: ShapeInfo | undefined;
    let onCanvas = true;
    let unreadable = false;
    const labelOrder = orderOf.get(candidate.element) ?? Number.MAX_SAFE_INTEGER;
    for (const shape of shapes) {
      // Only shapes painted before the label can sit behind it.
      if (shape.order >= labelOrder) continue;
      if (!hitsShape(svg, shape, x, y)) continue;
      if (!shape.fill) {
        unreadable = true;
        continue;
      }
      unreadable = shape.fill.a >= 0.99 ? false : unreadable;
      behind = background;
      top = shape;
      background = compositeOver(shape.fill, background);
      onCanvas = false;
    }
    if (unreadable) {
      unmeasured += 1;
      continue;
    }

    let colors = resolveLabelColors({
      text: parsedText,
      textAlpha,
      behind,
      top: top?.fill ?? undefined,
      shared: top ? sharedGroupOpacity(top.element, candidate.styleSource, svg) : 1,
    });

    if (candidate.html) {
      // An HTML label can paint its own CSS background over the SVG shapes.
      const html = htmlLabelLevels(candidate.element);
      if (!html) {
        unmeasured += 1;
        continue;
      }
      const resolved = resolveHtmlLabelColors({
        text: parsedText,
        levels: html.levels,
        outerOpacity: html.container ? opacityChain(html.container, svg, opacityCache) : 1,
        backdrop: colors.background,
      });
      if (resolved.painted) {
        onCanvas = false;
        colors = { foreground: resolved.foreground, background: resolved.background };
      }
    }

    // Measure the 8-bit colors that are reported, so the ratio can be checked
    // against the two hex values with any contrast tool.
    const backgroundHex = toHex(colors.background);
    const foregroundHex = toHex(colors.foreground);
    const ratio = contrastRatio(
      parseColor(foregroundHex) as Rgba,
      parseColor(backgroundHex) as Rgba
    );
    const fontWeightRaw = style.fontWeight;
    const fontWeight =
      fontWeightRaw === "bold"
        ? 700
        : fontWeightRaw === "normal"
          ? 400
          : Number.parseFloat(fontWeightRaw) || 400;
    const large = isLargeText(Number.parseFloat(style.fontSize), fontWeight);

    labels.push({
      text: candidate.text.length > 60 ? `${candidate.text.slice(0, 57)}...` : candidate.text,
      foreground: foregroundHex,
      background: backgroundHex,
      ratio,
      large,
      level: contrastLevel(ratio, large),
      onCanvas,
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    });
  }

  const failing = labels.filter((label) => label.level === "fail").length;
  return {
    labels,
    pairs: summarizePairs(labels),
    total: labels.length,
    passing: labels.length - failing,
    failing,
    unmeasured,
    truncated,
    canvas: toHex(canvas),
  };
}

/** The page color a palette declares, when it is a readable opaque color. */
export function declaredCanvas(colors: ThemeColor[]): string | undefined {
  const value = colors.find((color) => color.key === "background")?.value;
  const parsed = value ? parseColor(value) : null;
  return parsed && parsed.a >= 0.99 ? value : undefined;
}

/** One-line summary for badges and screen readers. */
export function describeReport(report: LegibilityReport): string {
  if (report.total === 0) {
    return report.unmeasured > 0 ? "Contrast not measured" : "No labels to check";
  }
  if (report.failing === 0) {
    return `Contrast: all ${report.total} ${report.total === 1 ? "label passes" : "labels pass"} AA`;
  }
  return `Contrast: ${report.failing} of ${report.total} labels below AA`;
}

/* ------------------------------------------------------------------ */
/* Palette contrast grid                                               */
/* ------------------------------------------------------------------ */

/** Palette keys that color text. */
export const TEXT_ROLE_KEYS = [
  "primaryTextColor",
  "secondaryTextColor",
  "tertiaryTextColor",
  "textColor",
  "titleColor",
] as const;

/** Palette keys that paint a surface text can sit on. */
export const FILL_ROLE_KEYS = [
  "primaryColor",
  "secondaryColor",
  "tertiaryColor",
  "mainBkg",
  "clusterBkg",
  "edgeLabelBackground",
  "background",
] as const;

export interface GridCell {
  fillKey: string;
  fillLabel: string;
  fill: string;
  /** Null when either color cannot be read. */
  ratio: number | null;
  level: ContrastLevel | null;
}

export interface GridRow {
  textKey: string;
  textLabel: string;
  text: string;
  cells: GridCell[];
  /** Fill keys this text color is readable on at AA for normal text. */
  safeOn: string[];
  /** Fill keys below AA for normal text. */
  unsafeOn: string[];
}

export interface ContrastGrid {
  rows: GridRow[];
  fills: { key: string; label: string; value: string }[];
}

function isReadableColor(value: string): boolean {
  const parsed = parseColor(value);
  return !!parsed && parsed.a >= 0.99;
}

/** Compare every declared text color with every declared fill color. */
export function buildContrastGrid(colors: ThemeColor[]): ContrastGrid {
  const byKey = new Map(colors.map((color) => [color.key, color]));
  const fills = FILL_ROLE_KEYS.map((key) => byKey.get(key))
    .filter((color): color is ThemeColor => !!color && isReadableColor(color.value))
    .map((color) => ({ key: color.key, label: color.label, value: color.value }));

  const rows: GridRow[] = [];
  for (const key of TEXT_ROLE_KEYS) {
    const text = byKey.get(key);
    if (!text || !isReadableColor(text.value)) continue;
    const fg = parseColor(text.value) as Rgba;
    const cells: GridCell[] = fills.map((fill) => {
      const bg = parseColor(fill.value) as Rgba;
      const ratio = contrastRatio(fg, bg);
      return {
        fillKey: fill.key,
        fillLabel: fill.label,
        fill: fill.value,
        ratio,
        level: contrastLevel(ratio, false),
      };
    });
    rows.push({
      textKey: text.key,
      textLabel: text.label,
      text: text.value,
      cells,
      safeOn: cells.filter((cell) => cell.level !== "fail").map((cell) => cell.fillKey),
      unsafeOn: cells.filter((cell) => cell.level === "fail").map((cell) => cell.fillKey),
    });
  }
  return { rows, fills };
}

export interface TextFixSuggestion {
  textKey: string;
  from: string;
  /** Replacement text color, or null when no single lightness works. */
  to: string | null;
  /** Fills the suggestion was solved against. */
  fillKeys: string[];
}

/**
 * Suggest a replacement for one text color so it reaches AA on the chosen
 * fills. Hue and saturation are kept. Returns `to: null` when the fills are
 * too far apart for any single text color, which means a fill must change.
 */
export function suggestTextFix(
  grid: ContrastGrid,
  textKey: string,
  fillKeys: string[],
  target: number = CONTRAST_AA_NORMAL
): TextFixSuggestion | null {
  const row = grid.rows.find((candidate) => candidate.textKey === textKey);
  if (!row) return null;
  const fills = grid.fills.filter((fill) => fillKeys.includes(fill.key));
  if (fills.length === 0) return null;
  return {
    textKey,
    from: row.text,
    to: nearestAccessibleColor(
      row.text,
      fills.map((fill) => fill.value),
      target
    ),
    fillKeys: fills.map((fill) => fill.key),
  };
}

/**
 * Fills each declared text color is normally drawn on. These are the pairings
 * a palette author controls directly: node labels on the node background,
 * titles on the page and on groups, and body text on the page. Family-specific
 * pairings are derived by the theme engine, which keeps them legible itself.
 */
export const DECLARED_PAIRINGS: Record<string, readonly string[]> = {
  primaryTextColor: ["mainBkg"],
  secondaryTextColor: ["secondaryColor"],
  tertiaryTextColor: ["tertiaryColor"],
  textColor: ["background"],
  titleColor: ["background", "clusterBkg", "mainBkg"],
};

export interface DeclaredPairingIssue {
  textKey: string;
  textLabel: string;
  text: string;
  /** Declared fills this text falls below AA on. */
  failingFills: { key: string; label: string; value: string; ratio: number }[];
  /** Replacement that reaches AA on every declared fill, or null when none exists. */
  suggestion: string | null;
}

/** Declared pairings below AA, each with a suggested replacement text color. */
export function auditDeclaredPairings(grid: ContrastGrid): DeclaredPairingIssue[] {
  const issues: DeclaredPairingIssue[] = [];
  for (const row of grid.rows) {
    const declared = DECLARED_PAIRINGS[row.textKey];
    if (!declared) continue;
    const cells = row.cells.filter((cell) => declared.includes(cell.fillKey));
    const failing = cells.filter((cell) => cell.level === "fail" && cell.ratio !== null);
    if (failing.length === 0) continue;
    const fix = suggestTextFix(
      grid,
      row.textKey,
      cells.map((cell) => cell.fillKey)
    );
    issues.push({
      textKey: row.textKey,
      textLabel: row.textLabel,
      text: row.text,
      failingFills: failing.map((cell) => ({
        key: cell.fillKey,
        label: cell.fillLabel,
        value: cell.fill,
        ratio: cell.ratio as number,
      })),
      suggestion: fix?.to ?? null,
    });
  }
  return issues;
}

export { CONTRAST_AA_LARGE, CONTRAST_AA_NORMAL };
