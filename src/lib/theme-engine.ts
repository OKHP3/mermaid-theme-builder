import type { Palette } from "./palettes";
import {
  declareForOlderMermaid,
  normalizeDiagramDeclaration,
  type DiagramFamily,
} from "./detector";
import { embeddedDiagrams } from "./embedded-diagrams";
import {
  familyThemeOverlay,
  foldedLabelColor,
  isLegendOnSlices,
  neoColors,
  olderC4Colors,
  pageTextColors,
  sankeyColors,
  sankeyNodeNames,
  type MermaidConfigTarget,
  type ThemeVariableValue,
} from "./family-theming";
import { readableInk } from "./contrast";
import { withoutEarlierExport } from "./earlier-export";
import { sanitizeFontFamily, type TypographySettings } from "./typography";
import { getHost } from "../data/renderer-parity";
import { DIAGRAM_CAPABILITIES, MERMAID_VERSION_VERIFIED } from "../data/mermaid-capabilities";
import {
  BUILDER_BADGE_STYLE,
  isSettingMap,
  mergeSettings,
  readDiagramSource,
  settingsToYaml,
  settingToJson,
  withoutSettingsRemovedIn13,
  type DiagramSource,
  type SettingMap,
} from "./author-settings";

// ── Markdown output sanitizers ──────────────────────────────────────────────
// These helpers prevent attacker-controlled palette metadata (imported via
// .theme.json files or ?theme= share tokens) from injecting active content
// into generated Markdown artifacts.

/** Sanitize a string for insertion into Markdown body/heading/bold contexts.
 *  - Strips CR/LF so attacker input cannot break heading or paragraph structure.
 *  - HTML-escapes < > & so raw HTML tags cannot be injected into the artifact.
 *  - Backslash-escapes [ ] ( ) so attacker input cannot synthesise Markdown links
 *    (e.g. `[label](javascript:...)`) inside fields that are not URL-valued. */
