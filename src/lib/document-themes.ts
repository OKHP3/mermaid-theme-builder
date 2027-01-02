import { MERMAID_VERSION_VERIFIED } from "@/data/mermaid-capabilities";
import {
  describeLongLine,
  findLongLine,
  getHost,
  runsOlderMermaid,
  type RendererProfile,
} from "@/data/renderer-parity";
import { LIGHT_PAGE } from "./contrast";
import { detectDiagram, inspectDeclaration, type BpmnPluginWord } from "./detector";
import { extractTheme } from "./extractor";
import { measureDocumentDiagram, type DocumentMeasurement } from "./document-render";
import { declaredCanvas } from "./legibility";
import { replaceMarkdownDiagrams, type MarkdownDiagram } from "./markdown-diagrams";
import {
  generateThemeHeader,
  resolveMermaidConfigTarget,
  type ExportOptions,
} from "./theme-engine";

export type DocumentStatus =
  | "pending"
  | "current"
  | "protected"
  | "alias"
  | "unsupported"
  | "empty"
  | "unclosed"
  | "ready"
  | "incompatible"
  | "review"
  | "error";

export interface DocumentDestination {
  status: "no-target" | "version-compatible" | "unverified" | "unsupported";
  reason:
    | "no-target"
    | "meets-minimum"
    | "host-version-unknown"
    | "declaration-unverified"
    | "needs-beta-declaration"
    | "family-minimum-unknown"
    | "host-version-too-old"
    | "host-family-unavailable"
    | "line-too-long";
  targetId: string | null;
  minimumVersion: string | null;
  hostVersion: string | null;
  evidence: "observed" | "documented" | "entered" | null;
  checkedOn: string | null;
  /** Why the host refuses the diagram because of a line that is too long. */
  lineProblem?: string;
}

export interface DocumentRow extends MarkdownDiagram {
  family: ReturnType<typeof detectDiagram>["family"] | BpmnPluginWord;
  label: string;
  status: DocumentStatus;
  included: boolean;
  destination: DocumentDestination;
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
    /^(%%\{init: (?:(?!\}%%)[\s\S])*\}%%|---(?:\r\n?|\n)[\s\S]*?(?:\r\n?|\n)---)(?:\r\n?|\n)%% MTB document theme ([a-f0-9]+)(?:\r\n?|\n)/.exec(
      code
    );
  if (!header || editStamp(header[1].replace(/\r\n?/g, "\n")) !== header[2]) return code;
  return code.slice(header[0].length);
}

/** What the generated headers are for, in words. */
export function headerTarget(options: ExportOptions) {
  const target = resolveMermaidConfigTarget(options);
  if (target === "mermaid-13") return "Mermaid 13";
  const host = getHost(options);
  return target === "legacy" && host ? host.displayName : "Mermaid 10 to 13";
}

