import { DIAGRAM_CAPABILITIES, type DiagramFamily } from "@/data/mermaid-capabilities";
import { embeddedBlocks } from "./embedded-blocks";
import { canEmbed } from "./embedded-diagrams";

export interface SplitDiagram {
  index: number;
  label: string;
  content: string;
}

/** `process-map` starts a diagram for the BPMN plugin. Only a bare header line counts. */
const BPMN_HEADER = /^(?:process-map|bpmn-beta)(?:\s+(?:TB|TD|BT|LR|RL))?\s*;?\s*(?:%%.*)?$/i;
/** `start s1`, `task:user t1` or `accTitle: Name`: how the first line of a process begins. */
const PROCESS_STATEMENT =
  /^\s*(?:start|intermediate|throw|boundary|end|task|subprocess|call|pool|lane|group|xor|and|or|event-gateway|complex|note|data|store|title|accTitle|accDescr)(?:\s*[:{]|\s+["\w])/;

/** A flowchart can hold a node named `process-map`, so look at the line after it too. */
function startsProcess(lines: string[], index: number): boolean {
  if (!BPMN_HEADER.test(lines[index])) return false;
  if (/^[\w-]+\s+[A-Z]{2}\b/i.test(lines[index])) return true;
  const next = lines.slice(index + 1).find((line) => line.trim() && !/^\s*%%/.test(line));
  return next !== undefined && PROCESS_STATEMENT.test(next);
}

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
      const fenceAfter = (row: number) =>
        lines.findIndex((line, index) => index > row && /^---\s*$/.test(line));
      let end = fenceAfter(i);
      // With nothing above it, a second fence can also start the settings.
      const next = lines.slice(end + 1).find((line) => !/^\s*(?:%%|$)/.test(line));
      if (
        end > i &&
        !lines
          .slice(i + 1, end)
          .join("")
          .trim() &&
        next &&
        !BPMN_HEADER.test(next) &&
        !declarationAt(next)
      ) {
        end = Math.max(end, fenceAfter(end));
      }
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

    // A diagram inside this one belongs to it. Look from here, so that a block left open above
    // cannot hide it.
    const block =
      previousFamily &&
      previousFamily !== "bpmn-plugin" &&
      canEmbed(previousFamily) &&
      /\bmermaid\s/.test(line)
        ? embeddedBlocks(lines.slice(i))[0]
        : undefined;
    if (block?.open === 0 && i + block.close < lines.length) {
      i += block.close;
      seenContent = true;
      preambleStart = undefined;
      continue;
    }

    const startsDiagram = !previousFamily || preambleStart !== undefined;
    const isProcess = startsDiagram ? BPMN_HEADER.test(line) : startsProcess(lines, i);
    const declaration: Declaration | undefined = isProcess
      ? { family: "bpmn-plugin", keyword: /^[\w-]+/.exec(line)![0] }
      : declarationAt(line, startsDiagram ? undefined : previousFamily);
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
      .trimStart()
      // A space at the end of the last line can matter, as in a Wardley map.
      .replace(/\n\s*$/, ""),
  }));
}
