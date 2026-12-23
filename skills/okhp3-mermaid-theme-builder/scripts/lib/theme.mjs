/** How the skill turns a theme into app export options, and reads a theme back. */

import {
  BUILTIN_PALETTES,
  completeThemeToPalette,
  createGovernanceProfile,
  generateThemedCode,
  getRendererDefaultOutputFormat,
  paletteToCompleteTheme,
  readDiagramSource,
  RENDERER_PROFILES,
} from "./theme-core.mjs";

const THEME_KEY =
  /(^|[\s{,"'])(theme|themeVariables|themeCSS|look|handDrawn|darkMode|fontFamily)(?=["']?[ \t]*:)/gm;
const MARK = "~";
const FRONTMATTER = /^---[^\S\n]*\n([\s\S]*?\n)??---[^\S\n]*(?:\n|$)/;
const DIRECTIVE = /%%[^\S\n]*\{\s*(?:init|initialize)\s*:[\s\S]*?\}\s*%%/g;
const METADATA = /^%% Created with: Mermaid Theme Builder/m;
const BADGE = /^\s*(?:MTB_ATTR|_mtb_attr)\s*[([]/m;

export function builtinTheme(id) {
  const palette = BUILTIN_PALETTES.find((entry) => entry.id === id);
  return palette ? paletteToCompleteTheme(palette) : null;
}

/** Accept a palette id, a skill palette (`themeVariables`) or an app theme. */
export function toTheme(input, caller) {
  if (typeof input === "string") {
    const theme = builtinTheme(input);
    if (!theme) throw new Error(`${caller}: palette ID "${input}" not found in palettes.json`);
    return theme;
  }
  if (input?.typography && Array.isArray(input.colors)) return input;
  const variables = input?.themeVariables;
  if (!variables || typeof variables !== "object") {
    throw new Error(`${caller}: palette must have a themeVariables object`);
  }
  return createGovernanceProfile({
    id: input.id ?? "custom",
    name: input.display ?? input.name ?? "Custom",
    colors: Object.entries(variables).map(([key, value]) => ({ key, label: key, value })),
  });
}

// The app writes these three into a directive without escaping, so check their types.
function advancedConfig(config = {}) {
  const safe = {};
  for (const key of ["htmlLabels", "deterministicIds"]) {
    if (typeof config[key] === "boolean") safe[key] = config[key];
  }
  const seed = config.deterministicIDSeed;
  if (typeof seed === "string" && /^[\w .-]*$/.test(seed)) safe.deterministicIDSeed = seed;
  return safe;
}

/** The options the app would use to export `source` with `theme`. */
export function exportOptions(theme, family, { renderer, source = "" } = {}) {
  const rendererTarget = renderer ?? theme.rendererTarget;
  const profile = RENDERER_PROFILES.find((entry) => entry.id === rendererTarget);
  const text = source.replace(/\r\n?/g, "\n").trimStart();
  let outputFormat = theme.outputFormatOverridden
    ? theme.outputFormat
    : getRendererDefaultOutputFormat(rendererTarget);
  // Keep the format the diagram already uses.
  if (/^[ \t]*config[ \t]*:/m.test(FRONTMATTER.exec(text)?.[1] ?? "")) outputFormat = "frontmatter";
  else if (/^[ \t]*%%\{\s*init(?:ialize)?\s*:/m.test(text)) outputFormat = "init-directive";
  if (profile?.initDirectiveSupport === "partial") outputFormat = "init-directive";
  return {
    palette: completeThemeToPalette(theme),
    customThemeName: theme.name,
    diagramFamily: family,
    look: theme.look,
    fontSize: theme.fontSize || undefined,
    typography: theme.typography,
    strokeWidth: theme.strokeWidth,
    advancedMermaidConfig: advancedConfig(theme.advancedMermaidConfig),
    rendererTarget,
    outputFormat,
    // Refresh what an earlier export added. Never add it to a diagram that lacks it.
    includeMetaComments: METADATA.test(text),
    includeBadge: BADGE.test(text),
  };
}

export function themedCode(source, theme, family, settings) {
  return generateThemedCode(source, exportOptions(theme, family, { ...settings, source }));
}

function flatten(value, path, into) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, [...path, key.replace(MARK, "")], into);
    }
  } else {
    into.set(path.join("."), value);
  }
}

/**
 * The theme settings a diagram carries, merged in Mermaid's order.
 *
 * The app's reader returns author settings only. Marking the theme keys makes it
 * hand those back as well, so the skill needs no second parser.
 */
export function readThemeSettings(code) {
  const mark = (block) => block.replace(THEME_KEY, `$1$2${MARK}`);
  const marked = code
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .trimStart()
    .replace(FRONTMATTER, mark)
    .replace(DIRECTIVE, mark);
  const { settings, body } = readDiagramSource(marked);
  const values = new Map();
  const visit = (config, path) => {
    for (const [key, value] of Object.entries(config)) {
      if (key.endsWith(MARK)) flatten(value, [...path, key.slice(0, -1)], values);
      else if (path.length === 0 && value && typeof value === "object") visit(value, [key]);
    }
  };
  visit(settings.config, []);
  const unreadable =
    settings.unreadable ||
    /%%\s*\{\s*(?:init|initialize)\b/.test(body) ||
    /^---[^\S\n]*$/m.test(body.split("\n", 1)[0]);
  return { values, unreadable };
}
