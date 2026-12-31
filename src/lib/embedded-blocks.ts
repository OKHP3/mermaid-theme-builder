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

/** The block that starts on this row, if any. */
export function embeddedBlockAt(lines: string[], row: number): EmbeddedBlock | undefined {
  if (COMMENT.test(lines[row]) || !OPENING.test(lines[row])) return;
  return { open: row, close: closingRow(lines, row + 1) };
}

/** The outermost blocks. Blocks inside them are part of their text. */
export function embeddedBlocks(lines: string[]): EmbeddedBlock[] {
  const blocks: EmbeddedBlock[] = [];
  for (let row = 0; row < lines.length; row++) {
    const block = embeddedBlockAt(lines, row);
    if (!block) continue;
    blocks.push(block);
    row = block.close;
  }
  return blocks;
}
