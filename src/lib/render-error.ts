/**
 * Turn a renderer failure into something the author can act on.
 *
 * Mermaid reports positions in the code it was given. In the themed preview
 * that code starts with a generated theme block, so "line 31" can mean line 6
 * of what the author typed. Positions here always refer to the author's source.
 */
import { BPMN_PLUGIN_LINK, bpmnPluginNote, bpmnPluginWord } from "./bpmn-plugin";

export interface RenderProblem {
  /** One sentence on what is wrong. */
  summary: string;
  /** One-based line in the author's source, when it is known. */
  line?: number;
  /** The source line with a caret under the problem. */
  frame?: string;
  /** Where to go instead, when another tool draws the diagram. */
  link?: { label: string; url: string };
}

interface PositionedError {
  code?: unknown;
  shortMessage?: unknown;
  line?: unknown;
  column?: unknown;
}

const splitLines = (code: string): string[] => code.replace(/\r\n?/g, "\n").trimEnd().split("\n");

/** Theming only changes what comes before the diagram, so lines match up from the end. */
function sourceLine(line: number, rendered: string, source: string): number | undefined {
  const renderedLines = splitLines(rendered);
  const sourceLines = splitLines(source);
  const text = renderedLines[line - 1];
  if (text === undefined) return undefined;
  const aligned = sourceLines.length - (renderedLines.length - line);
  if (sourceLines[aligned - 1] === text) return aligned;
  const matches = sourceLines.flatMap((candidate, index) =>
    candidate === text ? [index + 1] : []
  );
  return matches.length === 1 ? matches[0] : undefined;
}

export function describeRenderError(
  error: unknown,
  rendered: string,
  source = rendered
): RenderProblem {
  const { code, shortMessage, line, column } = (error ?? {}) as PositionedError;
  if (code === "UNSUPPORTED_DIAGRAM") {
    const word = bpmnPluginWord(source);
    if (word) return { summary: bpmnPluginNote(word), link: BPMN_PLUGIN_LINK };
    return {
      summary:
        "Mermaid does not recognize this diagram type. Start the diagram with a type such as flowchart LR or sequenceDiagram.",
    };
  }
  const message =
    typeof shortMessage === "string"
      ? shortMessage
      : error instanceof Error
        ? error.message
        : String(error);
  // A tab left open across a release asks for files that the new release replaced.
  // Safari complains about the type of the "not found" page that it gets instead.
  if (
    /dynamically imported module|importing a module script failed|not a valid JavaScript MIME type/i.test(
      message
    )
  ) {
    return {
      summary:
        "The app could not load a file that it needs to draw this. It may have been updated, or you may be offline. Reload the page to try again.",
    };
  }
  const summary = message
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .trim();
  const authorLine = typeof line === "number" ? sourceLine(line, rendered, source) : undefined;
  if (authorLine === undefined) return { summary };
  const text = splitLines(source)[authorLine - 1];
  const caret = typeof column === "number" ? `\n${" ".repeat(Math.max(0, column - 1))}^` : "";
  return { summary, line: authorLine, frame: `${text}${caret}` };
}
