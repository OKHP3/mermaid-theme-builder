import type { ThemeColor, Palette } from "./palettes";
import { COLOR_LABELS, PALETTE_TOOL_VERSION } from "./palettes";
import { frontmatterEnd, isSettingMap, readDiagramSource } from "./author-settings";

export interface ExtractedClassDef {
  name: string;
  fill?: string;
  stroke?: string;
  color?: string;
  strokeWidth?: string;
}

export type ExtractionSource = "frontmatter" | "init-directive" | "none";

export interface ExtractedTheme {
  themeName?: string;
  themeVariables: Record<string, string>;
  classDefs: ExtractedClassDef[];
  sourceFormat: ExtractionSource;
}

/**
 * Quote bare words and drop trailing commas. Mermaid refuses a directive like that, but it still
 * shows which theme was meant.
 */
function repairDirectives(code: string): string {
  return code.replace(/%%\{\s*init(?:ialize)?\s*:([\s\S]*?)\}\s*%%/g, (_directive, payload) => {
    const json = String(payload)
      .replace(/([{,]\s*)([A-Za-z_][\w-]*)(\s*:)/g, '$1"$2"$3')
      .replace(/(:\s*)(?!true\b|false\b|null\b)([A-Za-z#][\w#-]*)(?=\s*[,}])/g, '$1"$2"')
      .replace(/,(\s*[}\]])/g, "$1");
    return `%%{init:${json}}%%`;
  });
}

/**
 * Extract `classDef <name> <styles>` declarations.
 * Supports both `key:value,key:value` and `key=value` flowchart syntax.
 */
function parseClassDefs(code: string): ExtractedClassDef[] {
  const result: ExtractedClassDef[] = [];
  for (const [, names, styles] of code.matchAll(/^\s*classDef\s+([A-Za-z_][\w,-]*)\s+(.+)$/gm)) {
    const def: Omit<ExtractedClassDef, "name"> = {};
    for (const part of styles.trim().replace(/;$/, "").split(",")) {
      const kv = part.trim().match(/^([A-Za-z-]+)\s*[:=]\s*(.+)$/);
      if (!kv) continue;
      const key = kv[1].toLowerCase();
      const value = kv[2].trim();
      if (key === "fill") def.fill = value;
      else if (key === "stroke") def.stroke = value;
      else if (key === "color") def.color = value;
      else if (key === "stroke-width" || key === "strokewidth") def.strokeWidth = value;
    }
    for (const name of names.split(",")) {
      if (name && name !== "mtb_watermark") result.push({ name, ...def });
    }
  }
  return result;
}

/** The theme that Mermaid would apply. A directive wins over front matter. */
export function extractTheme(code: string): ExtractedTheme {
  let text = code;
  let { settings } = readDiagramSource(text);
  if (settings.unreadable) {
    text = repairDirectives(code);
    settings = readDiagramSource(text).settings;
  }
  const { theme, themeVariables: found, fontFamily } = settings.replaced;
  const themeVariables: Record<string, string> = {};
  for (const [key, value] of Object.entries(isSettingMap(found) ? found : {})) {
    const flat = key === "xyChart" && isSettingMap(value) ? value.plotColorPalette : value;
    if (typeof flat === "string" || typeof flat === "number")
      themeVariables[key] = `${flat}`.trim();
  }
  if (typeof fontFamily === "string") themeVariables.fontFamily = fontFamily;

  const isThemed = (part: string) =>
    Object.keys(readDiagramSource(part).settings.replaced).length > 0;
  let sourceFormat: ExtractionSource = "none";
  if (isThemed(text.slice(frontmatterEnd(text)))) sourceFormat = "init-directive";
  else if (isThemed(text)) sourceFormat = "frontmatter";

  return {
    themeName: typeof theme === "string" ? theme : undefined,
    themeVariables,
    classDefs: parseClassDefs(code),
    sourceFormat,
  };
}

/**
 * True iff the code contains anything worth extracting (themeVariables or classDefs).
 */
export function hasExtractableTheme(code: string): boolean {
  const e = extractTheme(code);
  return Object.keys(e.themeVariables).length > 0 || e.classDefs.length > 0;
}

const EXTRACTED_PALETTE_PREFIX = "extracted-";

export function isExtractedPaletteId(id: string): boolean {
  return id.startsWith(EXTRACTED_PALETTE_PREFIX);
}

export function makeExtractedPaletteId(): string {
  return `${EXTRACTED_PALETTE_PREFIX}${Date.now().toString(36)}`;
}

const FALLBACK_COLORS: Record<string, string> = {
  primaryColor: "#1f2937",
  primaryTextColor: "#ffffff",
  primaryBorderColor: "#6b7280",
  lineColor: "#6b7280",
  secondaryColor: "#374151",
  tertiaryColor: "#e5e7eb",
  background: "#ffffff",
  mainBkg: "#f3f4f6",
  nodeBorder: "#6b7280",
  clusterBkg: "#f9fafb",
  titleColor: "#111827",
  edgeLabelBackground: "#ffffff",
  fontFamily: "DM Sans, system-ui, sans-serif",
};

/**
 * Convert an extracted theme into a synthetic Palette so it slots into the
 * existing color-editor and theme-engine pipeline without special-casing.
 */
export function paletteFromExtracted(
  extracted: ExtractedTheme,
  label = "Extracted theme"
): Palette {
  const colors: ThemeColor[] = Object.entries(FALLBACK_COLORS).map(([key, fallback]) => ({
    key,
    label: COLOR_LABELS[key],
    value: extracted.themeVariables[key] ?? fallback,
  }));

  return {
    id: makeExtractedPaletteId(),
    name: label,
    description:
      "Theme extracted from a pasted diagram. Edit any color to refine, then save it as a named palette.",
    version: "0.0.0",
    colors,
    attribution: {
      enabledByDefault: true,
      label: `Themed with Mermaid Theme Builder · ${label}`,
      url: "https://overkillhill.com/projects/mermaid-theme-builder/",
      themeName: label,
      toolName: "Mermaid Theme Builder",
      toolVersion: PALETTE_TOOL_VERSION,
    },
  };
}