function assessDestination(
  declaration: ReturnType<typeof inspectDeclaration>,
  { family, capability }: ReturnType<typeof detectDiagram>,
  hasTarget: boolean,
  host: RendererProfile | undefined
): DocumentDestination {
  // The established C4 declarations predate the new c4-beta declaration.
  const c4Beta = family === "c4Diagram" && declaration.c4Beta;
  // Markdown preserves the declaration. A family's minimum version may require its older spelling.
  const plain = declaration.hasOlderBetaName;
  // The first version that reads the name without -beta. Agentflow was drawn in 12.3.0 and 12.4.0.
  const plainSince = ["block", "packet", "sankey", "xychart"].includes(family)
    ? undefined
    : family === "agentflow"
      ? "12.4.0"
      : "13.0.0";
  const needsBeta = plain && plainSince !== undefined;
  const minimumVersion = c4Beta
    ? "13.0.0"
    : (needsBeta && plainSince) || (capability?.minMermaidVersion ?? null);
  // GitHub and the CLI reported their version. Notion's and Loop's was read from the code they serve.
  const checkedOn: Record<string, string> = {
    github: "2026-12-23",
    cli: "2026-12-23",
    notion: "2026-12-31",
    "m365-loop": "2026-12-31",
  };
  const observed = host ? checkedOn[host.id] : undefined;
  const entered = host?.versionEntered;
  // GitLab.com documents a major version. An entered one is exact.
  const majorOnly = host?.id === "gitlab" && !entered;
  const documented = majorOnly || host?.id === "obsidian";
  const hostVersion = host?.mermaidVersion ?? null;
  const hostMajor = hostVersion?.split(".")[0] ?? null;
  const details = {
    targetId: host?.id ?? null,
    minimumVersion: declaration.bpmnPlugin ? null : minimumVersion,
    hostVersion: majorOnly ? hostMajor : hostVersion,
    evidence: entered
      ? ("entered" as const)
      : observed
        ? ("observed" as const)
        : documented
          ? ("documented" as const)
          : null,
    checkedOn: observed ?? null,
  };

  if (!hasTarget) return { ...details, status: "no-target", reason: "no-target" };
  // The host version alone cannot tell us whether its BPMN plugin is installed.
  if (declaration.bpmnPlugin)
    return { ...details, status: "unverified", reason: "family-minimum-unknown" };
  if (host?.id === "github" && (family === "zenuml" || family === "json")) {
    return { ...details, status: "unsupported", reason: "host-family-unavailable" };
  }
  if (!minimumVersion)
    return { ...details, status: "unverified", reason: "family-minimum-unknown" };
  // Obsidian's stated syntax version is for Pele, which has its own coverage.
  if (!host || !hostMajor || host.id === "obsidian")
    return { ...details, status: "unverified", reason: "host-version-unknown" };
  if (family === "agentflow" && plain && majorOnly)
    return { ...details, status: "unverified", reason: "declaration-unverified" };
  if (runsOlderMermaid(host, minimumVersion)) {
    if (
      needsBeta &&
      capability?.minMermaidVersion &&
      !runsOlderMermaid(host, capability.minMermaidVersion)
    )
      return { ...details, status: "unsupported", reason: "needs-beta-declaration" };
    // A higher minimum in that same major needs a host check.
    if (majorOnly && minimumVersion.startsWith(`${hostMajor}.`))
      return { ...details, status: "unverified", reason: "host-version-unknown" };
    return { ...details, status: "unsupported", reason: "host-version-too-old" };
  }
  return { ...details, status: "version-compatible", reason: "meets-minimum" };
}

