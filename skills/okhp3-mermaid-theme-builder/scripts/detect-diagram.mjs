/**
 * detect-diagram.mjs
 * Detect the diagram family of Mermaid code.
 * Usage: node scripts/detect-diagram.mjs <file>
 *        node scripts/detect-diagram.mjs --list   families, palettes and renderers
 */

import { isMain, readText, runScript } from "./lib/cli.mjs";
import {
  BPMN_PLUGIN_LINK,
  BUILTIN_PALETTES,
  DIAGRAM_CAPABILITIES,
  MERMAID_VERSION_VERIFIED,
  RENDERER_PROFILES,
} from "./lib/theme-core.mjs";
import { identifyDiagram } from "./lib/theme.mjs";

/**
 * @param {string} code - Mermaid code, with or without settings
 * @returns {{ family: string, keyword: string, confidence: 'high'|'low', warnings: string[] }}
 */
export function detectDiagramFamily(code) {
  if (!code || typeof code !== "string") {
    return { family: "unknown", keyword: "", confidence: "low", warnings: ["No code provided"] };
  }
  const { family, capability, warnings, bpmnPlugin } = identifyDiagram(code);
  if (bpmnPlugin) return { family, keyword: bpmnPlugin, confidence: "high", warnings };
  const declaration = capability && code.replace(/\r\n?/g, "\n").match(capability.declarations);
  const keyword = declaration?.[0].trim() ?? "";
  return { family, keyword, confidence: capability ? "high" : "low", warnings };
}

function list() {
  console.log(`Mermaid ${MERMAID_VERSION_VERIFIED}: ${DIAGRAM_CAPABILITIES.length} families`);
  console.log("id | name | stability | theme | classDef");
  for (const cap of DIAGRAM_CAPABILITIES) {
    console.log(
      `${cap.id} | ${cap.displayName} | ${cap.stability} | ${cap.themeConfidence} | ${cap.classDef}`
    );
  }
  console.log(
    `\nThemed here, drawn only by ${BPMN_PLUGIN_LINK.label} (${BPMN_PLUGIN_LINK.url}): process-map, and the older bpmn-beta`
  );
  console.log(`\n${BUILTIN_PALETTES.length} palettes\nid | name | use`);
  for (const palette of BUILTIN_PALETTES) {
    console.log(`${palette.id} | ${palette.name} | ${palette.description}`);
  }
  console.log(`\n${RENDERER_PROFILES.length} renderer profiles`);
  console.log("id | init | themeVariables | classDef | CSS | fonts | neo | handDrawn");
  for (const r of RENDERER_PROFILES) {
    console.log(
      [
        r.id,
        r.initDirectiveSupport,
        r.themeVariableSupport,
        r.classDefSupport,
        r.cssInjectionSupport,
        r.customFontSupport,
        r.looksSupported.neo,
        r.looksSupported.handDrawn,
      ].join(" | ")
    );
  }
}

if (isMain(import.meta.url)) {
  const [arg] = process.argv.slice(2);
  if (arg === "--list") list();
  else if (arg) runScript(() => console.log(JSON.stringify(detectDiagramFamily(readText(arg)))));
  else {
    console.error("Usage: node detect-diagram.mjs <file> | --list");
    process.exit(2);
  }
}
