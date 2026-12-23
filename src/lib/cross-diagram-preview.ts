import { EXAMPLE_CATALOG, type ExampleEntry } from "@/data/example-library";
import { DIAGRAM_CAPABILITIES, type DiagramCapability } from "@/data/mermaid-capabilities";
import { getRendererById, supportLabel } from "@/data/renderer-parity";
import { detectDiagram } from "@/lib/detector";
import type { MermaidLook } from "@/lib/theme-engine";

export interface DiagramSample {
  entry: ExampleEntry;
  capability: DiagramCapability;
}

/**
 * One gallery example for every diagram type a theme can style, in registry
 * order. The shortest example wins, because it stays legible as a thumbnail.
 */
export const CROSS_DIAGRAM_SAMPLES: DiagramSample[] = DIAGRAM_CAPABILITIES.flatMap((capability) => {
  // The version display has no colors to theme.
  if (capability.id === "info") return [];
  const [entry] = EXAMPLE_CATALOG.filter(
    ({ content }) => detectDiagram(content).family === capability.id
  ).sort((a, b) => a.content.length - b.content.length);
  return entry ? [{ entry, capability }] : [];
});

export function previewCompatibility(
  capability: DiagramCapability,
  rendererTarget: string,
  look: MermaidLook
) {
  const renderer = getRendererById(rendererTarget);
  return {
    family: capability.displayName,
    coverage: capability.styleStrategy === "full" ? "Full theme surface" : "Limited theme surface",
    destination: renderer?.displayName ?? "Choose a destination in Apply",
    colors: renderer ? supportLabel(renderer.themeVariableSupport) : "Not checked",
    look:
      capability.supportedLooks?.length && !capability.supportedLooks.includes(look)
        ? "Not supported by this family"
        : renderer
          ? supportLabel(renderer.looksSupported[look])
          : "Not checked",
    fonts: renderer ? supportLabel(renderer.customFontSupport) : "Not checked",
    externalValidation: "External renderer not validated",
  };
}
