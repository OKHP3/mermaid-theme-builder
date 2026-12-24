import { MERMAID_VERSION_VERIFIED } from "@/data/mermaid-capabilities";
import { RENDERER_PROFILES } from "@/data/renderer-parity";
import { LIGHT_PAGE } from "./contrast";
import { detectDiagram, normalizeDiagramDeclaration } from "./detector";
import { extractTheme } from "./extractor";
import { measureDocumentDiagram, type DocumentMeasurement } from "./document-render";
import { declaredCanvas } from "./legibility";
import { replaceMarkdownDiagrams, type MarkdownDiagram } from "./markdown-diagrams";
import { generateThemedCode, resolveMermaidConfigTarget, type ExportOptions } from "./theme-engine";

export type DocumentStatus =
  | "pending"
  | "current"
  | "protected"
  | "alias"
  | "unsupported"
  | "empty"
  | "unclosed"
  | "ready"
  | "review"
  | "error";

export interface DocumentRow extends MarkdownDiagram {
  family: ReturnType<typeof detectDiagram>["family"] | "bpmn-beta";
  label: string;
  status: DocumentStatus;
  included: boolean;
  themed?: string;
  header?: string;
  local?: string;
  originalCanvas: string;
  canvas: string;
  before?: DocumentMeasurement;
  after?: DocumentMeasurement;
}

// A small edit detector for generated headers. Never use this as a trust boundary.
function editStamp(header: string) {
  let value = 0;
  for (let i = 0; i < header.length; i++)
    value = (Math.imul(value, 31) + header.charCodeAt(i)) >>> 0;
  return value.toString(16);
}

function originalBody(code: string) {
  const header =
    /^(%%\{init: [^\r\n]*\}%%|---\r?\n[\s\S]*?\r?\n---)\r?\n%% MTB document theme ([a-f0-9]+)\r?\n/.exec(
      code
    );
  if (!header || editStamp(header[1].replaceAll("\r\n", "\n")) !== header[2]) return code;
  return code.slice(header[0].length);
}

/** What the generated headers are for, in words. */
export function headerTarget(options: ExportOptions) {
  const target = resolveMermaidConfigTarget(options);
  if (target === "mermaid-13") return "Mermaid 13";
  const host = RENDERER_PROFILES.find(({ id }) => id === options.rendererTarget);
  return target === "legacy" && host ? host.displayName : "Mermaid 10 to 13";
}

