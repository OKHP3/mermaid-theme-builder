import {
  AA_LARGE_TEXT,
  AA_TEXT,
  DARK_PAGE,
  LIGHT_PAGE,
  adjustForContrast,
  contrastRatio,
  isDarkColor,
  passesContrast,
} from "@/lib/contrast";
import type { Palette } from "@/lib/palettes";

export interface ThemeCheck {
  id: string;
  label: string;
  inkKey: string;
  ink: string;
  /** Absent when the fill is a page and not a theme color. */
  fillKey?: string;
  fill: string;
  ratio: number;
  minimum: number;
  passes: boolean;
  /** Page checks are information. A theme cannot always suit light and dark pages. */
  page?: "light" | "dark";
  /** Set on a failing check when one new ink value keeps every pair using that ink readable. */
  suggestion?: string;
  /** Set on a failing check when no single ink value can do that. */
  note?: string;
}

/** Ink key, fill key, label, minimum ratio. */
type Pair = [string, string, string, number];

export function auditTheme(palette: Palette): ThemeCheck[] {
  const colors = new Map(palette.colors.map((color) => [color.key, color.value]));
  // Mermaid inks edge labels with textColor, which follows primaryTextColor when unset.
  const edgeInk = colors.has("textColor") ? "textColor" : "primaryTextColor";
  const pairs: Pair[] = [
    ["primaryTextColor", "mainBkg", "Node text on node background", AA_TEXT],
    ["primaryTextColor", "primaryColor", "Participant and task text on primary color", AA_TEXT],
    ["secondaryTextColor", "secondaryColor", "Secondary text on secondary color", AA_TEXT],
    ["tertiaryTextColor", "tertiaryColor", "Tertiary text on tertiary color", AA_TEXT],
    ["titleColor", "background", "Title on background", AA_TEXT],
    ["titleColor", "clusterBkg", "Title on cluster background", AA_TEXT],
    [edgeInk, "edgeLabelBackground", "Edge label text on edge label background", AA_TEXT],
    ["lineColor", "background", "Lines and arrows on background", AA_LARGE_TEXT],
  ];

  const checks: ThemeCheck[] = [];
  const add = (
    check: Pick<ThemeCheck, "id" | "label" | "inkKey" | "fillKey" | "minimum" | "page">,
    fill: string | undefined
  ) => {
    const ink = colors.get(check.inkKey);
    if (ink === undefined || fill === undefined) return;
    const ratio = contrastRatio(ink, fill);
    if (ratio === null) return;
    checks.push({ ...check, ink, fill, ratio, passes: ratio >= check.minimum });
  };

  for (const [inkKey, fillKey, label, minimum] of pairs) {
    add({ id: `${inkKey}-on-${fillKey}`, label, inkKey, fillKey, minimum }, colors.get(fillKey));
  }

  for (const check of checks.filter((item) => !item.passes)) {
    const shared = checks.filter((item) => item.inkKey === check.inkKey);
    const suggestion = shared
      .filter((item) => !item.passes)
      .map((item) => adjustForContrast(check.ink, item.fill, item.minimum))
      .find((ink) => shared.every((item) => passesContrast(ink, item.fill, item.minimum)));
    if (suggestion) {
      check.suggestion = suggestion;
    } else if (check.inkKey === "primaryTextColor") {
      const shade = isDarkColor(check.fill) ? "lighter" : "darker";
      check.note = `One text color cannot be read on both fills. Exports use a ${shade} text color there.`;
    } else {
      check.note = "One color cannot be read on both fills. Change one of the fills.";
    }
  }

  const pageInks: [string, string, number][] = [
    ["titleColor", "Title", AA_TEXT],
    ["lineColor", "Lines", AA_LARGE_TEXT],
  ];
  for (const [inkKey, label, minimum] of pageInks) {
    add({ id: `${inkKey}-on-light-page`, label, inkKey, minimum, page: "light" }, LIGHT_PAGE);
    add({ id: `${inkKey}-on-dark-page`, label, inkKey, minimum, page: "dark" }, DARK_PAGE);
  }

  return checks;
}
