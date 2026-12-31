import { frontmatterEnd, readDiagramSource } from "./author-settings";
import {
  DIAGRAM_CAPABILITIES,
  type DiagramFamily,
  type DiagramCapability,
} from "@/data/mermaid-capabilities";

export type { DiagramFamily } from "@/data/mermaid-capabilities";
export type { DiagramCapability } from "@/data/mermaid-capabilities";

const LEADING_COMMENTS = /^(?:\s+|%%\{[\s\S]*?\}%%|%%(?!\{)[^\r\n]*)*/;
const LEGACY_FISHBONE = /^fishbone(?=[\t ]*(?:\r?\n|$))/i;
/** `process-map` since version 0.4.0 of the BPMN for Mermaid plugin, `bpmn-beta` before that. */
const BPMN_PLUGIN = /^(process-map|bpmn-beta)(?=\s|;|$)/i;
const FIRST_NAMED_BETA =
  /^(agentflow|architecture|block|cynefin|packet|radar|railroad(?:-(?:ebnf|abnf|peg))?|sankey|swimlane|treeView|usecase|venn|wardley|xychart)(?=[\s;:]|$)/;

export type BpmnPluginWord = "process-map" | "bpmn-beta";

function declarationStart(code: string): number {
  const bodyStart = frontmatterEnd(code);
  return bodyStart + LEADING_COMMENTS.exec(code.slice(bodyStart))![0].length;
}

/** Check the declaration once, without matching names inside titles, labels or nodes. */
export function inspectDeclaration(code: string) {
  const declaration = code.slice(declarationStart(code));
  return {
    /** The word itself, or undefined for a diagram that needs no BPMN plugin. */
    bpmnPlugin: BPMN_PLUGIN.exec(declaration)?.[1].toLowerCase() as BpmnPluginWord | undefined,
    c4Beta: /^c4-beta(?=\s|;|$)/i.test(declaration),
    hasOlderBetaName: FIRST_NAMED_BETA.test(declaration),
    legacyFishbone: LEGACY_FISHBONE.test(declaration),
  };
}

function replaceDeclaration(code: string, pattern: RegExp, replacement: string): string {
  const start = declarationStart(code);
  return code.slice(0, start) + code.slice(start).replace(pattern, replacement);
}

export function normalizeDiagramDeclaration(code: string): string {
  return replaceDeclaration(code, LEGACY_FISHBONE, "ishikawa");
}

/**
 * Use the `-beta` name that a type first had. Every version since draws it, while the plain name
 * came later: with 11.9 or 11.10 for packet, sankey, xychart and block, and 12.4 or 13 for the rest.
 */
export function declareForOlderMermaid(code: string): string {
  return replaceDeclaration(code, FIRST_NAMED_BETA, "$1-beta");
}

export interface DetectionResult {
  family: DiagramFamily;
  label: string;
  warnings: string[];
  capability: DiagramCapability | null;
}

export function detectDiagram(code: string): DetectionResult {
  const warnings: string[] = [];
  if (!code.trim()) {
    return {
      family: "unknown",
      label: "Unknown",
      warnings: [],
      capability: null,
    };
  }

  const { settings, body } = readDiagramSource(code);

  let capability: DiagramCapability | null = null;
  let declarationIndex = Infinity;

  for (const cap of DIAGRAM_CAPABILITIES) {
    const declaration = cap.declarations.exec(body);
    if (declaration && declaration.index < declarationIndex) {
      declarationIndex = declaration.index;
      capability = cap;
    }
  }

  const family = capability?.id ?? "unknown";
  const label = capability?.displayName ?? "Unknown";

  if (family === "unknown") {
    warnings.push(
      "Could not detect diagram type. Paste a valid Mermaid diagram to enable theming."
    );
  }

  if (family === "c4Diagram" && inspectDeclaration(code).c4Beta) {
    warnings.push(
      "The c4-beta syntax is new in Mermaid 13 and may still change. Older versions do not draw it."
    );
  }

  if (settings.unparsedRoot) {
    warnings.push(
      "The inline front matter could not be read. The diagram is unchanged. Rewrite the front matter in YAML block syntax to apply a theme."
    );
  } else if (settings.unreadable) {
    warnings.push(
      "This diagram has settings that could not be read. They are left out of the themed code. Check the front matter or the %%{init}%% directive for a typing error."
    );
  }
  const replaced = Object.keys(settings.replaced);
  if (replaced.length > 0) {
    warnings.push(
      `This diagram sets its own theme (${replaced.join(", ")}). Your theme replaces it. The title, layout and other settings are kept.`
    );
  }

  // Tabs and line breaks are fine. Other control characters are usually paste damage.
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(code)) {
    warnings.push("This diagram has hidden control characters. They can stop it from rendering.");
  }

  const statements = body.split("\n").filter((line) => !line.trimStart().startsWith("%%"));
  if (statements.some((line) => line.length > 200)) {
    warnings.push("A line is longer than 200 characters. Long labels can stretch the layout.");
  }
  warnings.push(...syntaxWarnings(family, statements));

  return { family, label, warnings, capability };
}

/** `end` used as the name of a node or a participant, by diagram type. */
const RESERVED_END: Partial<Record<DiagramFamily, RegExp>> = {
  flowchart:
    /^\s*end\s*(?:-->|---|-\.->|==>|~~~)|(?:-->|---|-\.->|==>|~~~)\s*end\s*$|\bend(?:[[({]|:::)/,
  sequenceDiagram: /^\s*end\s*(?:-->>?|->>?|--?x|--?\))|(?:-->>?|->>?|--?x|--?\))\s*end\s*:/,
};
/** A node shape whose text holds an opening bracket, as in `A[Order (new)]`. */
const BRACKET_IN_LABEL = /(?:[\w-](?:\[[[(/\\]?|\({1,3}\[?|\{{1,2})|\w>)[^"()[\]{}|]+[([{]/;

/** Mistakes that every Mermaid version refuses. */
function syntaxWarnings(family: DiagramFamily, statements: string[]): string[] {
  // Quoted text can hold anything.
  const lines = statements
    .join("\n")
    .replace(/"[^"]*"/g, '""')
    .split("\n");
  const warnings: string[] = [];
  const reservedEnd = RESERVED_END[family];
  if (reservedEnd && lines.some((line) => reservedEnd.test(line))) {
    warnings.push(
      "'end' closes a block in Mermaid, so links and messages cannot use it as a name. Use another name, such as finish."
    );
  }
  if (["flowchart", "swimlane"].includes(family) && lines.some((l) => BRACKET_IN_LABEL.test(l))) {
    warnings.push(
      'A label has brackets but no quotes, as in A[Order (new)]. Mermaid cannot read that. Put the label in quotes: A["Order (new)"].'
    );
  }
  return warnings;
}
