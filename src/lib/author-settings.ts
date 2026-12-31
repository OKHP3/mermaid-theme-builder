/**
 * Settings an author already wrote into a diagram.
 *
 * Applying a theme replaces theme settings only. A title, a layout engine, an
 * edge curve or `sequence.mirrorActors` belongs to the author and has to
 * survive. Mermaid reads those from YAML front matter and from
 * `%%{init: ...}%%` directives, so both are read here and merged in Mermaid's
 * own order: front matter first, then each directive.
 *
 * Nothing here throws. A block that cannot be read is reported through
 * `unreadable` so the UI can say that its settings are lost.
 */

import { embeddedBlocks } from "./embedded-blocks";
import {
  readDirectiveJson,
  readYamlEntry,
  yamlKeyLength,
  type SettingMap,
  type SettingValue,
} from "./settings-reader";

export type { SettingMap, SettingValue } from "./settings-reader";

export interface AuthorSettings {
  /** Front matter outside `config`, line for line: title, displayMode and so on. */
  frontmatter: string[];
  /** Config that is not a theme setting. */
  config: SettingMap;
  /** Theme settings that the applied theme replaces, by config path. */
  replaced: SettingMap;
  /** A front matter or init block exists but could not be read. */
  unreadable: boolean;
  /** An unparsed inline root cannot be combined with a second YAML mapping. */
  unparsedRoot?: boolean;
  /** A marked export from a Builder release that forced Dagre on every family. */
  legacyLayout?: boolean;
}

export interface DiagramSource {
  settings: AuthorSettings;
  /** The diagram without front matter, init directives and Builder-owned lines. */
  body: string;
}

/** Root config that a theme owns. Everything else belongs to the author. */
const THEME_KEYS = new Set([
  "theme",
  "themeVariables",
  "themeCSS",
  "look",
  "handDrawn",
  "darkMode",
  "fontFamily",
]);
/** Mermaid 13 lets one diagram type override the global theme, so these go too. */
const SCOPED_THEME_KEYS = new Set(["theme", "themeVariables", "look", "handDrawn"]);
/** Only the page that hosts a diagram can set these. Mermaid ignores them in diagram text. */
const HOST_KEYS = new Set([
  "secure",
  "securityLevel",
  "startOnLoad",
  "maxTextSize",
  "maxEdges",
  "suppressErrorRendering",
  "dompurifyConfig",
]);

const FRONTMATTER_NOTE = "# Mermaid v10.5+ preferred format";

export function isSettingMap(value: SettingValue | undefined): value is SettingMap {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Merge nested maps the way Mermaid does: later values win, lists add up, null is skipped. */
export function mergeSettings(base: SettingMap, next: SettingMap): SettingMap {
  const merged: SettingMap = { ...base };
  for (const [key, value] of Object.entries(next)) {
    if (value === null) continue;
    const current = merged[key];
    if (isSettingMap(current) && isSettingMap(value)) merged[key] = mergeSettings(current, value);
    else if (Array.isArray(current) && Array.isArray(value)) {
      merged[key] = [...new Set([...current, ...value])];
    } else merged[key] = value;
  }
  return merged;
}

const FENCE = /^---\s*$/;
/** A blank line, a comment, or a directive that fills its line. Front matter may follow these. */
const BEFORE_FENCE = /^\s*(?:%%(?!\{).*|%%\{(?:(?!\}%%).)*\}%%\s*)?$/;

/** The row of the fence that opens front matter, or -1. */
function openingFence(lines: string[]): number {
  const row = lines.findIndex((line) => !BEFORE_FENCE.test(line));
  return row >= 0 && FENCE.test(lines[row].trimStart()) ? row : -1;
}

/** Separate front matter from the text around it, where Mermaid would find it. */
function splitFrontmatter(text: string): { block: string[]; before: string; after: string } {
  const lines = text.split("\n");
  const open = openingFence(lines);
  const indent = /^\s*/.exec(lines[open] ?? "")![0];
  const fenceAfter = (start: number) =>
    lines.findIndex(
      (line, row) => row > start && line.startsWith(indent) && FENCE.test(line.slice(indent.length))
    );
  // A second fence with nothing above it only marks a YAML document when another one follows.
  const second = fenceAfter(open);
  const isMarker = second > open && lines.slice(open + 1, second).every((line) => !line.trim());
  const third = isMarker ? fenceAfter(second) : -1;
  const first = third < 0 ? open : second;
  const close = third < 0 ? second : third;
  if (open < 0 || close < 0) return { block: [], before: "", after: text };
  return {
    block: lines
      .slice(first + 1, close)
      .map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line)),
    before: lines.slice(0, open).join("\n") + (open > 0 ? "\n" : ""),
    after: lines.slice(close + 1).join("\n"),
  };
}

