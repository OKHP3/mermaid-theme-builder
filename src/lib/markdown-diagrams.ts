export interface MarkdownDiagram {
  index: number;
  line: number;
  code: string;
  heading: string;
  closed: boolean;
}

interface BodyLine {
  source: string;
  code: string;
  newline: string;
}

interface DiagramBody {
  diagram: MarkdownDiagram;
  start: number;
  end: number;
  indent: string;
  marker: string;
  newline: string;
  lines: BodyLine[];
}

interface OpenFence {
  marker: string;
  length: number;
  indent: string;
  body?: DiagramBody;
}

const linePattern = /([^\r\n]*)(\r\n|\n|\r|$)/g;
const openingFencePattern = /^( {0,3})(`{3,}|~{3,})(.*)$/;
const closingFencePattern = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const finalNewlinePattern = /(?:\r\n|\n|\r)$/;

function closesFence(line: string, marker: string, length: number): boolean {
  const closing = closingFencePattern.exec(line)?.[1];
  return !!closing && closing[0] === marker && closing.length >= length;
}

function scanBodies(markdown: string): DiagramBody[] {
  const bodies: DiagramBody[] = [];
  let fence: OpenFence | undefined;
  let inComment = false;
  let heading = "";
  let paragraph: string[] = [];
  let lineNumber = 0;

  // A leading metadata block may contain headings or sample fences as YAML text.
  const frontmatter =
    /^\uFEFF?---[ \t]*(?:\r\n|\n|\r)[\s\S]*?^(?:---|\.\.\.)[ \t]*(?=\r\n|\n|\r|$)/m.exec(markdown);
  const frontmatterEnd = frontmatter?.index === 0 ? frontmatter[0].length : 0;

  for (const match of markdown.matchAll(linePattern)) {
    if (!match[0]) break;
    const [raw, source, newline] = match;
    const offset = match.index;
    lineNumber += 1;
    if (frontmatterEnd && offset < frontmatterEnd) continue;
    const line = lineNumber === 1 ? source.replace(/^\uFEFF/, "") : source;

    if (fence) {
      if (closesFence(line, fence.marker, fence.length)) {
        if (fence.body) {
          fence.body.end = offset;
          fence.body.diagram.closed = true;
        }
        fence = undefined;
      } else if (fence.body) {
        const spaces = source.match(/^ */)?.[0].length ?? 0;
        const indent = Math.min(spaces, fence.indent.length);
        fence.body.lines.push({ source, code: source.slice(indent), newline });
      }
      continue;
    }

    const commentStart = /^ {0,3}<!--/.exec(line);
    if (inComment || commentStart) {
      inComment = !line.includes("-->", commentStart?.[0].length ?? 0);
      paragraph = [];
      continue;
    }

    const opening = openingFencePattern.exec(line);
    if (opening && (opening[2][0] === "~" || !opening[3].includes("`"))) {
      const [, indent, marker, info] = opening;
      fence = { marker: marker[0], length: marker.length, indent };
      paragraph = [];
      if (/^mermaid(?:[ \t]|$)/i.test(info.trim())) {
        fence.body = {
          diagram: { index: bodies.length, line: lineNumber, code: "", heading, closed: false },
          start: offset + raw.length,
          end: markdown.length,
          indent,
          marker,
          newline,
          lines: [],
        };
        bodies.push(fence.body);
      }
      continue;
    }

    const atx = /^ {0,3}#{1,6}(?:[ \t]+|$)(.*)$/.exec(line);
    if (atx) {
      heading = atx[1].replace(/(?:^|[ \t]+)#+[ \t]*$/, "").trim();
      paragraph = [];
    } else if (paragraph.length && /^ {0,3}(?:=+|-+)[ \t]*$/.test(line)) {
      heading = paragraph.join(" ");
      paragraph = [];
    } else if (/^ {0,3}\S/.test(line) && !/^ {0,3}(?:>|[-+*][ \t]|\d+[.)][ \t])/.test(line)) {
      paragraph.push(line.trim());
    } else {
      paragraph = [];
    }
  }

  for (const body of bodies) {
    body.diagram.code = body.lines
      .map((line) => line.code + line.newline)
      .join("")
      .replace(finalNewlinePattern, "");
  }

  return bodies;
}

/** Finds standalone Mermaid fences, ignoring fence-like text inside other code fences. */
export function scanMarkdownDiagrams(markdown: string): MarkdownDiagram[] {
  return scanBodies(markdown).map(({ diagram }) => diagram);
}

/** Replaces closed Mermaid bodies and retains the surrounding Markdown verbatim. */
export function replaceMarkdownDiagrams(
  markdown: string,
  replacements: ReadonlyMap<number, string>
): string {
  const parts: string[] = [];
  let cursor = 0;

  for (const body of scanBodies(markdown)) {
    const { diagram, start, end, indent, marker, lines, newline } = body;
    const replacement = replacements.get(diagram.index);
    if (!diagram.closed || replacement === undefined || replacement === diagram.code) continue;

    const replacementLines = replacement === "" ? [] : replacement.split(/\r\n|\n|\r/);
    let originalSuffix = lines.length;
    let replacementSuffix = replacementLines.length;
    // Theme generation often adds a header. Match unchanged source from the end
    // so its indentation and mixed newline sequences stay with the original lines.
    while (
      originalSuffix > 0 &&
      replacementSuffix > 0 &&
      lines[originalSuffix - 1].code === replacementLines[replacementSuffix - 1]
    ) {
      originalSuffix -= 1;
      replacementSuffix -= 1;
    }

    const nextBody = replacementLines.map((code, index) => {
      if (index >= replacementSuffix) {
        const unchanged = lines[originalSuffix + index - replacementSuffix];
        return unchanged.source + unchanged.newline;
      }
      const original = index < originalSuffix ? lines[index] : undefined;
      const source = original?.code === code ? original.source : code ? indent + code : "";
      if (closesFence(source, marker[0], marker.length)) {
        throw new RangeError(`Replacement for diagram ${diagram.index + 1} would close its fence.`);
      }
      return source + (original?.newline || newline);
    });

    parts.push(markdown.slice(cursor, start), nextBody.join(""));
    cursor = end;
  }

  parts.push(markdown.slice(cursor));
  return parts.join("");
}
