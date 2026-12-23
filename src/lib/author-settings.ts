/**
 * Settings an author already wrote into a diagram.
 *
 * Applying a theme replaces theme settings only. A title, a layout engine, an
 * edge curve or `sequence.mirrorActors` belongs to the author and has to
 * survive. Mermaid reads those from YAML front matter and from
 * `%%{init: ...}%%` directives, so both are read here and merged in Mermaid's
 * own order: front matter first, then each directive.
 *
 * The readers cover the YAML and JSON subset that Mermaid config uses. They
 * have no dependencies and never throw: a block that cannot be read is
 * reported through `unreadable` so the UI can say that its settings are lost.
 */

export type SettingValue =
  string | number | boolean | null | SettingValue[] | { [key: string]: SettingValue };
export type SettingMap = { [key: string]: SettingValue };

export interface AuthorSettings {
  /** Front matter outside `config`, line for line: title, displayMode and so on. */
  frontmatter: string[];
  /** Config that is not a theme setting. */
  config: SettingMap;
  /** Theme settings that the applied theme replaces, by config path. */
  replaced: string[];
  /** A front matter or init block exists but could not be read. */
  unreadable: boolean;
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
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_DEPTH = 12;

const FRONTMATTER = /^---[^\S\n]*\n([\s\S]*?\n)??---[^\S\n]*(?:\n|$)/;
const INIT_DIRECTIVE =
  /%%[^\S\n]*\{\s*(?:init|initialize)\s*:\s*([\s\S]*?)\}\s*%%[^\S\n]*(?:\n|$)?/g;
const FRONTMATTER_NOTE = "# Mermaid v10.5+ preferred format";

export function isSettingMap(value: SettingValue | undefined): value is SettingMap {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Merge nested maps. Later values win, as they do in Mermaid. */
export function mergeSettings(base: SettingMap, next: SettingMap): SettingMap {
  const merged: SettingMap = { ...base };
  for (const [key, value] of Object.entries(next)) {
    const current = merged[key];
    merged[key] =
      isSettingMap(current) && isSettingMap(value) ? mergeSettings(current, value) : value;
  }
  return merged;
}

function parseScalar(raw: string): SettingValue {
  const text = raw.trim();
  if (text === "" || text === "~" || text === "null") return null;
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(text)) return Number(text);
  return text;
}

/** Read `{...}`, `[...]`, quoted and plain values. Covers JSON, JSON5-style and YAML flow. */
class FlowReader {
  private index = 0;

  constructor(private readonly text: string) {}

  readAll(): SettingValue {
    const value = this.value(0);
    this.space();
    if (this.index < this.text.length) throw new Error("Unexpected text after value");
    return value;
  }

  private space(): void {
    while (this.index < this.text.length && /\s/.test(this.text[this.index])) this.index++;
  }

  private value(depth: number): SettingValue {
    if (depth > MAX_DEPTH) throw new Error("Config is nested too deeply");
    this.space();
    const char = this.text[this.index];
    if (char === "{") return this.map(depth);
    if (char === "[") return this.list(depth);
    if (char === '"' || char === "'") return this.quoted(char);
    return this.plain(/[,}\]\n]/);
  }

  private map(depth: number): SettingMap {
    const result: SettingMap = {};
    this.index++;
    for (;;) {
      this.space();
      if (this.index >= this.text.length) throw new Error("Unclosed map");
      if (this.text[this.index] === "}") {
        this.index++;
        return result;
      }
      const char = this.text[this.index];
      const key =
        char === '"' || char === "'" ? this.quoted(char) : String(this.plain(/[:,}\]\n]/));
      this.space();
      if (this.text[this.index] !== ":") throw new Error("Expected a colon");
      this.index++;
      const value = this.value(depth + 1);
      if (!UNSAFE_KEYS.has(key)) result[key] = value;
      this.comma("}");
    }
  }

  private list(depth: number): SettingValue[] {
    const result: SettingValue[] = [];
    this.index++;
    for (;;) {
      this.space();
      if (this.index >= this.text.length) throw new Error("Unclosed list");
      if (this.text[this.index] === "]") {
        this.index++;
        return result;
      }
      result.push(this.value(depth + 1));
      this.comma("]");
    }
  }

  private comma(close: string): void {
    this.space();
    if (this.text[this.index] === ",") this.index++;
    else if (this.text[this.index] !== close) throw new Error("Expected a comma");
  }

  private quoted(quote: string): string {
    let result = "";
    for (this.index++; this.index < this.text.length; this.index++) {
      const char = this.text[this.index];
      if (char === quote) {
        // YAML writes a single quote inside single quotes as two.
        if (quote === "'" && this.text[this.index + 1] === "'") {
          result += "'";
          this.index++;
          continue;
        }
        this.index++;
        return result;
      }
      if (char === "\\" && quote === '"') {
        const escape = this.text[++this.index];
        if (escape === "u") {
          result += String.fromCharCode(
            parseInt(this.text.slice(this.index + 1, this.index + 5), 16)
          );
          this.index += 4;
        } else result += { n: "\n", t: "\t", r: "\r" }[escape] ?? escape;
        continue;
      }
      result += char;
    }
    throw new Error("Unclosed string");
  }

  private plain(stop: RegExp): SettingValue {
    const start = this.index;
    while (this.index < this.text.length && !stop.test(this.text[this.index])) this.index++;
    return parseScalar(this.text.slice(start, this.index));
  }
}

