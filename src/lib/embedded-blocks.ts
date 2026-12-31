/** Where `mermaid id["Title"] { ... }` blocks sit in the lines of a flowchart or state diagram. */
export interface EmbeddedBlock {
  /** The row of the opening line. */
  open: number;
  /** The row of the closing `}`, or the number of lines when it is missing. */
  close: number;
}

/** Flowcharts also allow a block after a semicolon. */
const OPENING = /(?:^|;)\s*mermaid\s.*\{\s*$/;
const COMMENT = /^\s*%%/;
/** A quoted string. One that is never closed runs to the end of its line. */
const STRING = /"[^"]*(?:"|$)/g;

/** An init directive can fill several lines. Mermaid takes it out before it looks at braces. */
const DIRECTIVE = /%%\{[\s\S]*?\}%%/g;

/** The lines with nothing where a directive was, so that every row stays where it is. */
function dropDirectiveLines(lines: string[]): string[] {
  const text = lines.join("\n");
  if (!text.includes("%%{")) return lines;
  return text.replace(DIRECTIVE, (directive) => directive.replace(/[^\n]/g, " ")).split("\n");
}

/** The row of the `}` that closes a block, found the way Mermaid does: by line, outside strings. */
function closingRow(lines: string[], first: number): number {
  let depth = 1;
  for (let row = first; row < lines.length; row++) {
    if (COMMENT.test(lines[row])) continue;
    const line = lines[row].replace(STRING, '""').trim();
    if (line.startsWith("}")) depth--;
    if (depth === 0) return row;
    if (line.endsWith("{")) depth++;
  }
  return lines.length;
}

/** The outermost blocks. Blocks inside them are part of their text. */
export function embeddedBlocks(source: string[]): EmbeddedBlock[] {
  if (!source.some((line) => OPENING.test(line))) return [];
  const lines = dropDirectiveLines(source);
  const blocks: EmbeddedBlock[] = [];
  for (let row = 0; row < lines.length; row++) {
    if (COMMENT.test(lines[row]) || !OPENING.test(lines[row])) continue;
    const close = closingRow(lines, row + 1);
    blocks.push({ open: row, close });
    row = close;
  }
  return blocks;
}
