import { frontmatterEnd } from "./author-settings";

export interface ExtractedClassDef {
  name: string;
  fill?: string;
  stroke?: string;
  color?: string;
  strokeWidth?: string;
}

type StyleKind = "classDef" | "style" | "linkStyle";
type StyleStatement = { start: number; end: number; kind: StyleKind };

/** Locate Mermaid style statements without changing line endings or separators. */
export function styleStatements(code: string): StyleStatement[] {
  const statements: StyleStatement[] = [];
  let start = frontmatterEnd(code);
  let quote = "";
  const brackets: string[] = [];
  const bracketsEnd: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

  function record(end: number) {
    const match = /^[\t ]*(classDef|style|linkStyle)[\t ]+/.exec(code.slice(start, end));
    if (!match) return;
    statements.push({
      start: start + match[0].indexOf(match[1]),
      end,
      kind: match[1] as StyleKind,
    });
  }

  for (let index = start; index < code.length; index++) {
    const char = code[index];
    const next = code[index + 1];
    if (char === "\\" && (quote || /[,;"`|]/.test(next ?? ""))) {
      index++;
      continue;
    }
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (!brackets.length && char === "%" && next === "%") {
      record(index);
      if (code[index + 2] === "{") {
        const end = code.indexOf("}%%", index + 3);
        if (end < 0) return statements;
        index = end + 2;
      } else {
        const end = code.indexOf("\n", index + 2);
        if (end < 0) return statements;
        index = end;
      }
      start = index + 1;
      continue;
    }
    if (char === ":" && /^[\t ]*acc(?:Title|Descr)[\t ]*$/.test(code.slice(start, index))) {
      const end = code.indexOf("\n", index + 1);
      if (end < 0) return statements;
      index = end;
      start = end + 1;
    } else if (char === "{" && /^[\t ]*accDescr[\t ]*$/.test(code.slice(start, index))) {
      const end = code.indexOf("}", index + 1);
      if (end < 0) return statements;
      index = end;
    } else if (
      char === '"' ||
      char === "`" ||
      (char === "'" && /^[\t ]*(?:classDef|style|linkStyle)[\t ]/.test(code.slice(start, index)))
    ) {
      quote = char;
    } else if (brackets.at(-1) === "|") {
      if (char === "|") brackets.pop();
    } else if (char === "|" && !brackets.length) {
      brackets.push("|");
    } else if (bracketsEnd[char]) {
      brackets.push(bracketsEnd[char]);
    } else if (char === brackets.at(-1)) {
      brackets.pop();
    } else if (!brackets.length && (char === "\n" || char === ";")) {
      const end = char === "\n" && code[index - 1] === "\r" ? index - 1 : index;
      record(end);
      start = index + 1;
    }
  }
  if (!quote && !brackets.length) record(code.length);
  return statements;
}

type Swatch = "fill" | "stroke" | "color";
type Property = { key: Swatch | "strokeWidth"; value: string; start: number; end: number };

function cssSegments(css: string): { start: number; end: number }[] | null {
  const segments = [];
  let start = 0;
  let quote = "";
  let parentheses = 0;
  for (let index = 0; index < css.length; index++) {
    const char = css[index];
    if (char === "\\") {
      index++;
      if (index === css.length) return null;
    } else if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === "(") {
      parentheses++;
    } else if (char === ")") {
      if (parentheses === 0) return null;
      parentheses--;
    } else if (char === "," && parentheses === 0) {
      segments.push({ start, end: index });
      start = index + 1;
    }
  }
  if (quote || parentheses) return null;
  segments.push({ start, end: css.length });
  return segments;
}

function isSwatchValue(value: string): boolean {
  return (
    /^(?:[#\w-]+|[a-z][\w-]*\(.*\))$/i.test(value) &&
    !/[\r\n;{}:=!|]|%%/.test(value) &&
    cssSegments(value)?.length === 1
  );
}

function classDefinitions(code: string) {
  return styleStatements(code).flatMap((statement) => {
    if (statement.kind !== "classDef") return [];
    const text = code.slice(statement.start, statement.end);
    const match = /^classDef[\t ]+([A-Za-z_][\w-]*(?:[\t ]*,[\t ]*[A-Za-z_][\w-]*)*)[\t ]+/.exec(
      text
    );
    if (!match) return [];

    const offset = statement.start + match[0].length;
    const css = code.slice(offset, statement.end);
    const properties = (cssSegments(css) ?? []).flatMap(({ start, end }): Property[] => {
      const part = css.slice(start, end);
      const property = /^[\t ]*(fill|stroke|color|stroke-width|strokewidth)[\t ]*[:=][\t ]*/i.exec(
        part
      );
      if (!property) return [];
      const name = property[1].toLowerCase();
      const key =
        name === "stroke-width" || name === "strokewidth" ? "strokeWidth" : (name as Swatch);
      const value = part
        .slice(property[0].length)
        .trimEnd()
        .replace(/[\t ]*!important$/i, "");
      if (!value) return [];
      const valueStart = offset + start + property[0].length;
      return [{ key, value, start: valueStart, end: valueStart + value.length }];
    });
    return [{ names: match[1].split(",").map((name) => name.trim()), properties }];
  });
}

export function parseClassDefs(code: string): ExtractedClassDef[] {
  return classDefinitions(code).flatMap(({ names, properties }) => {
    const def = Object.fromEntries(properties.map(({ key, value }) => [key, value]));
    return names.filter((name) => name !== "mtb_watermark").map((name) => ({ name, ...def }));
  });
}

function editableClassDefs(code: string): Map<string, Property[]> {
  const definitions = classDefinitions(code);
  const counts = new Map<string, number>();
  for (const { names } of definitions)
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);

  const editable = new Map<string, Property[]>();
  for (const { names, properties } of definitions) {
    const [name] = names;
    if (names.length !== 1 || name === "mtb_watermark" || counts.get(name) !== 1) continue;
    const swatches = properties.filter(({ key }) => key !== "strokeWidth");
    if (
      swatches.length &&
      swatches.every(({ value }) => isSwatchValue(value)) &&
      new Set(swatches.map(({ key }) => key)).size === swatches.length
    )
      editable.set(name, swatches);
  }
  return editable;
}

export function editableClassDefNames(code: string): Set<string> {
  return new Set(editableClassDefs(code).keys());
}

/** Replace only the original color values that the user edited. */
export function applyEditedClassDefs(
  code: string,
  edits: Record<string, ExtractedClassDef>
): string {
  if (!Object.keys(edits).length) return code;
  const patches = [];
  for (const [name, properties] of editableClassDefs(code)) {
    if (!Object.hasOwn(edits, name)) continue;
    for (const { key, value, start, end } of properties) {
      const replacement = edits[name][key]?.trim();
      if (!replacement || replacement === value || !isSwatchValue(replacement)) continue;
      patches.push({ start, end, replacement });
    }
  }
  for (const { start, end, replacement } of patches.reverse())
    code = code.slice(0, start) + replacement + code.slice(end);
  return code;
}
