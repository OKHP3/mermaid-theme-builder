import { inspectDeclaration, type BpmnPluginWord } from "./detector";

/** The sister project that draws `process-map` diagrams. Theme Builder does not register it. */
export const BPMN_PLUGIN_LINK = {
  label: "BPMN for Mermaid",
  url: "https://okhp3.github.io/mermaid-diagram-bpmn/",
};

const OPENING_FENCE = /^\s*(?:`{3,}|~{3,})[^\r\n]*\r?\n/;

/** The first word of a diagram that needs the plugin. Also reads a diagram still in its fence. */
export function bpmnPluginWord(code: string): BpmnPluginWord | undefined {
  return inspectDeclaration(code.replace(OPENING_FENCE, "")).bpmnPlugin;
}

/** Shown wherever someone brings a diagram that only the plugin can draw. */
export function bpmnPluginNote(word: BpmnPluginWord): string {
  return `This ${word} diagram needs the BPMN for Mermaid plugin, which Theme Builder does not include.`;
}