export function planDocument(diagrams: MarkdownDiagram[], options: ExportOptions): DocumentRow[] {
  const canvas = declaredCanvas(options.palette.colors) ?? LIGHT_PAGE;
  return diagrams.map((diagram) => {
    const body = originalBody(diagram.code);
    const { family, label } = detectDiagram(body);
    const row: DocumentRow = {
      ...diagram,
      family,
      label,
      canvas,
      originalCanvas: LIGHT_PAGE,
      status: "pending",
      included: false,
    };
    if (!diagram.closed) return { ...row, status: "unclosed" };
    if (!body.trim()) return { ...row, status: "empty" };
    if (/^\s*bpmn-beta\b/im.test(body))
      return { ...row, family: "bpmn-beta", label: "BPMN beta", status: "unsupported" };
    // Any other config belongs to the author. Preserve it even when it looks similar.
    if (/^\s*---[ \t]*$|%%[ \t]*\{|%% MTB document theme /m.test(body))
      return { ...row, status: "protected" };
    if (family === "unknown" || family === "info") return { ...row, status: "unsupported" };
    if (normalizeDiagramDeclaration(body) !== body) return { ...row, status: "alias" };
    if (body !== diagram.code) {
      const background = extractTheme(diagram.code).themeVariables.background;
      if (background)
        row.originalCanvas =
          declaredCanvas([{ key: "background", label: "Background", value: background }]) ??
          LIGHT_PAGE;
    }
    // Generate only the header. Never pass the author's body through the single-diagram cleanup.
    const settings = {
      ...options,
      diagramFamily: family,
      includeBadge: false,
      includeMetaComments: false,
    };
    const header = generateThemedCode("", settings).trimEnd();
    if (/^ {0,3}(?:`{3,}|~{3,})[ \t]*$/m.test(header)) return { ...row, status: "protected" };
    const markedHeader = header + "\n%% MTB document theme " + editStamp(header);
    const themed = markedHeader + "\n" + body;
    // As in Apply, the local comparison has the exported colors and the local renderer's settings.
    const local = generateThemedCode("", { ...settings, forPreview: true }).trimEnd() + "\n" + body;
    if (themed.replaceAll("\r\n", "\n") === diagram.code.replaceAll("\r\n", "\n"))
      return { ...row, local, status: "current" };
    return { ...row, themed, local, header: markedHeader };
  });
}

export async function checkDiagram(
  row: DocumentRow,
  signal: AbortSignal,
  measure = measureDocumentDiagram
): Promise<DocumentRow> {
  if (row.status === "current") {
    try {
      const before = await measure(row.local ?? row.code, row.canvas, signal);
      signal.throwIfAborted();
      return { ...row, before, after: before };
    } catch {
      signal.throwIfAborted();
      return { ...row, status: "error" };
    }
  }
  if (!row.themed || row.status !== "pending") return row;
  let before: DocumentMeasurement | undefined;
  try {
    signal.throwIfAborted();
    before = await measure(row.code, row.originalCanvas, signal);
    signal.throwIfAborted();
    const after = await measure(row.local ?? row.themed, row.canvas, signal);
    signal.throwIfAborted();
    const review =
      after.failed > 0 ||
      !after.total ||
      after.unmeasured > 0 ||
      after.truncated ||
      after.warnings.length > 0 ||
      after.total < before.total;
    return { ...row, before, after, status: review ? "review" : "ready", included: !review };
  } catch {
    signal.throwIfAborted();
    return { ...row, before, status: "error", included: false };
  }
}

export function canInclude(row: DocumentRow) {
  return row.status === "ready" || row.status === "review";
}

export function exportDocument(markdown: string, rows: DocumentRow[]) {
  const replacements = new Map<number, string>();
  for (const row of rows) {
    if (row.themed && row.included && canInclude(row)) replacements.set(row.index, row.themed);
  }
  return replaceMarkdownDiagrams(markdown, replacements);
}

export function buildStyleBrief(rows: DocumentRow[], options: ExportOptions) {
  const headers = new Map<string, string>();
  for (const row of rows) {
    if (row.included && canInclude(row) && row.header) headers.set(row.label, row.header);
  }
  return [
    "Use these headers for new diagrams in this document. They are written for " +
      headerTarget(options) +
      ".",
    "Choose the matching family. Copy the entire header at the start of the Mermaid block, before the diagram declaration.",
    "Keep IDs, relationships, labels and existing styles intact. Leave existing configuration in place and flag conflicts.",
    "Return the Markdown with its surrounding text and fences intact. Check label contrast and layout in the destination.",
    ...Array.from(headers, ([label, header]) => label + "\n" + header),
  ].join("\n\n");
}

function metrics(canvas: string, result?: DocumentMeasurement) {
  if (!result) return null;
  const { total, failed, unmeasured, truncated, worstRatio, warnings } = result;
  return { canvas, total, failed, unmeasured, truncated, worstRatio, warnings: warnings.length };
}

// Whitelist fields. Headings, code, palette names, label text and renderer messages stay local.
export function buildDocumentReport(rows: DocumentRow[], options: ExportOptions) {
  return {
    schemaVersion: 1,
    mermaid: MERMAID_VERSION_VERIFIED,
    config: resolveMermaidConfigTarget(options),
    format: options.outputFormat ?? "init-directive",
    scope:
      "Local Mermaid 13 label contrast using the indicated canvas. Output for other versions is drawn with the same colors. Lines refer to input Markdown.",
    diagrams: rows.map(
      ({ index, line, family, status, included, originalCanvas, canvas, before, after }) => ({
        index: index + 1,
        line,
        family,
        status,
        included,
        before: metrics(status === "current" ? canvas : originalCanvas, before),
        after: metrics(canvas, after),
      })
    ),
  };
}