export function planDocument(diagrams: MarkdownDiagram[], options: ExportOptions): DocumentRow[] {
  const canvas = declaredCanvas(options.palette.colors) ?? LIGHT_PAGE;
  const host = getHost(options);
  return diagrams.map((diagram) => {
    const body = originalBody(diagram.code);
    const detection = detectDiagram(body);
    const declaration = inspectDeclaration(body);
    const { family, label } = detection;
    const row: DocumentRow = {
      ...diagram,
      family,
      label,
      canvas,
      originalCanvas: LIGHT_PAGE,
      status: "pending",
      included: false,
      destination: assessDestination(declaration, detection, Boolean(options.rendererTarget), host),
    };
    const refuseLongLine = (code: string, where?: string) => {
      const longLine = findLongLine(host, code.replace(/\r\n?/g, "\n"));
      if (!host || !longLine || row.destination.status === "unsupported") return;
      row.destination = {
        ...row.destination,
        status: "unsupported",
        reason: "line-too-long",
        lineProblem: describeLongLine(
          host,
          longLine,
          where ?? `Line ${longLine.line} of this diagram`
        ),
      };
    };
    if (body === diagram.code) refuseLongLine(body);
    if (!diagram.closed) return { ...row, status: "unclosed" };
    if (!body.trim()) return { ...row, status: "empty" };
    if (declaration.bpmnPlugin)
      return {
        ...row,
        family: declaration.bpmnPlugin,
        label: declaration.bpmnPlugin === "process-map" ? "Process map" : "BPMN beta",
        status: "unsupported",
      };
    // Any other config belongs to the author. Preserve it even when it looks similar.
    if (/^\s*---[ \t]*$|%%[ \t]*\{|%% MTB document theme /m.test(body))
      return { ...row, status: "protected" };
    if (family === "unknown" || family === "info") return { ...row, status: "unsupported" };
    if (declaration.legacyFishbone) return { ...row, status: "alias" };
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
    const source = {
      body,
      settings: { frontmatter: [], config: {}, replaced: {}, unreadable: false },
    };
    const header = generateThemeHeader(source, settings);
    if (/^ {0,3}(?:`{3,}|~{3,})[ \t]*$/m.test(header)) return { ...row, status: "protected" };
    const markedHeader = header + "\n%% MTB document theme " + editStamp(header);
    const themed = markedHeader + "\n" + body;
    // As in Apply, the local comparison has the exported colors and the local renderer's settings.
    const local = generateThemeHeader(source, { ...settings, forPreview: true }) + "\n" + body;
    if (body !== diagram.code) refuseLongLine(body, "A line of this diagram");
    refuseLongLine(header, "A line of the theme settings");
    if (themed.replace(/\r\n?/g, "\n") === diagram.code.replace(/\r\n?/g, "\n"))
      return { ...row, local, status: "current" };
    // Colors can depend on the source, and a Sankey map even names its nodes. Only a source-free
    // template may leave in a brief. One for sequences must also suit actors with labels on the page.
    const template = family === "sequenceDiagram" ? "sequenceDiagram\nactor A" : "";
    const reusable = generateThemeHeader({ ...source, body: template }, settings);
    return {
      ...row,
      themed,
      local,
      header: reusable + "\n%% MTB document theme " + editStamp(reusable),
    };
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
      row.destination.status === "unverified" ||
      after.failed > 0 ||
      !after.total ||
      after.unmeasured > 0 ||
      after.truncated ||
      after.warnings.length > 0 ||
      after.total < before.total;
    return {
      ...row,
      before,
      after,
      status:
        row.destination.status === "unsupported" ? "incompatible" : review ? "review" : "ready",
      included: !review && row.destination.status !== "unsupported",
    };
  } catch {
    signal.throwIfAborted();
    return { ...row, before, status: "error", included: false };
  }
}

export function canInclude(row: DocumentRow) {
  return (
    row.destination.status !== "unsupported" && (row.status === "ready" || row.status === "review")
  );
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

// Whitelist fields. The explanation of a long line quotes the diagram, so it is left out too.
// Headings, code, palette names, label text and renderer messages stay local.
export function buildDocumentReport(rows: DocumentRow[], options: ExportOptions) {
  return {
    schemaVersion: 1,
    mermaid: MERMAID_VERSION_VERIFIED,
    config: resolveMermaidConfigTarget(options),
    format: options.outputFormat ?? "init-directive",
    targetId: getHost(options)?.id ?? null,
    scope:
      "Contrast measurements use the local Mermaid renderer. Destination compatibility uses known version and diagram support evidence. Lines refer to input Markdown.",
    diagrams: rows.map((row) => {
      const {
        index,
        line,
        family,
        status,
        included,
        destination,
        originalCanvas,
        canvas,
        before,
        after,
      } = row;
      return {
        index: index + 1,
        line,
        family,
        status,
        destination: {
          status: destination.status,
          reason: destination.reason,
          targetId: destination.targetId,
          minimumVersion: destination.minimumVersion,
          hostVersion: destination.hostVersion,
          evidence: destination.evidence,
          checkedOn: destination.checkedOn,
        },
        included: included && canInclude(row),
        before: metrics(status === "current" ? canvas : originalCanvas, before),
        after: metrics(canvas, after),
      };
    }),
  };
}