export function sanitizeMdText(s: string): string {
  return withoutDirectives(s)
    .replace(/[\r\n]/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/** Sanitize a string for insertion into a Markdown inline-code span (`` `...` ``).
 *  Strips CR/LF and backticks so the attacker cannot break out of the span.
 *  Also HTML-escapes < > & as defense-in-depth for permissive renderers. */
export function sanitizeMdCode(s: string): string {
  return s
    .replace(/[\r\n`]/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Sanitize a string for insertion into a fenced code block line.
 *  Strips CR/LF and backticks to prevent premature fence termination. */
export function sanitizeFenceContent(s: string): string {
  return withoutDirectives(s).replace(/[\r\n`]/g, " ");
}

/** Mermaid runs `%%{init: ...}%%` wherever it finds it, even in a comment that names a theme. */
function withoutDirectives(s: string): string {
  return s.replace(/%+(?=\{)/g, "");
}

/**
 * A palette color for a `classDef` or `style` line. Imported palettes keep values that are not
 * colors, and one with a line break would add its own lines to the diagram.
 */
export function styleColor(palette: Palette, key: string, fallback: string): string {
  const value = palette.colors.find((color) => color.key === key)?.value ?? fallback;
  return value.replace(/[^\w #(),.%/+-]/g, "").trim() || fallback;
}

/** Accept only http: and https: URLs for Markdown link generation.
 *  Returns the URL constructor's re-serialized href (which percent-encodes
 *  characters like [ ] ( ) that could break Markdown link syntax), or null
 *  for any other scheme (e.g. javascript:, data:, vbscript:). */
export function sanitizeSourceUrl(u: string): string | null {
  try {
    const parsed = new URL(u);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
    return null;
  } catch {
    return null;
  }
}

export type { MermaidConfigTarget } from "./family-theming";
export type MermaidLook = "classic" | "neo" | "handDrawn";

/**
 * Advanced Mermaid config overrides emitted at the **root** `config` level
 * (not nested under a family sub-key like `flowchart.htmlLabels`).
 *
 * - `htmlLabels` requests HTML node labels in legacy exports. Native Mermaid 13
 *   output uses SVG labels because HTML labels require host configuration.
 * - `deterministicIds` — generate stable, deterministic SVG node IDs instead
 *   of sequential counters.  Useful when diffing or embedding Mermaid SVGs.
 * - `deterministicIDSeed` — seed string for the deterministic ID generator.
 *   Only meaningful (and only emitted) when `deterministicIds` is `true`.
 */
export interface AdvancedMermaidConfig {
  htmlLabels?: boolean;
  deterministicIds?: boolean;
  deterministicIDSeed?: string;
}

export interface ExportOptions {
  palette: Palette;
  diagramFamily: DiagramFamily;
  includeMetaComments: boolean;
  includeBadge: boolean;
  customThemeName?: string;
  look?: MermaidLook;
  fontSize?: string;
  typography?: TypographySettings;
  rendererTarget?: string;
  /** The version the reader entered for a destination where it depends on their setup. */
  hostVersion?: string;
  /** Write for this reader, whatever the destination is. */
  configTarget?: MermaidConfigTarget;
  /** The export as Mermaid 13 draws it, without the settings it no longer has. */
  forPreview?: boolean;
  /**
   * Output format for the theme directive.
   * - "init-directive" (default): universal %%{init}%% format, Mermaid v9+.
   * - "frontmatter": YAML frontmatter block, requires Mermaid v10.5+.
   * When omitted, "init-directive" is used.
   */
  outputFormat?: "init-directive" | "frontmatter";
  /**
   * Global classDef stroke-width override in pixels.
   * When set, applies to all exported classDef lines, replacing any per-classDef
   * stroke-width values. When omitted, per-classDef defaults are preserved.
   */
  strokeWidth?: number;
  /**
   * Advanced Mermaid config keys emitted at root `config` level.
   * `htmlLabels` — render node labels as HTML (flowchart/graph only).
   * `deterministicIds` — generate stable SVG node IDs.
   * `deterministicIDSeed` — seed for deterministicIds (emitted only when deterministicIds is true).
   */
  advancedMermaidConfig?: AdvancedMermaidConfig;
}

export const TOOL_URL = "https://overkillhill.com/projects/mermaid-theme-builder/";
const TOOL_VERSION = "0.17.0";

export function resolveMermaidConfigTarget(
  options: Pick<ExportOptions, "rendererTarget" | "hostVersion" | "configTarget">
): MermaidConfigTarget {
  const { configTarget, rendererTarget } = options;
  if (configTarget) return configTarget;
  if (!rendererTarget) return "any-version";
  const version = getHost(options)?.mermaidVersion ?? "";
  return rendererTarget === "mermaid-live" || parseInt(version) >= 13 ? "mermaid-13" : "legacy";
}

export const CLASSDEF_CAPABLE_FAMILIES: DiagramFamily[] = DIAGRAM_CAPABILITIES.filter(
  ({ classDef }) => classDef === "full"
).map(({ id }) => id);

function buildThemeVars(palette: Palette): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const color of palette.colors) {
    vars[color.key] = color.value;
  }
  return vars;
}

/**
 * 5-tier typography → Mermaid themeVariable mapping table.
 *
 * Mermaid's themeVariables have limited typography support. The table below
 * documents the full 5-tier model and whether each tier has a direct
 * themeVariable key or requires CSS injection only:
 *
 * | Tier              | themeVariable / config key | Family support     |
 * |-------------------|----------------------------|--------------------|
 * | diagramTitle      | (CSS only: .label)         | flowchart only     |
 * | subgraphTitle     | (CSS only: .cluster-label) | flowchart only     |
 * | nestedSubgraph    | (CSS only: .cluster-label) | flowchart only     |
 * | nodeLabel         | `fontSize` themeVariable   | universal          |
 * | edgeLabel         | (CSS only: .edgeLabel)     | flowchart only     |
 *
 * Legacy init output emits `config.sequence.fontSize` with typography enabled.
 * Mermaid 13 reads the resolved `fontSize` theme variable directly.
 *
 * Per-tier fontFamily overrides: only `nodeLabel.fontFamily` is mapped to the
 * universal `fontFamily` setting; tier-specific overrides for other tiers
 * (diagramTitle, subgraphTitle, etc.) are CSS-only and go into the Prompt
 * Scaffold via typographyToScaffoldSection(), not the init directive.
 *
 * Keys unsupported by a diagram family are silently omitted.
 */
function applyTypographyToVars(
  vars: Record<string, ThemeVariableValue>,
  typography: TypographySettings
): void {
  // nodeLabel.fontSize → universal `fontSize` themeVariable (lower priority than
  // explicit fontSize override — caller applies the explicit override after this).
  vars["fontSize"] = `${typography.nodeLabel.fontSize}px`;

  // nodeLabel.fontFamily → universal `fontFamily` setting, but only when
  // the palette has not already provided one (palette value wins).
  if (typography.nodeLabel.fontFamily && !vars["fontFamily"]) {
    vars["fontFamily"] = typography.nodeLabel.fontFamily;
  }
}

/** The advanced options that the user set, as root config. */
function advancedSettings(advanced?: AdvancedMermaidConfig): SettingMap {
  const { htmlLabels, deterministicIds, deterministicIDSeed } = advanced ?? {};
  return {
    ...(htmlLabels !== undefined && { htmlLabels }),
    ...(deterministicIds !== undefined && { deterministicIds }),
    ...(deterministicIds && deterministicIDSeed && { deterministicIDSeed }),
  };
}

/**
 * Diagrams inside another one share its theme variables, and few names mean different things to two
 * types. Those are the category colors. Radar names its series on the page, so it can take any set,
 * and labels in a treemap need the palest one.
 */
const CATEGORY_ORDER: DiagramFamily[] = ["radar", "timeline", "mindmap", "treemap"];

/** Colors for the diagrams inside this one. Each is on a panel in the theme's own background. */
function embeddedThemeVariables(
  { palette, diagramFamily, diagram = "", look, forPreview }: ThemeOptions,
  configTarget: MermaidConfigTarget,
  authorConfig: SettingMap
): Record<string, ThemeVariableValue> {
  // Two diagrams of one type get one set of colors, so it has to suit both.
  const byFamily = new Map<DiagramFamily, { bodies: string[]; configs: SettingMap[] }>();
  for (const { family, body, config } of embeddedDiagrams(diagramFamily, diagram)) {
    const group = byFamily.get(family) ?? { bodies: [], configs: [] };
    group.bodies.push(body);
    group.configs.push(mergeSettings(authorConfig, config));
    byFamily.set(family, group);
  }
  if (byFamily.size === 0) return {};

  const rank = (family: DiagramFamily) => CATEGORY_ORDER.indexOf(family);
  const isNeoTheme = forPreview || configTarget === "mermaid-13";
  const overlays = [...byFamily]
    .sort(([first], [second]) => rank(first) - rank(second))
    .map(([family, { bodies, configs }]) => {
      const centered = family === "pie" ? configs.filter(isLegendOnSlices) : [];
      // Code for any version has a legend that reads both on the slices and beside them.
      const isMixed = centered.length > 0 && centered.length < configs.length;
      const target = isMixed ? "any-version" : "mermaid-13";
      const config = centered[0] ?? configs[0];
      return {
        ...familyThemeOverlay(palette, family, target, bodies.join("\n"), config),
        ...(look === "neo" && neoColors(palette, family, isNeoTheme)),
      };
    });
  return Object.assign({ mutedBorder: foldedLabelColor(palette, configTarget) }, ...overlays);
}

function resolveThemeVariables(
  options: ThemeOptions,
  configTarget: MermaidConfigTarget,
  authorConfig: SettingMap
): Record<string, ThemeVariableValue> {
  const { palette, diagramFamily: family, look, fontSize, typography, forPreview } = options;
  const { diagram } = options;
  // The preview is drawn here, by the bundled Mermaid, whatever the host runs.
  const version = forPreview ? MERMAID_VERSION_VERIFIED : getHost(options)?.mermaidVersion;
  const baseVars = buildThemeVars(palette);
  const overlay = {
    ...familyThemeOverlay(palette, family, configTarget, diagram, authorConfig, version),
    ...(look === "neo" && neoColors(palette, family, forPreview || configTarget === "mermaid-13")),
  };
  // Base palette tokens win over family-derived defaults so user edits propagate.
  const embedded = embeddedThemeVariables(options, configTarget, authorConfig);
  // Diagrams inside this one write in the same color, on a panel. Only a title needs the page's.
  const isOnPage = options.hasTitle || Object.keys(embedded).length === 0;
  const pageColors = configTarget === "legacy" && isOnPage ? pageTextColors(palette, family) : {};
  const vars = { ...embedded, ...overlay, ...baseVars, ...pageColors };

  // Typography-derived values are applied next (lower priority than explicit fontSize).
  if (typography) {
    applyTypographyToVars(vars, typography);
  }

  // Explicit fontSize override has highest priority — always wins if set.
  if (fontSize) vars["fontSize"] = fontSize;
  return vars;
}

/** Sankey takes its colors from config, one per node name. Author colors win. */
function withSankeyColors(
  { settings, body }: DiagramSource,
  palette: Palette,
  family: DiagramFamily
): SettingMap {
  const config = withoutEarlierExport(settings);
  const sankeys = [{ family, body }, ...embeddedDiagrams(family, body)];
  const names = sankeys.flatMap((d) => (d.family === "sankey" ? sankeyNodeNames(d.body) : []));
  if (names.length === 0) return config;
  return mergeSettings({ sankey: sankeyColors(palette, [...new Set(names)]) }, config);
}

/** Common fonts that stand in for a generic name with a hyphen. */
const PLAIN_FONTS: Record<string, string[]> = {
  "system-ui": ["Segoe UI", "Roboto", "Helvetica Neue"],
  "sans-serif": ["Arial"],
  "ui-monospace": ["monospace"],
};

/** A font list without the names that Mermaid does not accept in a theme variable. */
function plainFontList(fonts: string): string {
  const names = fonts.split(",").flatMap((entry) => {
    const name = entry.replace(/["']/g, "").trim();
    return PLAIN_FONTS[name.toLowerCase()] ?? (/^[\d A-Za-z]+$/.test(name) ? [name] : []);
  });
  return [...new Set(names.length > 0 ? names : ["Arial"])].join(", ");
}

/**
 * Types that Mermaid 12 lays out in a new way unless told otherwise. Every other type keeps its own
 * layout: with dagre, a swimlane loses its lanes and a mindmap turns into a flat tree.
 */
const DAGRE_TYPES: ReadonlySet<DiagramFamily> = new Set<DiagramFamily>([
  "agentflow",
  "classDiagram",
  "erDiagram",
  "flowchart",
  "requirementDiagram",
  "stateDiagram",
  "usecase",
]);

type ThemeOptions = Pick<
  ExportOptions,
  | "palette"
  | "diagramFamily"
  | "look"
  | "fontSize"
  | "typography"
  | "advancedMermaidConfig"
  | "forPreview"
  | "rendererTarget"
  | "hostVersion"
> & {
  /** The code to theme. Some colors depend on what it draws. */
  diagram?: string;
  /** The front matter has a title, which Mermaid writes on the page. */
  hasTitle?: boolean;
};

/** Everything an export writes into a diagram's settings, next to what the author set. */
export function exportSettings(
  options: ThemeOptions,
  target: MermaidConfigTarget,
  authorConfig: SettingMap = {}
): SettingMap {
  const { palette, diagramFamily: family, look = "classic", typography } = options;
  const { fontFamily, ...colors } = resolveThemeVariables(options, target, authorConfig);
  const { fontSize } = colors;
  const themeVariables: SettingMap = {
    ...colors,
    // Neo outlines nodes from blue to red. Without that, they take the theme's border color.
    ...(look === "neo" && { useGradient: false }),
  };
  const { htmlLabels, ...advanced } = advancedSettings(options.advancedMermaidConfig);
  // Mermaid blanks a theme variable that holds a hyphen or an apostrophe, and `sans-serif` has one.
  // The root setting takes any font list.
  const font = typeof fontFamily === "string" && { fontFamily: sanitizeFontFamily(fontFamily) };
  // A root font size would override the theme's own on some diagram types.
  const { fontSize: authorFontSize, ...author } = authorConfig;
  if (authorFontSize !== undefined && !fontSize) author.fontSize = authorFontSize;

  // Mermaid 10 to 12 read these instead of theme variables, and Mermaid 13 reads them too.
  const c4: SettingMap =
    target !== "mermaid-13" && family === "c4Diagram" ? { c4: olderC4Colors(palette) } : {};

  if (target === "mermaid-13" || options.forPreview) {
    const owned: SettingMap = {
      theme: look === "neo" ? "neo" : "base",
      // The host must register Mermaid's hand-drawn plugin to honor this option.
      ...(look === "handDrawn" && { handDrawn: true }),
      ...font,
      ...advanced,
    };
    const sections = mergeSettings(c4, withoutSettingsRemovedIn13(author));
    return { ...owned, ...sections, ...owned, themeVariables };
  }

  const owned: SettingMap = {
    theme: "base",
    // The default look changed in Mermaid 12.
    look,
    ...(DAGRE_TYPES.has(family) && { layout: author.layout ?? "dagre" }),
    ...font,
    ...(htmlLabels !== undefined && { htmlLabels }),
    ...advanced,
  };
  // Without this, an architecture diagram gets a new layout on every render.
  const steady: SettingMap =
    family === "architectureBeta" ? { architecture: { randomize: false } } : {};
  const sections = mergeSettings(mergeSettings(c4, steady), author);
  const settings: SettingMap = { ...owned, ...sections, ...owned, themeVariables };
  // Mermaid 10 throws away every other theme variable when a root font has no partner among them.
  if (typeof settings.fontFamily === "string") {
    const fonts = plainFontList(settings.fontFamily);
    settings.themeVariables = { ...themeVariables, fontFamily: fonts };
  }
  // Older sequence diagrams read their own size instead of the theme's.
  const size = typography && family === "sequenceDiagram" && parseInt(String(fontSize), 10);
  return size ? mergeSettings(settings, { sequence: { fontSize: size } }) : settings;
}

/**
 * The settings as an init directive, with room between entries down to the theme variables. It is
 * one line, or lines of at most `maxLineLength` characters for a host that has a limit. A single
 * longer entry keeps a line of its own.
 */
export function toInitDirective(settings: SettingMap, maxLineLength = Infinity): string {
  const entriesOf = (map: SettingMap, isRoot: boolean): string[] => {
    const entries = Object.entries(map).flatMap(([key, value]) => {
      const name = `${settingToJson(key)}: `;
      const json = settingToJson(value);
      // A Sankey diagram's map of node colors can be too long for one line.
      const isSplit = isRoot || name.length + json.length > maxLineLength / 2;
      if (!isSplit || !isSettingMap(value)) return [name + json];
      const [first, ...rest] = entriesOf(value, false);
      return [name + first, ...rest];
    });
    if (entries.length === 0) return ["{}"];
    entries[0] = `{${entries[0]}`;
    entries[entries.length - 1] += "}";
    return entries;
  };
  const [first, ...rest] = entriesOf(settings, true);
  const lines = [`%%{init: ${first}`];
  for (const entry of rest) {
    const line = `${lines[lines.length - 1]}, ${entry}`;
    // Room for the comma or the end of the directive.
    if (line.length + 3 <= maxLineLength) lines[lines.length - 1] = line;
    else lines.push(entry);
  }
  return `${lines.join(",\n")}}%%`;
}

/** The settings as YAML front matter, below the author's own lines. */
export function toFrontmatter(settings: SettingMap, lines: string[] = []): string {
  return ["---", ...lines, "config:", ...settingsToYaml(settings, 2), "---"].join("\n");
}

function buildMetaComments(palette: Palette, themeName: string): string {
  const now = new Date().toISOString();
  const safeThemeName = sanitizeMdText(themeName);
  const safeId = sanitizeMdText(palette.id);
  const lines = [
    `%% Theme: ${safeThemeName}`,
    `%% Theme ID: ${safeId}`,
    `%% Theme Version: ${sanitizeFenceContent(palette.version)}`,
    `%% Created with: Mermaid Theme Builder by OverKill Hill P³`,
    `%% Tool URL: ${TOOL_URL}`,
    `%% Tool Version: ${TOOL_VERSION}`,
    `%% Theme Created: ${now}`,
    `%% Theme Updated: ${now}`,
  ];
  const safeBrandUrl =
    palette.isBrandPreset && palette.sourceUrls?.[0]
      ? sanitizeSourceUrl(palette.sourceUrls[0])
      : null;
  if (safeBrandUrl) {
    lines.push(`%% Brand source: ${safeBrandUrl}`);
  }
  return lines.join("\n");
}

/** One faint, unconnected node that names the theme. No other type has a place for one. */
function badgeLines(themeName: string, diagram: string): string[] {
  const usedNames = new Set(diagram.match(/\b(?:MTB_ATTR|mtb_watermark)(?:_[1-9]\d*)?\b/g));
  let suffix = "";
  for (
    let index = 1;
    usedNames.has(`MTB_ATTR${suffix}`) || usedNames.has(`mtb_watermark${suffix}`);
    index++
  ) {
    suffix = `_${index}`;
  }
  const node = `MTB_ATTR${suffix}`;
  const className = `mtb_watermark${suffix}`;
  // Mermaid's own codes, because some hosts draw labels as HTML.
  const name = withoutDirectives(themeName)
    .replace(/\s+/g, " ")
    .replaceAll('"', "#quot;")
    .replaceAll("<", "#lt;")
    .replaceAll(">", "#gt;");
  return [
    `${node}(["Styled with ${name} via Mermaid Theme Builder"])`,
    `classDef ${className} ${BUILDER_BADGE_STYLE}`,
    `class ${node} ${className}`,
    `click ${node} "${TOOL_URL}" _blank`,
  ];
}

/** Use the actual body for family-specific colors without rewriting any document text. */
export function generateThemeHeader(source: DiagramSource, options: ExportOptions): string {
  const hasTitle = source.settings.frontmatter.some((line) => /^(["']?)title\1\s*:/.test(line));
  const settings = exportSettings(
    { ...options, diagram: source.body, hasTitle },
    resolveMermaidConfigTarget(options),
    withSankeyColors(source, options.palette, options.diagramFamily)
  );
  return options.outputFormat === "frontmatter"
    ? toFrontmatter(settings, source.settings.frontmatter)
    : toInitDirective(settings, getHost(options)?.maxLineLength);
}

export function generateThemedCode(originalCode: string, options: ExportOptions): string {
  const { palette, diagramFamily, includeMetaComments, includeBadge, customThemeName } = options;
  const themeName = customThemeName?.trim() || palette.name;
  const configTarget = resolveMermaidConfigTarget(options);

  const source = readDiagramSource(originalCode);
  const { settings: author, body: strippedCode } = source;
  if (author.unparsedRoot) return originalCode;
  const isFrontmatter = options.outputFormat === "frontmatter";
  const themeDirective = generateThemeHeader(source, options);
  const metaComments = includeMetaComments ? buildMetaComments(palette, themeName) : null;

  const parts = [themeDirective];
  // A title has no init equivalent, so it keeps its own front matter block.
  if (!isFrontmatter && author.frontmatter.length > 0) {
    parts.unshift(`---\n${author.frontmatter.join("\n")}\n---`);
  }
  if (metaComments) parts.push(metaComments);
  const diagram =
    configTarget === "mermaid-13"
      ? normalizeDiagramDeclaration(strippedCode)
      : declareForOlderMermaid(strippedCode);
  // Only blank lines go. A space can matter at the end of a line, as after `;` in a Wardley map.
  const lastLine = diagram.indexOf("\n", diagram.trimEnd().length);
  parts.push(lastLine < 0 ? diagram : diagram.slice(0, lastLine));
  if (includeBadge && diagramFamily === "flowchart") {
    parts.push(...badgeLines(themeName, diagram).map((line) => `    ${line}`));
  }

  return parts.join("\n");
}

const LOOKS_NOTE =
  "Neo shows in Mermaid 11.14 to 12, and Hand-Drawn from 11. Mermaid 13 needs its plugin for Hand-Drawn.";

export function generateMarkdownExport(
  themedCode: string,
  palette: Palette,
  options: ExportOptions
): string {
  const { customThemeName } = options;
  const rawThemeName = customThemeName?.trim() || palette.name;
  const themeName = sanitizeMdText(rawThemeName);
  // isCustom is true whenever the caller supplies any non-empty customThemeName,
  // even if it happens to match the palette's own name exactly.  The user set
  // it intentionally, so the "Custom — based on" label must always appear.
  const isCustom = !!customThemeName?.trim();
  const displayLabel = sanitizeMdText(
    isCustom ? `Custom — based on ${palette.name}` : palette.name
  );
  const paletteId = sanitizeMdCode(palette.id);
  const now = new Date().toISOString().split("T")[0];

  const safeSourceUrls = (palette.sourceUrls ?? [])
    .map(sanitizeSourceUrl)
    .filter((u): u is string => u !== null);
  const sourceSection = safeSourceUrls.length
    ? `\n**Brand sources:** ${safeSourceUrls.map((u) => `<${u}>`).join(" · ")}`
    : "";

  const intentSection = palette.themeIntent
    ? `\n**Use for:** ${sanitizeMdText(palette.themeIntent)}`
    : "";

  const warningNote = {
    "mermaid-13": `\n> **Renderer note:** This code is for Mermaid 13. Hand-Drawn needs the host to register Mermaid's hand-drawn plugin.`,
    "any-version": `\n> **Renderer note:** This code works on Mermaid 10 to 13. ${LOOKS_NOTE}`,
    legacy: `\n> **Renderer note:** This code works on Mermaid 10 to 13. Text outside shapes can be read on a light and a dark page. Some hosts ignore parts of a theme. ${LOOKS_NOTE}`,
  }[resolveMermaidConfigTarget(options)];

  const disclaimerNote = `\n> _Mermaid Theme Builder is a personal [OverKill Hill P³](https://overkillhill.com) project by Jamie Hill. All transformations are local — your diagram code never leaves the browser._`;

  const rendererTargetSection = options.rendererTarget
    ? `\n**Target renderer:** ${sanitizeMdText(options.rendererTarget)}  `
    : "";

  return `# Mermaid Diagram — ${themeName} Theme

**Theme:** ${displayLabel}  
**Theme ID:** \`${paletteId}\`  
**Version:** ${sanitizeMdText(palette.version)}  
**Generated:** ${now}  
**Mermaid version:** ${MERMAID_VERSION_VERIFIED}  
**Tool:** [Mermaid Theme Builder](${TOOL_URL})${rendererTargetSection}${sourceSection}${intentSection}

## Usage

Paste the code block below into any Mermaid-compatible renderer. The settings at the top of the block apply the theme.

\`\`\`mermaid
${themedCode}
\`\`\`

## Recommended diagram families

${palette.themeIntent ? `This theme was designed for: **${sanitizeMdText(palette.themeIntent)}**` : "This theme works well with flowcharts, sequence diagrams, and class diagrams."}

## Attribution

Generated with [Mermaid Theme Builder](${TOOL_URL}) · Theme: **${themeName}**${warningNote}${disclaimerNote}
`;
}

/** Serialize a single ClassDef object to a Mermaid `classDef` line.
 *
 *  This is the single source of truth for classDef string format. Both the
 *  Class Library copy buttons (ClassBrowser) and the Styled Code export
 *  (buildClassDefLibrary) delegate here so they can never drift apart.
 *
 *  @param def          The ClassDef to serialize.
 *  @param fontSizeRule Optional `font-size:Npx` rule to append (used by the
 *                      export path when a non-default node font size is set).
 */
export function buildClassDefString(
  def: ClassDef,
  fontSizeRule?: string,
  strokeWidthOverride?: string
): string {
  // When a global stroke-width override is provided, strip any per-classDef
  // stroke-width from the extra field so the two never conflict.
  let effectiveExtra = def.extra;
  if (strokeWidthOverride !== undefined) {
    effectiveExtra = effectiveExtra
      .replace(/\bstroke-width\s*:[^,}]+,?/g, "")
      .replace(/,+$/, "")
      .trim();
  }
  const parts = [
    `fill:${def.fill}`,
    `stroke:${def.stroke}`,
    `color:${def.color}`,
    effectiveExtra,
    fontSizeRule ?? "",
    strokeWidthOverride ?? "",
  ].filter(Boolean);
  return `classDef ${def.name} ${parts.join(",")}`;
}

export interface ClassDef {
  name: string;
  fill: string;
  stroke: string;
  color: string;
  extra: string;
  description: string;
}

function classColors(palette: Palette) {
  const c = (key: string, fallback: string) => styleColor(palette, key, fallback);

  const primary = c("primaryColor", "#111827");
  const primaryText = c("primaryTextColor", "#f0f0f0");
  const primaryBorder = c("primaryBorderColor", "#888888");
  const secondary = c("secondaryColor", "#1f2937");
  const tertiary = c("tertiaryColor", "#374151");
  const background = c("background", "#ffffff");
  const mainBkg = c("mainBkg", "#1e2330");
  const nodeBorder = c("nodeBorder", "#888888");
  const clusterBkg = c("clusterBkg", "#111827");
  const titleColor = c("titleColor", "#e0e0e0");
  const lineColor = c("lineColor", "#888888");

  return {
    primary,
    primaryText,
    primaryBorder,
    secondary,
    tertiary,
    background,
    mainBkg,
    nodeBorder,
    clusterBkg,
    titleColor,
    lineColor,
  };
}

function withReadableInk(def: ClassDef, palette: Palette): ClassDef {
  const { primaryText, titleColor, background } = classColors(palette);
  return {
    ...def,
    color: readableInk(def.fill, [def.color, primaryText, titleColor, background]),
  };
}

/** Role names that a diagram type keeps for itself. One such line stops the whole diagram. */
const RESERVED_CLASS_NAMES: Partial<Record<DiagramFamily, readonly string[]>> = {
  classDiagram: ["note"],
  usecase: ["actor", "note"],
};

/**
 * Returns the semantic class definitions for the given palette as structured objects.
 * The names are the roles of the ReFolDec registry, copied in src/data/semantic-classes.json.
 * The colors are this app's own. With a family, leaves out the names it cannot take.
 */
export function getClassDefs(palette: Palette, family?: DiagramFamily): ClassDef[] {
  const {
    primary,
    primaryText,
    primaryBorder,
    secondary,
    tertiary,
    background,
    mainBkg,
    nodeBorder,
    clusterBkg,
    titleColor,
    lineColor,
  } = classColors(palette);
  const reserved = (family && RESERVED_CLASS_NAMES[family]) ?? [];

  const defs: ClassDef[] = [
    {
      name: "actor",
      fill: primary,
      stroke: primaryBorder,
      color: primaryText,
      extra: "font-weight:bold",
      description: "Person or role",
    },
    {
      name: "channel",
      fill: mainBkg,
      stroke: lineColor,
      color: primaryText,
      extra: "",
      description: "Interface or path between parts",
    },
    {
      name: "app",
      fill: lineColor,
      stroke: nodeBorder,
      color: background,
      extra: "",
      description: "Application or service",
    },
    {
      name: "ai",
      fill: tertiary,
      stroke: lineColor,
      color: primaryText,
      extra: "stroke-width:2px",
      description: "AI model or agent",
    },
    {
      name: "data",
      fill: mainBkg,
      stroke: nodeBorder,
      color: primaryText,
      extra: "",
      description: "Data, record or store",
    },
    {
      name: "external",
      fill: background,
      stroke: nodeBorder,
      color: primaryText,
      extra: "stroke-dasharray:8",
      description: "Outside the scope",
    },
    {
      name: "control",
      fill: tertiary,
      stroke: nodeBorder,
      color: primaryText,
      extra: "",
      description: "Orchestration, timer or signal",
    },
    {
      name: "boundary",
      fill: clusterBkg,
      stroke: lineColor,
      color: titleColor,
      extra: "stroke-dasharray:5",
      description: "System limits",
    },
    {
      name: "log",
      fill: secondary,
      stroke: lineColor,
      color: primaryText,
      extra: "font-style:italic",
      description: "Audit records",
    },
    {
      name: "question",
      fill: mainBkg,
      stroke: lineColor,
      color: titleColor,
      extra: "stroke-dasharray:3",
      description: "Unknowns / TBD",
    },
    {
      name: "scope",
      fill: clusterBkg,
      stroke: primaryBorder,
      color: titleColor,
      extra: "stroke-width:2px",
      description: "Items in scope",
    },
    {
      name: "alert",
      fill: "#3b0e0e",
      stroke: "#b91c1c",
      color: "#fecaca",
      extra: "stroke-dasharray:4",
      description: "Warning / error",
    },
    {
      name: "startend",
      fill: primary,
      stroke: primaryBorder,
      color: primaryText,
      extra: "stroke-width:2px",
      description: "Start or end of a process",
    },
    {
      name: "step",
      fill: mainBkg,
      stroke: primaryBorder,
      color: primaryText,
      extra: "",
      description: "Action or task",
    },
    {
      name: "system",
      fill: lineColor,
      stroke: primaryBorder,
      color: background,
      extra: "",
      description: "Automated action",
    },
    {
      name: "decision",
      fill: primaryBorder,
      stroke: nodeBorder,
      color: background,
      extra: "",
      description: "Decision / gateway",
    },
    {
      name: "approval",
      fill: primary,
      stroke: lineColor,
      color: primaryText,
      extra: "stroke-width:2px",
      description: "Approval or sign-off",
    },
    {
      name: "handoff",
      fill: secondary,
      stroke: primaryBorder,
      color: primaryText,
      extra: "",
      description: "Work passes to someone else",
    },
    {
      name: "note",
      fill: background,
      stroke: lineColor,
      color: primary,
      extra: "stroke-dasharray:2",
      description: "Side remark",
    },
  ];

  return defs
    .filter(({ name }) => !reserved.includes(name))
    .map((def) => withReadableInk(def, palette));
}

/** The classes this app offered before it took the registry's names, with the look they had. */
export function getOldClassDefs(palette: Palette): ClassDef[] {
  const {
    primary,
    primaryText,
    primaryBorder,
    secondary,
    tertiary,
    background,
    mainBkg,
    nodeBorder,
    lineColor,
  } = classColors(palette);

  const defs: ClassDef[] = [
    {
      name: "gate",
      fill: primaryBorder,
      stroke: nodeBorder,
      color: background,
      extra: "",
      description: "Now decision",
    },
    {
      name: "outOfScope",
      fill: background,
      stroke: nodeBorder,
      color: primaryText,
      extra: "stroke-dasharray:8",
      description: "Now external",
    },
    {
      name: "redDash",
      fill: "#3b0e0e",
      stroke: "#b91c1c",
      color: "#fecaca",
      extra: "stroke-dasharray:4",
      description: "Now alert",
    },
    {
      name: "primary",
      fill: primary,
      stroke: primaryBorder,
      color: primaryText,
      extra: "",
      description: "Older style name",
    },
    {
      name: "secondary",
      fill: secondary,
      stroke: primaryBorder,
      color: primaryText,
      extra: "",
      description: "Older style name",
    },
    {
      name: "tertiary",
      fill: tertiary,
      stroke: nodeBorder,
      color: primaryText,
      extra: "",
      description: "Older style name",
    },
    {
      name: "platform",
      fill: mainBkg,
      stroke: lineColor,
      color: primaryText,
      extra: "",
      description: "Older style name",
    },
    {
      name: "accent",
      fill: lineColor,
      stroke: nodeBorder,
      color: background,
      extra: "",
      description: "Older style name",
    },
    {
      name: "deepBlue",
      fill: primary,
      stroke: nodeBorder,
      color: primaryText,
      extra: "stroke-width:2px",
      description: "Older style name",
    },
    {
      name: "slate",
      fill: background,
      stroke: lineColor,
      color: primary,
      extra: "",
      description: "Older style name",
    },
  ];
  return defs.map((def) => withReadableInk(def, palette));
}
