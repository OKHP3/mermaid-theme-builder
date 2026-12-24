/**
 * Readers for the two places where a diagram can hold settings: YAML front
 * matter, and JSON in `%%{init: ...}%%` directives.
 *
 * Both accept what Mermaid 13 accepts and refuse what it refuses, so a setting
 * keeps its meaning on the way through. The YAML subset is maps, lists, flow
 * collections, and plain, quoted and block text over any number of lines. Tags,
 * anchors, aliases and repeated keys are refused.
 */

export type SettingValue =
  string | number | boolean | null | SettingValue[] | { [key: string]: SettingValue };
export type SettingMap = { [key: string]: SettingValue };

/** Mermaid would not read this text either. */
export class SettingsSyntaxError extends Error {}

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_DEPTH = 64;

const NUMBER = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
const RADIX_NUMBER = /^([-+]?)(0x[\da-fA-F]+|0o[0-7]+|0b[01]+)$/;
const BLOCK_TEXT = /^([|>][-+\d]*)\s*(?:\s#.*)?$/;
const ESCAPE = /\\(?:x([\da-fA-F]{2})|u([\da-fA-F]{4})|U([\da-fA-F]{8})|(.?))/gs;
const ESCAPES: Record<string, string> = {
  "0": "\0",
  a: "\x07",
  b: "\b",
  t: "\t",
  n: "\n",
  v: "\v",
  f: "\f",
  r: "\r",
  e: "\x1b",
  " ": " ",
  '"': '"',
  "/": "/",
  "\\": "\\",
  N: "\x85",
  _: "\xa0",
  L: "\u2028",
  P: "\u2029",
};

function checkDepth(depth: number): void {
  if (depth > MAX_DEPTH) throw new SettingsSyntaxError("Settings are nested too deeply");
}

/** Read the argument of an init directive. Mermaid lets single quotes stand in for double ones. */
export function readDirectiveJson(text: string): SettingValue {
  return safeCopy(JSON.parse(text.replaceAll("'", '"')) as SettingValue, 0);
}

function safeCopy(value: SettingValue, depth: number): SettingValue {
  if (typeof value !== "object" || value === null) return value;
  checkDepth(depth);
  if (Array.isArray(value)) return value.map((item) => safeCopy(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !UNSAFE_KEYS.has(key))
      .map(([key, child]) => [key, safeCopy(child, depth + 1)])
  );
}

/**
 * Read the YAML entry that starts at `lines[row]` in the first column. `end` is
 * the row after it. Comments in the first column belong to what follows them.
 */
export function readYamlEntry(
  lines: readonly string[],
  row: number
): { value: SettingValue; end: number } {
  const reader = new YamlReader(lines, row);
  const [, value] = reader.entry(0, 0);
  const next = reader.nextLine();
  if (next && next.indent > 0) throw new SettingsSyntaxError("Unexpected indentation");
  let end = reader.row;
  while (end > row + 1 && /^(?:#.*|\s*)$/.test(lines[end - 1])) end--;
  return { value, end };
}

const indentOf = (line: string): number => line.length - line.trimStart().length;
const isItem = (text: string): boolean => /^-(?:\s|$)/.test(text);

/** The length of `key:` at the start of `text`, or 0. A blank or the line's end follows the colon. */
export function yamlKeyLength(text: string): number {
  const quoted = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*')\s*:(?=\s|$)/.exec(text);
  if (quoted) return quoted[0].length;
  const colon = Math.max(0, text.search(/:(?:\s|$)/));
  const name = text.slice(0, colon).trimEnd();
  return name && !/^(?:[#,[\]{}&*!|>'"%@`]|[-?](?:\s|$))|\s#/.test(name) ? colon + 1 : 0;
}

function stripComment(text: string): string {
  let quote = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === "\\" && quote === '"') i++;
      else if (char === quote) quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "#" && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i);
  }
  return text;
}

function readScalar(raw: string): SettingValue {
  const text = raw.trim();
  if (/^(?:~|null|Null|NULL)?$/.test(text)) return null;
  if (/^(?:true|True|TRUE)$/.test(text)) return true;
  if (/^(?:false|False|FALSE)$/.test(text)) return false;
  if (NUMBER.test(text)) return Number(text);
  const radix = RADIX_NUMBER.exec(text);
  if (radix) return Number(radix[2]) * (radix[1] === "-" ? -1 : 1);
  if (/^[!&*@`]/.test(text)) throw new SettingsSyntaxError("Tags and anchors are not supported");
  return text;
}

/** One line break becomes a space. Each further one stays. */
function fold(text: string): string {
  return text.replace(/[ \t]*\n\s*/g, (gap) => "\n".repeat(gap.split("\n").length - 2) || " ");
}

function unescape(raw: string): string {
  return fold(raw.replace(/\\\n[ \t]*/g, "")).replace(ESCAPE, (_all, x, u, wide, letter) => {
    const hex = x ?? u ?? wide;
    const text = hex ? codePoint(parseInt(hex, 16)) : ESCAPES[letter];
    if (text === undefined) throw new SettingsSyntaxError("Unknown escape in a string");
    return text;
  });
}

const codePoint = (code: number): string | undefined =>
  code <= 0x10ffff ? String.fromCodePoint(code) : undefined;

/** Text after `>`: lines join with a space, but indented lines keep their breaks. */
function foldBlock(lines: string[]): string {
  let text = lines[0] ?? "";
  for (let i = 1; i < lines.length; i++) {
    const [before, line] = [lines[i - 1], lines[i]];
    const isIndented = /^\s/.test(before) || /^\s/.test(line);
    if (line === "" || (before !== "" && isIndented)) text += "\n";
    else if (before !== "") text += " ";
    text += line;
  }
  return text;
}

/** A cursor over lines. Every method that reads leaves it after what it has read. */
class YamlReader {
  private readonly lines: string[];
  private col = 0;

  constructor(
    lines: readonly string[],
    public row: number
  ) {
    this.lines = [...lines];
  }

  /** The character at the cursor: "\n" at the end of a line, "" at the end of the text. */
  private get char(): string {
    const line = this.lines[this.row];
    return line === undefined ? "" : (line[this.col] ?? "\n");
  }

  private get restOfLine(): string {
    return this.lines[this.row]?.slice(this.col) ?? "";
  }

  private step(): void {
    if (this.col < (this.lines[this.row]?.length ?? 0)) this.col++;
    else this.nextRow();
  }

  private nextRow(): void {
    this.row++;
    this.col = 0;
  }

  /** Go to the next line with content. */
  nextLine(): { indent: number; text: string } | null {
    while (this.row < this.lines.length && /^\s*(?:#.*)?$/.test(this.lines[this.row])) this.row++;
    this.col = 0;
    const line = this.lines[this.row];
    if (line === undefined) return null;
    const text = line.trimStart();
    const indent = line.length - text.length;
    if (line.slice(0, indent).includes("\t")) {
      throw new SettingsSyntaxError("Tabs cannot indent YAML");
    }
    return { indent, text };
  }

  /** Read `key: value`. The key is indented by `indent`. */
  entry(indent: number, depth: number): [string, SettingValue] {
    const line = this.nextLine();
    const length = line ? yamlKeyLength(line.text) : 0;
    if (!line || !length) throw new SettingsSyntaxError("Expected a key");
    this.col = indent;
    const isQuoted = this.char === '"' || this.char === "'";
    const key = isQuoted ? this.quoted() : line.text.slice(0, length - 1).trimEnd();
    this.col = indent + length;
    if (stripComment(this.restOfLine).trim()) {
      this.col += indentOf(this.restOfLine);
      return [key, this.inline(indent, depth)];
    }
    this.nextRow();
    const next = this.nextLine();
    // A list may sit at the indent of its key.
    const isListAtKey = next !== null && next.indent === indent && isItem(next.text);
    return [key, this.block(isListAtKey ? indent : indent + 1, depth)];
  }

  private block(minIndent: number, depth: number): SettingValue {
    checkDepth(depth);
    const line = this.nextLine();
    if (!line || line.indent < minIndent) return null;
    if (isItem(line.text)) return this.list(line.indent, depth);
    if (yamlKeyLength(line.text)) return this.map(line.indent, depth);
    this.col = line.indent;
    return this.inline(minIndent - 1, depth);
  }

  private map(indent: number, depth: number): SettingMap {
    const entries = new Map<string, SettingValue>();
    for (let line; (line = this.nextLine()) && line.indent >= indent;) {
      if (line.indent > indent) throw new SettingsSyntaxError("Unexpected indentation");
      addEntry(entries, this.entry(indent, depth + 1));
    }
    return toMap(entries);
  }

  private list(indent: number, depth: number): SettingValue[] {
    const list: SettingValue[] = [];
    for (let line; (line = this.nextLine()) && line.indent === indent && isItem(line.text);) {
      const item = line.text.slice(1);
      const text = stripComment(item).trim();
      if (!text || isItem(text) || yamlKeyLength(text)) {
        // A nested block starts right after the dash.
        this.lines[this.row] = " ".repeat(indent + 1) + item;
        list.push(this.block(indent + 1, depth + 1));
      } else {
        this.col = indent + 1 + indentOf(item);
        list.push(this.inline(indent, depth + 1));
      }
    }
    return list;
  }

  /** The value at the cursor. Lines that are indented deeper than `indent` continue it. */
  private inline(indent: number, depth: number): SettingValue {
    const text = this.restOfLine;
    const header = BLOCK_TEXT.exec(text)?.[1];
    if (header) return this.blockText(header, indent);
    if (!/^[[{"']/.test(text)) return readScalar(this.plainText(indent));
    const value = this.flow(depth);
    if (stripComment(this.restOfLine).trim()) {
      throw new SettingsSyntaxError("Unexpected text after a value");
    }
    this.nextRow();
    return value;
  }

  private plainText(indent: number): string {
    const first = this.row;
    let text = "";
    let breaks = 0;
    let hasComment = false;
    for (; this.row < this.lines.length; this.nextRow()) {
      const line = this.restOfLine;
      if (!line.trim()) {
        breaks++;
        continue;
      }
      if (this.row > first && indentOf(line) <= indent) break;
      const part = stripComment(line);
      if (part.trim()) {
        // Nothing can follow a comment, and `key: value` is not text.
        if (hasComment || /:(?:\s|$)/.test(part)) throw new SettingsSyntaxError("Unexpected text");
        if (text) text += "\n".repeat(breaks) || " ";
        text += part.trim();
        breaks = 0;
      }
      hasComment ||= part.length < line.length;
    }
    if (/^(?:[|>,%\]}]|[-?](?:\s|$))/.test(text)) throw new SettingsSyntaxError("Unexpected text");
    return text;
  }

  /** Text after `|`, which keeps its line breaks, or after `>`, which folds them. */
  private blockText(header: string, parentIndent: number): string {
    const explicit = /[1-9]/.exec(header);
    let indent = explicit ? parentIndent + Number(explicit[0]) : 0;
    const lines: string[] = [];
    for (this.nextRow(); this.row < this.lines.length; this.nextRow()) {
      const line = this.lines[this.row];
      if (line.trim()) {
        const lead = indentOf(line);
        indent ||= Math.max(lead, parentIndent + 1);
        if (lead < indent) break;
      }
      lines.push(line.trim() ? line.slice(indent) : "");
    }
    let breaks = 0;
    for (; lines.at(-1) === ""; breaks++) lines.pop();
    const text = header[0] === "|" ? lines.join("\n") : foldBlock(lines);
    if (header.includes("-")) return text;
    if (header.includes("+")) return text + "\n".repeat(text ? breaks + 1 : breaks);
    return text && `${text}\n`;
  }

  /** Skip blanks, line breaks and comments inside brackets. */
  private space(): void {
    for (;;) {
      const before = this.lines[this.row]?.[this.col - 1] ?? " ";
      if (/^\s$/.test(this.char)) this.step();
      else if (this.char === "#" && /\s/.test(before)) this.nextRow();
      else return;
    }
  }

  private flow(depth: number): SettingValue {
    checkDepth(depth);
    this.space();
    if (this.char === "{") return this.flowMap(depth);
    if (this.char === "[") return this.flowList(depth);
    if (this.char === '"' || this.char === "'") return this.quoted();
    return readScalar(this.flowText());
  }

  private flowMap(depth: number): SettingMap {
    const entries = new Map<string, SettingValue>();
    this.step();
    for (this.space(); this.char !== "}"; this.separator("}")) {
      const key = String(this.flow(depth + 1));
      this.space();
      if (this.char === ":") this.step();
      this.space();
      addEntry(entries, [key, /[,}]/.test(this.char) ? null : this.flow(depth + 1)]);
    }
    this.step();
    return toMap(entries);
  }

  private flowList(depth: number): SettingValue[] {
    const list: SettingValue[] = [];
    this.step();
    for (this.space(); this.char !== "]"; this.separator("]")) list.push(this.flow(depth + 1));
    this.step();
    return list;
  }

  private separator(close: string): void {
    this.space();
    if (this.char === ",") this.step();
    else if (this.char !== close) throw new SettingsSyntaxError(`Expected , or ${close}`);
    this.space();
  }

  /** Plain text inside brackets, up to a comma, a bracket, a comment or the colon after a key. */
  private flowText(): string {
    let text = "";
    for (; this.char && !/[,[\]{}]/.test(this.char); this.step()) {
      if (this.char === ":" && /^:(?:[\s,[\]{}]|$)/.test(this.restOfLine)) break;
      if (this.char === "#" && /\s$/.test(text)) break;
      text += this.char;
    }
    if (!text.trim() || /^(?:[|>%]|-\s)/.test(text)) {
      throw new SettingsSyntaxError("Expected a value");
    }
    return fold(text.trim());
  }

  private quoted(): string {
    const quote = this.char;
    let raw = "";
    for (this.step(); this.char; this.step()) {
      if (this.char === quote) {
        this.step();
        // YAML writes a single quote inside single quotes as two.
        if (quote === '"' || this.char !== quote) return quote === '"' ? unescape(raw) : fold(raw);
      } else if (this.char === "\\" && quote === '"') {
        raw += this.char;
        this.step();
      }
      raw += this.char;
    }
    throw new SettingsSyntaxError("A string is never closed");
  }
}

function addEntry(entries: Map<string, SettingValue>, [key, value]: [string, SettingValue]): void {
  if (entries.has(key)) throw new SettingsSyntaxError("A key is repeated");
  entries.set(key, value);
}

const toMap = (entries: Map<string, SettingValue>): SettingMap =>
  Object.fromEntries([...entries].filter(([key]) => !UNSAFE_KEYS.has(key)));
