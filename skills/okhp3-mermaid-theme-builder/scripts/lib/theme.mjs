/** How the skill turns a theme into app export options, and reads a theme back. */

import { readFileSync } from "node:fs";
import { UsageError } from "./cli.mjs";
import {
  bpmnPluginNote,
  bpmnPluginWord,
  BUILTIN_PALETTES,
  completeThemeToPalette,
  createGovernanceProfile,
  detectDiagram,
  frontmatterEnd,
  generateThemedCode,
  getCopyFormat,
  getHost,
  getRendererDefaultOutputFormat,
  KNOWN_COLOR_KEYS,
  paletteToCompleteTheme,
  parseThemeImport,
  readDiagramSource,
  readMermaidVersion,
  RENDERER_PROFILES,
} from "./theme-core.mjs";

const METADATA = /^%% Created with: Mermaid Theme Builder/m;
// Hex, a CSS color function or a name. Mermaid draws all of these.
const COLOR =
  /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:(?:rgb|hsl)a?|hwb|(?:ok)?(?:lab|lch)|color)\([\d\s.,%/a-z+-]+\)|[a-z]+)$/i;
const BADGE = /^\s*(?:MTB_ATTR|_mtb_attr)\s*[([]/m;

const spelling = (name) => name.toLowerCase().replace(/[\s_-]+/g, "-");

/** A built-in palette by its id or by the name that the app shows, in any case. */
export function builtinTheme(name) {
  const wanted = spelling(String(name).trim());
  const palette = BUILTIN_PALETTES.find(
    (entry) => entry.id === wanted || spelling(entry.name) === wanted
  );
  return palette ? paletteToCompleteTheme(palette) : null;
}

/** The theme that a palette or a theme file names. An exact id wins over a file, a file over a name. */
export function loadTheme(source) {
  if (BUILTIN_PALETTES.some(({ id }) => id === source)) return builtinTheme(source);
  let text;
  try {
    text = readFileSync(source, "utf8").replace(/^\uFEFF/, "");
  } catch {
    const builtin = builtinTheme(source);
    if (builtin) return builtin;
    const ids = BUILTIN_PALETTES.map(({ id }) => id).join(", ");
    throw new UsageError(
      'theme: "' + source + '" is not a palette id or a readable file. The palettes are: ' + ids
    );
  }
  const parsed = parseThemeImport(text);
  if (!parsed.ok) throw new UsageError("theme: " + parsed.error);
  if (parsed.themes.length !== 1) {
    throw new UsageError(
      "theme: the file holds " + parsed.themes.length + " themes. Export a single theme."
    );
  }
  const [theme] = parsed.themes;
  const invalid = new Set(parsed.diagnostics?.invalidValues?.map(({ key }) => key));
  for (const { key, value } of theme.colors) {
    if (value && KNOWN_COLOR_KEYS.has(key) && key !== "fontFamily" && !COLOR.test(value))
      invalid.add(key);
  }
  if (invalid.size > 0) {
    throw new UsageError("theme: invalid color value for " + [...invalid].join(", "));
  }
  return theme;
}

/** The renderer to write for: the one named, or else the one the theme records. */
export function hostProfile(theme, renderer, hostVersion) {
  const named = RENDERER_PROFILES.find(({ id }) => id === renderer);
  if (renderer && !named) {
    const ids = RENDERER_PROFILES.map(({ id }) => id).join(", ");
    throw new UsageError('Unknown renderer "' + renderer + '". Use one of: ' + ids);
  }
  const host = getHost({ rendererTarget: named?.id ?? theme.rendererTarget, hostVersion });
  if (hostVersion !== undefined && !readMermaidVersion(hostVersion))
    throw new UsageError("The Mermaid version needs all three numbers, such as 12.1.0");
  if (hostVersion !== undefined && !host?.versionVaries) {
    const ids = RENDERER_PROFILES.filter((profile) => profile.versionVaries).map(({ id }) => id);
    throw new UsageError("A Mermaid version can be given only for: " + ids.join(", "));
  }
  return host;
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

/**
 * What the app says a diagram is. The family registry leaves out `process-map` and the older
 * `bpmn-beta`, because only the BPMN for Mermaid plugin draws them, so their word is the family.
 */
export function identifyDiagram(code) {
  const found = detectDiagram(code);
  const word = bpmnPluginWord(code);
  if (!word) return found;
  // Without a family, the first warning asks for a valid diagram, and this is one.
  const others = found.family === "unknown" ? found.warnings.slice(1) : found.warnings;
  return {
    family: word,
    label: word,
    capability: null,
    bpmnPlugin: word,
    warnings: [bpmnPluginNote(word), ...others],
  };
}

// A theme file can hold anything under these three keys.
function advancedConfig(config = {}) {
  const safe = {};
  for (const key of ["htmlLabels", "deterministicIds"]) {
    if (typeof config[key] === "boolean") safe[key] = config[key];
  }
  const seed = config.deterministicIDSeed;
  if (typeof seed === "string") safe.deterministicIDSeed = seed;
  return safe;
}

function hasSettings(code) {
  const { config, replaced } = readDiagramSource(code).settings;
  return Object.keys({ ...config, ...replaced }).length > 0;
}

/** The options the app would use to export `source` with `theme`. */
export function exportOptions(theme, family, { renderer, hostVersion, source = "" } = {}) {
  const profile = hostProfile(theme, renderer, hostVersion);
  const rendererTarget = profile?.id;
  let outputFormat = theme.outputFormatOverridden
    ? theme.outputFormat
    : getRendererDefaultOutputFormat(rendererTarget);
  // Keep the format the diagram already uses.
  if (hasSettings(source.slice(0, frontmatterEnd(source)))) outputFormat = "frontmatter";
  else if (hasSettings(source)) outputFormat = "init-directive";
  if (profile) outputFormat = getCopyFormat(profile, outputFormat);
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
    hostVersion,
    outputFormat,
    // Refresh what an earlier export added. Never add it to a diagram that lacks it.
    includeMetaComments: METADATA.test(source),
    includeBadge: BADGE.test(source),
  };
}

export function themedCode(source, theme, settings) {
  const { family, bpmnPlugin } = identifyDiagram(source);
  const options = exportOptions(theme, family, { ...settings, source });
  // The header that Apply offers: the plugin draws one look and needs Mermaid 13, on any host.
  if (bpmnPlugin)
    Object.assign(options, {
      diagramFamily: "unknown",
      configTarget: "mermaid-13",
      look: "classic",
    });
  return generateThemedCode(source, options);
}

function flatten(value, path, into) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) flatten(child, `${path}.${key}`, into);
  } else into.set(path, value);
}

/** The theme settings a diagram carries, by path, merged in Mermaid's order. */
export function readThemeSettings(code) {
  const { replaced, unreadable } = readDiagramSource(code).settings;
  const values = new Map();
  for (const [path, value] of Object.entries(replaced)) flatten(value, path, values);
  return { values, unreadable };
}
