import { EXAMPLE_CATALOG, type ExampleEntry } from "@/data/example-library";
import { DIAGRAM_CAPABILITIES, type DiagramCapability } from "@/data/mermaid-capabilities";
import { getRendererById, supportLabel } from "@/data/renderer-parity";
import { detectDiagram } from "@/lib/detector";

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

/** What the chosen destination does with the theme, for the caption above the samples. */
export function previewCompatibility(rendererTarget: string) {
  const renderer = getRendererById(rendererTarget);
  return {
    destination: renderer?.displayName ?? "Choose a destination in Apply",
    colors: renderer ? supportLabel(renderer.themeVariableSupport) : "Not checked",
    fonts: renderer ? supportLabel(renderer.customFontSupport) : "Not checked",
    externalValidation: "External renderer not validated",
  };
}