/** Where the text after the front matter starts. */
export function frontmatterEnd(code: string): number {
  return code.length - splitFrontmatter(code).after.length;
}

const CONFIG_KEY = /^(["']?)config\1\s*:(?=\s|$)/;

function readFrontmatter(block: string[]): {
  lines: string[];
  config: SettingMap;
  isReadable: boolean;
  unparsedRoot?: boolean;
} {
  const lines = block.filter((line) => !line.startsWith(FRONTMATTER_NOTE));
  const start = lines.findIndex((line) => !/^\s*(?:#.*)?$/.test(line));
  if (lines[start]?.trimStart().startsWith("{")) {
    // A YAML flow map occupies the entire root. Appending a second config below it is invalid.
    try {
      const root = ["root: " + lines[start].trimStart(), ...lines.slice(start + 1)];
      const { value, end } = readYamlEntry(root, 0);
      if (isSettingMap(value) && root.slice(end).every((line) => /^\s*(?:#.*)?$/.test(line))) {
        const { config, ...other } = value;
        if (config === undefined || isSettingMap(config)) {
          return {
            lines: [...lines.slice(0, start), ...settingsToYaml(other, 0), ...root.slice(end)],
            config: config ?? {},
            isReadable: true,
          };
        }
      }
    } catch {
      // Leave unsupported maps intact so the caller can protect the original.
    }
    return { lines, config: {}, isReadable: false, unparsedRoot: true };
  }
  let config: SettingMap = {};
  let isReadable = true;
  let found = 0;
  for (let row; (row = lines.findIndex((line) => CONFIG_KEY.test(line))) >= 0;) {
    // An unreadable config ends where the next entry starts.
    let end = lines.findIndex((line, i) => i > row && /^\S/.test(line) && yamlKeyLength(line) > 0);
    if (end < 0) end = lines.length;
    try {
      const entry = readYamlEntry(lines, row);
      if (isSettingMap(entry.value)) config = entry.value;
      end = entry.end;
    } catch {
      isReadable = false;
    }
    lines.splice(row, end - row);
    // Mermaid refuses a second one.
    if (++found > 1) isReadable = false;
  }
  while (lines.length > 0 && !lines[lines.length - 1].trim()) lines.pop();
  return { lines, config, isReadable };
}

const DIRECTIVE = /%%\{\s*(\w+)\s*:?\s*/y;
const REST_OF_LINE = /[^\S\n]*(?:\n|$)/y;

/** Where the diagrams inside this one start and end. */
function innerRanges(text: string): [start: number, end: number][] {
  if (!/\bmermaid\s/.test(text)) return [];
  const lines = text.split("\n");
  const starts = [0];
  for (const line of lines) starts.push(starts[starts.length - 1] + line.length + 1);
  return embeddedBlocks(lines).map(({ open, close }) => [starts[open + 1], starts[close]]);
}

/**
 * Cut out the init directives. Mermaid reads them anywhere in the text, even inside a comment. One
 * in a diagram inside this one stays there, because Mermaid applies it to that diagram only.
 */
function takeDirectives(text: string): { body: string; payloads: string[]; isClosed: boolean } {
  const inner = innerRanges(text);
  const payloads: string[] = [];
  let body = "";
  let copied = 0;
  // True while nothing on the current line was kept.
  let isLineEmpty = true;
  for (let at = 0, open; (open = text.indexOf("%%{", at)) >= 0;) {
    const block = inner.find(([start, end]) => open >= start && open < end);
    if (block) {
      at = block[1];
      continue;
    }
    const close = text.indexOf("}%%", open + 3);
    if (close < 0) {
      const isClosed = !/%%\{\s*init(?:ialize)?\b/.test(text.slice(open));
      return { body: body + text.slice(copied), payloads, isClosed };
    }
    DIRECTIVE.lastIndex = open;
    const [opening, name] = DIRECTIVE.exec(text) ?? [];
    at = name ? close + 3 : open + 3;
    if (opening === undefined || (name !== "init" && name !== "initialize")) continue;
    payloads.push(text.slice(open + opening.length, close).trim());

    let before = text.slice(copied, open);
    const lineStart = before.lastIndexOf("\n") + 1;
    const line = before.slice(lineStart);
    isLineEmpty = (isLineEmpty || lineStart > 0) && !line.trim();
    REST_OF_LINE.lastIndex = at;
    const rest = REST_OF_LINE.exec(text);
    if (isLineEmpty && rest) {
      before = before.slice(0, lineStart);
      at += rest[0].length;
    }
    body += before;
    copied = at;
  }
  return { body: body + text.slice(copied), payloads, isClosed: true };
}

/** Drop theme settings, noting which ones went. */
function withoutThemeSettings(config: SettingMap, replaced: SettingMap): SettingMap {
  const kept: SettingMap = {};
  for (const [key, value] of Object.entries(config)) {
    if (HOST_KEYS.has(key)) continue;
    if (THEME_KEYS.has(key)) {
      replaced[key] = value;
      continue;
    }
    if (!isSettingMap(value)) {
      kept[key] = value;
      continue;
    }
    const scoped: SettingMap = {};
    for (const [scopedKey, scopedValue] of Object.entries(value)) {
      if (SCOPED_THEME_KEYS.has(scopedKey)) replaced[`${key}.${scopedKey}`] = scopedValue;
      else scoped[scopedKey] = scopedValue;
    }
    if (Object.keys(scoped).length > 0) kept[key] = scoped;
  }
  return kept;
}

const METADATA_LINE =
  /^%% (?:Theme|Theme ID|Theme Version|Created with|Tool URL|Tool Version|Theme Created|Theme Updated|Brand source): /;
const METADATA_MARKER = "%% Created with: Mermaid Theme Builder";
export const BUILDER_BADGE_STYLE =
  "fill:none,stroke:#888,stroke-width:1px,color:#888,font-size:10px";
const BADGE_LINK = '"https://overkillhill.com/projects/mermaid-theme-builder/" _blank';

/** Match complete Builder badge blocks, including those from older exports. */
function builderBadgeLength(lines: string[], row: number): number {
  const label = lines[row].trim();
  const badge = /^MTB_ATTR(_[1-9]\d*)?\(\["Styled with .* via Mermaid Theme Builder"\]\)$/.exec(
    label
  );
  const legacyBadge = /^_mtb_attr\["Themed with Mermaid Theme Builder · .*"\]$/.test(label);
  if (!badge && !legacyBadge) return 0;
  const style = lines[row + 1]?.trim() ?? "";
  const next = lines[row + 2]?.trim() ?? "";
  if (badge) {
    const suffix = badge[1] ?? "";
    const node = `MTB_ATTR${suffix}`;
    const className = `mtb_watermark${suffix}`;
    if (
      style !== `classDef ${className} ${BUILDER_BADGE_STYLE}` ||
      next !== `class ${node} ${className}`
    )
      return 0;
    const click = lines[row + 3]?.trim() ?? "";
    if (click === `click ${node} ${BADGE_LINK}`) return 4;
    // Older exports added a badge with no click handler outside flowcharts.
    return !suffix && !/^click\b/.test(click) ? 3 : 0;
  }
  if (
    style.startsWith("style _mtb_attr fill:") &&
    style.includes(",stroke:") &&
    style.includes(",color:") &&
    style.endsWith(",font-size:9px,opacity:0.7")
  ) {
    if (next === `click _mtb_attr href ${BADGE_LINK}`) return 3;
    return /^click\b/.test(next) ? 0 : 2;
  }
  return 0;
}

/**
 * Remove lines that an earlier export added, so a diagram can be themed again
 * without collecting old metadata. A comment that only looks like metadata is
 * kept: the block has to carry the Builder's own marker.
 */
function withoutBuilderLines(body: string): string {
  const lines = body.split("\n");
  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (METADATA_LINE.test(lines[i])) {
      let end = i;
      while (end < lines.length && METADATA_LINE.test(lines[end])) end++;
      const block = lines.slice(i, end);
      if (!block.some((line) => line.startsWith(METADATA_MARKER))) kept.push(...block);
      i = end - 1;
      continue;
    }
    const badgeLength = builderBadgeLength(lines, i);
    if (badgeLength > 0) i += badgeLength - 1;
    else kept.push(lines[i]);
  }
  return kept.join("\n");
}

/** Separate a diagram from the settings around it. */
export function readDiagramSource(code: string): DiagramSource {
  const text = code.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const { block, before, after } = splitFrontmatter(text);
  const frontmatter = readFrontmatter(block);
  const { body, payloads, isClosed } = takeDirectives(before + after);

  let { config, isReadable } = frontmatter;
  for (const payload of payloads) {
    if (!payload) continue;
    try {
      const parsed = readDirectiveJson(payload);
      if (isSettingMap(parsed)) config = mergeSettings(config, parsed);
      else isReadable = false;
    } catch {
      isReadable = false;
    }
  }
  // Mermaid does not read a block that is never closed, or a second one.
  const hasStrayBlock = openingFence(body.split("\n")) >= 0;

  const replaced: SettingMap = {};
  return {
    settings: {
      frontmatter: frontmatter.lines,
      ...(frontmatter.unparsedRoot && { unparsedRoot: true }),
      config: withoutThemeSettings(config, replaced),
      replaced,
      ...(body.includes(METADATA_MARKER) &&
        /^%% Tool Version: 0\.(?:[0-9]|1[0-2])\.\d+\s*$/m.test(body) && { legacyLayout: true }),
      unreadable: !isReadable || !isClosed || hasStrayBlock,
    },
    body: withoutBuilderLines(body).trimStart(),
  };
}

/** Settings that Mermaid 13 no longer reads, by section. `*` stands for the root. */
const REMOVED_IN_13: Record<string, string[]> = {
  "*": ["htmlLabels"],
  flowchart: ["htmlLabels"],
  class: ["htmlLabels"],
  journey: ["sectionFills"],
  timeline: ["sectionFills"],
  // Mermaid 13 has no fcose layout, so there is nothing to randomize.
  architecture: ["randomize"],
};

/** Leave out settings that would only cause a warning on a Mermaid 13 page. */
export function withoutSettingsRemovedIn13(config: SettingMap): SettingMap {
  const kept: SettingMap = {};
  for (const [key, value] of Object.entries(config)) {
    if (REMOVED_IN_13["*"].includes(key)) continue;
    const removed = Object.hasOwn(REMOVED_IN_13, key) ? REMOVED_IN_13[key] : undefined;
    if (!removed || !isSettingMap(value)) {
      kept[key] = value;
      continue;
    }
    const entries = Object.entries(value).filter(([name]) => !removed.includes(name));
    if (entries.length > 0) kept[key] = Object.fromEntries(entries);
  }
  return kept;
}

/**
 * JSON for an init directive. `%%` inside a value would end the directive early,
 * and Mermaid reads a bare `'` as the end of a string.
 */
export function settingToJson(value: SettingValue): string {
  return JSON.stringify(value).replaceAll("%%", "\\u0025\\u0025").replaceAll("'", "\\u0027");
}

const PLAIN_YAML = /^[A-Za-z][\w.-]*$/;
const YAML_WORDS = /^(?:true|false|null|yes|no|on|off|y|n)$/i;

function yamlScalar(value: SettingValue): string {
  if (typeof value === "string" && PLAIN_YAML.test(value) && !YAML_WORDS.test(value)) return value;
  return settingToJson(value);
}

/** YAML lines for a config map, nested by two spaces. */
export function settingsToYaml(settings: SettingMap, indent: number): string[] {
  const pad = " ".repeat(indent);
  return Object.entries(settings).flatMap(([key, value]) => {
    const name = yamlScalar(key);
    if (isSettingMap(value) && Object.keys(value).length > 0) {
      return [`${pad}${name}:`, ...settingsToYaml(value, indent + 2)];
    }
    return [`${pad}${name}: ${yamlScalar(value)}`];
  });
}
