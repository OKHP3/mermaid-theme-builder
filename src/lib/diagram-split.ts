import { DIAGRAM_CAPABILITIES, type DiagramFamily } from "@/data/mermaid-capabilities";

export interface SplitDiagram {
  index: number;
  label: string;
  content: string;
}

/** `process-map` starts a diagram for the BPMN plugin. Only a bare header line counts. */
const BPMN_HEADER = /^(?:process-map|bpmn-beta)(?:\s+(?:TB|TD|BT|LR|RL))?\s*;?\s*(?:%%.*)?$/i;

interface Declaration {
  family: DiagramFamily | "bpmn-plugin";
  keyword: string;
}

function declarationAt(
  line: string,
  previousFamily?: Declaration["family"]
): Declaration | undefined {
  const keyword = /^[\w-]+/.exec(line)?.[0];
  if (!keyword) return;

  if (BPMN_HEADER.test(line)) return { family: "bpmn-plugin", keyword };

  const suffix = line.slice(keyword.length);
  // A declaration keyword can also be the source node of a flowchart or process edge.
  if (
    (previousFamily === "flowchart" || previousFamily === "bpmn-plugin") &&
    /^\s+(?:[\w-]+@)?(?:[<ox]?(?:--|==|-\.)|~~|\.\.)/.test(suffix)
  ) {
    return;
  }
  // A YAML key can share a spelling with a Mermaid declaration.
  if (previousFamily === "json" && /:(?:\s|$)/.test(suffix)) return;
  if (suffix && !/^[\s;:]/.test(suffix)) return;

  const capability = DIAGRAM_CAPABILITIES.find(({ declarations }) => declarations.test(line));
  return capability ? { family: capability.id, keyword } : undefined;
}

/** Split a pasted buffer at known, unindented Mermaid declarations. */
export function splitDiagrams(code: string): SplitDiagram[] {
  if (!code.trim()) return [{ index: 0, label: "Diagram 1", content: code }];

  const normalized = code.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const boundaries: Array<Declaration & { start: number }> = [];
  let seenContent = false;
  let preambleStart: number | undefined;
  let inDirective = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const previousFamily = boundaries.at(-1)?.family;

    if (inDirective) {
      inDirective = !trimmed.includes("}%%");
      continue;
    }

    if (!trimmed) continue;

    if (trimmed === "---" && (!previousFamily || seenContent)) {
      const end = lines.findIndex((candidate, index) => index > i && /^---\s*$/.test(candidate));
      if (end !== -1) {
        preambleStart ??= i;
        i = end;
        continue;
      }
    }

    if (trimmed.startsWith("%%")) {
      if (trimmed.startsWith("%%{")) {
        preambleStart ??= i;
        inDirective = !trimmed.includes("}%%");
      } else if (previousFamily) {
        seenContent = true;
      }
      continue;
    }

    const declaration = declarationAt(
      line,
      preambleStart === undefined ? previousFamily : undefined
    );
    if (declaration && (!previousFamily || seenContent)) {
      const start = previousFamily ? (preambleStart ?? i) : 0;
      boundaries.push({ ...declaration, start });
      seenContent = declaration.family === "info";
    } else if (previousFamily) {
      seenContent = true;
    }
    preambleStart = undefined;
  }

  if (boundaries.length <= 1) return [{ index: 0, label: "Diagram 1", content: normalized }];

  return boundaries.map(({ start, keyword }, index) => ({
    index,
    label: `${index + 1}. ${keyword}`,
    content: lines
      .slice(start, boundaries[index + 1]?.start)
      .join("\n")
      .trim(),
  }));
}
