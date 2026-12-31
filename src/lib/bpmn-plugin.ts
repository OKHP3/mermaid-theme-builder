import { inspectDeclaration, type BpmnPluginWord } from "./detector";
import { readDiagramSource } from "./author-settings";
import { generateThemeHeader, type ExportOptions } from "./theme-engine";

/** The sister project that draws `process-map` diagrams. Theme Builder does not register it. */
export const BPMN_PLUGIN_LINK = {
  label: "BPMN for Mermaid",
  url: "https://okhp3.github.io/mermaid-diagram-bpmn/",
};

const OPENING_FENCE = /^\s*(?:`{3,}|~{3,})[^\r\n]*\r?\n/;
const withoutFence = (code: string) => code.replace(OPENING_FENCE, "");

/** The first word of a diagram that needs the plugin. Also reads a diagram still in its fence. */
export function bpmnPluginWord(code: string): BpmnPluginWord | undefined {
  return inspectDeclaration(withoutFence(code)).bpmnPlugin;
}

/** Shown wherever someone brings a diagram that only the plugin can draw. */
export function bpmnPluginNote(word: BpmnPluginWord): string {
  return `This ${word} diagram needs the BPMN for Mermaid plugin, which Theme Builder does not include.`;
}

/**
 * The theme on its own, for a diagram that only the plugin can draw. It keeps the author's other
 * settings. The plugin draws one look and needs Mermaid 13, whatever Apply is set to.
 */
export function bpmnPluginHeader(code: string, options: ExportOptions): string | undefined {
  if (!bpmnPluginWord(code)) return;
  const source = readDiagramSource(withoutFence(code));
  // Settings that cannot be read would be lost, so the author has to repair them first.
  if (source.settings.unparsedRoot || source.settings.unreadable) return;
  return generateThemeHeader(source, {
    ...options,
    diagramFamily: "unknown",
    configTarget: "mermaid-13",
    look: "classic",
  });
}
