import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import cssVariableNames from "@/data/mermaid-css-variables.json" with { type: "json" };
import { familyThemeOverlay, type ThemeVariableValue } from "./family-theming";
import type { Palette } from "./palettes";

/**
 * Every theme variable that Mermaid reads from a `--mermaid-*` CSS variable, measured from the
 * installed package by page-theme-css.test.ts. Palette lists have no CSS variable.
 */
const MERMAID_CSS_VARIABLES: ReadonlySet<string> = new Set(cssVariableNames);

const HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
// Quotes must pair up. An open quote would swallow the rest of the stylesheet.
const FONT_NAME = String.raw`(?:"[\p{L}\p{N} _.\-]+"|'[\p{L}\p{N} _.\-]+'|[\p{L}\p{N} _\-]+)`;
const FONT_LIST_RE = new RegExp(`^${FONT_NAME}(?:\\s*,\\s*${FONT_NAME})*$`, "u");

function safeValue(name: string, value: string): string | undefined {
  const text = value.trim();
  const pattern = name.endsWith("ontFamily") ? FONT_LIST_RE : HEX_RE;
  return pattern.test(text) ? text : undefined;
}

// Mermaid's default theme gives these series slots pale fills of its own. Labels on them follow
// the theme's text color, so a dark theme would put light text on a pale box.
const SERIES_FILL_RE =
  /^(?:(?:mindmapSection|timelineSlot|treemapSection|treemapLeaf|packetBlock)Fill|(?:gitBranchLabel|jsonHeader)Bkg|kanbanColumn)\d+$/;

// Participants, class boxes, entities and clusters take their default-theme fill from a fixed
// list that has no CSS variable. A page rule outranks the color Mermaid writes on the shape.
export const DEFAULT_THEME_FILLS = [
  "#fdf4ff",
  "#f0fdfa",
  "#fff7ed",
  "#ecfeff",
  "#f0fdf4",
  "#f5f3ff",
  "#fef2f2",
  "#fefce8",
  "#eef2ff",
  "#f7fee7",
  "#f0f9ff",
  "#fff1f2",
];

const DEFAULT_FILL_RULE = `svg.mermaid :is(rect, path, polygon, circle, ellipse):is(
  ${DEFAULT_THEME_FILLS.map((fill) => `[fill="${fill}"]`).join(",\n  ")}
) {
  fill: var(--mermaid-mainBkg);
}`;

/** Nested sections such as `xyChart.titleColor` use the flat CSS name `xyChartTitleColor`. */
function flatEntries(vars: Record<string, ThemeVariableValue>): [string, string][] {
  return Object.entries(vars).flatMap(([name, value]): [string, string][] =>
    typeof value === "string"
      ? [[name, value]]
      : Object.entries(value).map(([key, child]) => [
          name + key.charAt(0).toUpperCase() + key.slice(1),
          child,
        ])
  );
}

/**
 * The `--mermaid-*` properties that give a palette to every Mermaid 13 diagram under an
 * element.
 */
export function pageThemeVariables(palette: Palette): Record<string, string> {
  // The palette's own tokens win over family defaults, as in the per-diagram export.
  const tokens = new Map(palette.colors.map((color) => [color.key, color.value]));
  const merged = new Map(tokens);
  const disputed = new Set<string>();
  for (const { id } of DIAGRAM_CAPABILITIES) {
    for (const [name, value] of flatEntries(familyThemeOverlay(palette, id, true))) {
      if (tokens.has(name)) continue;
      if (merged.has(name) && merged.get(name) !== value) disputed.add(name);
      merged.set(name, value);
    }
  }
  // One page-wide block cannot hold two values for a name, so Mermaid keeps its own.
  for (const name of disputed) merged.delete(name);
  const nodeFill = merged.get("mainBkg");
  if (nodeFill !== undefined) {
    for (const name of MERMAID_CSS_VARIABLES) {
      if (SERIES_FILL_RE.test(name) && !merged.has(name)) merged.set(name, nodeFill);
    }
  }

  const vars: Record<string, string> = {};
  for (const [name, value] of merged) {
    const safe = MERMAID_CSS_VARIABLES.has(name) ? safeValue(name, value) : undefined;
    if (safe) vars[`--mermaid-${name}`] = safe;
  }
  return vars;
}

/** Theme names come from users and shared links, and this one goes into a CSS comment. */
function commentText(text: string): string {
  return text
    .replace(/[^\p{L}\p{N} .,'()_&+-]+/gu, " ")
    .trim()
    .slice(0, 80);
}

function rule(selector: string, names: string[], vars: Record<string, string>): string {
  // `initial` clears a value that only the other theme sets, so it cannot leak across modes.
  const lines = names.map((name) => `  ${name}: ${vars[name] ?? "initial"};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

/** What turns the dark theme on: the reader's device, or the site's own light and dark switch. */
export type DarkModeSwitch = "system" | "site";

// Tailwind, VitePress and most toggles; Docusaurus and daisyUI; Bootstrap; Material for MkDocs.
const SITE_DARK_SELECTORS = [
  ".dark",
  '[data-theme="dark"]',
  '[data-bs-theme="dark"]',
  '[data-md-color-scheme="slate"]',
];

/** One stylesheet that themes every Mermaid 13 diagram on a page. */
export function buildPageThemeCss(
  light: Palette,
  { dark, darkMode = "system" }: { dark?: Palette; darkMode?: DarkModeSwitch } = {}
): string {
  const lightVars = pageThemeVariables(light);
  const darkVars = dark ? pageThemeVariables(dark) : undefined;
  const names = Object.keys({ ...lightVars, ...darkVars });

  const header = [
    `Mermaid page theme: ${commentText(light.name)}`,
    ...(dark
      ? [
          `Dark mode: ${commentText(dark.name)}`,
          darkMode === "system"
            ? "Dark mode follows the reader's system setting."
            : "Dark mode follows the site's own switch.",
        ]
      : []),
    "Themes every Mermaid 13 diagram on the page without editing the diagrams.",
    "Add it to your site's stylesheet. Needs Mermaid 13 with inline SVG output.",
    "Git branch lines and chart series keep Mermaid's own colors.",
  ];

  const blocks = [rule(":root", names, lightVars)];
  if (darkVars && darkMode === "system") {
    const media = rule(":root", names, darkVars).replace(/^/gm, "  ");
    blocks.push(`@media (prefers-color-scheme: dark) {\n${media}\n}`);
  } else if (darkVars) {
    // Same specificity as `:root`, so this block has to come second.
    blocks.push(rule(SITE_DARK_SELECTORS.join(",\n"), names, darkVars));
  }

  const themes = darkVars ? [lightVars, darkVars] : [lightVars];
  if (themes.every((vars) => vars["--mermaid-mainBkg"])) blocks.push(DEFAULT_FILL_RULE);

  return `/*\n${header.map((line) => ` * ${line}`).join("\n")}\n */\n${blocks.join("\n\n")}\n`;
}