const indentOf = (line: string): number => line.length - line.trimStart().length;
const isBlank = (line: string): boolean => /^\s*(?:#.*)?$/.test(line);

/** Split `key: value`, honoring quotes around the key. */
function splitEntry(line: string): { key: string; value: string } | null {
  const match =
    /^\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^']|'')*)'|([^\s#"'[{][^#]*?))\s*:(?:\s+([\s\S]*))?$/.exec(
      line
    );
  if (!match) return null;
  return { key: (match[1] ?? match[2] ?? match[3]).trim(), value: match[4] ?? "" };
}

function stripComment(value: string): string {
  let quote = "";
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (quote) {
      if (char === "\\" && quote === '"') i++;
      else if (char === quote) quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "#" && (i === 0 || /\s/.test(value[i - 1]))) return value.slice(0, i);
  }
  return value;
}

/** Read the YAML block at `state.index` whose lines sit at `indent` or deeper. */
function readBlock(
  lines: string[],
  state: { index: number },
  indent: number,
  depth: number
): SettingValue {
  if (depth > MAX_DEPTH) throw new Error("Config is nested too deeply");
  const map: SettingMap = {};
  const list: SettingValue[] = [];
  let isList = false;

  while (state.index < lines.length) {
    const line = lines[state.index];
    if (isBlank(line)) {
      state.index++;
      continue;
    }
    if (/^\s*\t/.test(line)) throw new Error("Tabs cannot indent YAML");
    const lineIndent = indentOf(line);
    if (lineIndent < indent) break;
    if (lineIndent > indent) throw new Error("Unexpected indentation");

    if (/^-(?:\s|$)/.test(line.trimStart())) {
      isList = true;
      state.index++;
      list.push(readInline(stripComment(line.trimStart().slice(1)), lines, state));
      continue;
    }
    if (isList) break;

    const entry = splitEntry(line);
    if (!entry) throw new Error("Expected a key");
    state.index++;
    const inline = stripComment(entry.value).trim();
    let value: SettingValue;
    if (/^[|>][-+]?$/.test(inline)) {
      value = readBlockText(lines, state, indent, inline[0] === "|");
    } else if (inline) {
      value = readInline(inline, lines, state);
    } else {
      let next = state.index;
      while (next < lines.length && isBlank(lines[next])) next++;
      const nextIndent = next < lines.length ? indentOf(lines[next]) : -1;
      const listAtKey = nextIndent === indent && /^\s*-(?:\s|$)/.test(lines[next] ?? "");
      value =
        nextIndent > indent || listAtKey ? readBlock(lines, state, nextIndent, depth + 1) : null;
    }
    if (!UNSAFE_KEYS.has(entry.key)) map[entry.key] = value;
  }
  return isList ? list : map;
}

/** A flow collection may continue on later lines until its brackets close. */
function readInline(first: string, lines: string[], state: { index: number }): SettingValue {
  let text = first.trim();
  if (!/^[[{"']/.test(text)) {
    // Config has no lists of maps. Refuse one rather than flatten it to text.
    if (/^-/.test(lines[state.index - 1]?.trimStart() ?? "") && splitEntry(text)) {
      throw new Error("Lists of maps are not supported");
    }
    return parseScalar(text);
  }
  for (;;) {
    try {
      return new FlowReader(text).readAll();
    } catch (error) {
      if (!/^[[{]/.test(text) || state.index >= lines.length) throw error;
      text += `\n${stripComment(lines[state.index++])}`;
    }
  }
}

function readBlockText(
  lines: string[],
  state: { index: number },
  indent: number,
  keepBreaks: boolean
): string {
  const text: string[] = [];
  while (state.index < lines.length) {
    const line = lines[state.index];
    if (line.trim() && indentOf(line) <= indent) break;
    text.push(line.trim());
    state.index++;
  }
  return text.join(keepBreaks ? "\n" : " ").trim();
}

/** Drop theme settings, noting which ones went. */
function withoutThemeSettings(config: SettingMap, replaced: string[]): SettingMap {
  const kept: SettingMap = {};
  for (const [key, value] of Object.entries(config)) {
    if (HOST_KEYS.has(key)) continue;
    if (THEME_KEYS.has(key)) {
      replaced.push(key);
      continue;
    }
    if (!isSettingMap(value)) {
      kept[key] = value;
      continue;
    }
    const scoped: SettingMap = {};
    for (const [scopedKey, scopedValue] of Object.entries(value)) {
      if (SCOPED_THEME_KEYS.has(scopedKey)) replaced.push(`${key}.${scopedKey}`);
      else scoped[scopedKey] = scopedValue;
    }
    if (Object.keys(scoped).length > 0) kept[key] = scoped;
  }
  return kept;
}

function readFrontmatter(block: string): { lines: string[]; config: SettingMap; failed: boolean } {
  const lines = block.replace(/\n$/, "").split("\n");
  const kept: string[] = [];
  const configLines: string[] = [];
  let target = kept;
  for (const line of lines) {
    if (line.startsWith(FRONTMATTER_NOTE)) continue;
    // Entries start in the first column. Nested lines follow the entry they belong to.
    if (/^\S/.test(line) && !line.startsWith("#")) {
      target = splitEntry(line)?.key === "config" ? configLines : kept;
    }
    target.push(line);
  }
  while (kept.length > 0 && !kept[kept.length - 1].trim()) kept.pop();
  if (configLines.length === 0) return { lines: kept, config: {}, failed: false };
  try {
    const parsed = readBlock(configLines, { index: 0 }, 0, 0);
    const config = isSettingMap(parsed) ? parsed.config : null;
    return { lines: kept, config: isSettingMap(config) ? config : {}, failed: false };
  } catch {
    return { lines: kept, config: {}, failed: true };
  }
}

const METADATA_LINE =
  /^%% (?:Theme|Theme ID|Theme Version|Created with|Tool URL|Tool Version|Theme Created|Theme Updated|Brand source): /;
const METADATA_MARKER = "%% Created with: Mermaid Theme Builder";
const BADGE_LINE =
  /^\s*(?:(?:MTB_ATTR|_mtb_attr)\s*[([]|classDef mtb_watermark\b|class MTB_ATTR\b|(?:style|click) (?:MTB_ATTR|_mtb_attr)\b)/;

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
    if (!BADGE_LINE.test(lines[i])) kept.push(lines[i]);
  }
  return kept.join("\n");
}

/** Separate a diagram from the settings around it. */
export function readDiagramSource(code: string): DiagramSource {
  const text = code.replace(/\r\n?/g, "\n").trimStart();
  const settings: AuthorSettings = {
    frontmatter: [],
    config: {},
    replaced: [],
    unreadable: false,
  };
  let config: SettingMap = {};
  let rest = text;

  const frontmatter = FRONTMATTER.exec(text);
  if (frontmatter) {
    const parsed = readFrontmatter(frontmatter[1] ?? "");
    settings.frontmatter = parsed.lines;
    settings.unreadable = parsed.failed;
    config = parsed.config;
    rest = text.slice(frontmatter[0].length);
  }

  rest = rest.replace(INIT_DIRECTIVE, (_directive, payload: string) => {
    try {
      const parsed = new FlowReader(payload).readAll();
      if (!isSettingMap(parsed)) throw new Error("Expected a map");
      config = mergeSettings(config, parsed);
    } catch {
      settings.unreadable = true;
    }
    return "";
  });

  settings.config = withoutThemeSettings(config, settings.replaced);
  return { settings, body: withoutBuilderLines(rest).trimStart() };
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
    const removed = REMOVED_IN_13[key];
    if (!removed || !isSettingMap(value)) {
      kept[key] = value;
      continue;
    }
    const entries = Object.entries(value).filter(([name]) => !removed.includes(name));
    if (entries.length > 0) kept[key] = Object.fromEntries(entries);
  }
  return kept;
}

/** JSON for an init directive. `%%` inside a value would end the directive early. */
export function settingToJson(value: SettingValue): string {
  return JSON.stringify(value).replaceAll("%%", "\\u0025\\u0025");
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

/** The same diagram without its theme. Settings that cannot be read are left as they are. */
export function removeThemeSettings(code: string): string {
  const { settings, body } = readDiagramSource(code);
  if (settings.unreadable) return code;
  const frontmatter = [...settings.frontmatter];
  if (Object.keys(settings.config).length > 0) {
    frontmatter.push("config:", ...settingsToYaml(settings.config, 2));
  }
  return frontmatter.length > 0 ? `---\n${frontmatter.join("\n")}\n---\n${body}` : body;
}
