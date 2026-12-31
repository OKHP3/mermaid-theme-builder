import { describe, expect, it } from "vitest";
import { bpmnPluginHeader } from "@/lib/bpmn-plugin";
import { contrastRatioOf } from "@/lib/contrast";
import { BRAND_PALETTES, UTILITY_PALETTES } from "@/lib/palettes";
import type { ExportOptions } from "@/lib/theme-engine";

const map = 'process-map\n  start s "Go"';
const options = (changes: Partial<ExportOptions> = {}): ExportOptions => ({
  palette: BRAND_PALETTES[0],
  diagramFamily: "unknown",
  includeMetaComments: true,
  includeBadge: true,
  ...changes,
});
const settingsOf = (header = "") => JSON.parse(header.slice("%%{init: ".length, -"}%%".length));

describe("a header for the BPMN plugin", () => {
  it.each([...BRAND_PALETTES, ...UTILITY_PALETTES])("gives $name colors that read", (palette) => {
    const { theme, themeVariables: v } = settingsOf(bpmnPluginHeader(map, options({ palette })));
    expect(theme).toBe("base");
    // The plugin has one ink for every label, and outlines carry the meaning of the shapes.
    const ink = v.textColor ?? v.primaryTextColor;
    for (const fill of [v.background, v.mainBkg, v.clusterBkg]) {
      expect(contrastRatioOf(ink, fill)).toBeGreaterThanOrEqual(4.5);
    }
    for (const line of [v.nodeBorder, v.lineColor]) {
      expect(contrastRatioOf(line, v.background)).toBeGreaterThanOrEqual(3);
    }
  });

  it("is one header, without the diagram, comments or badge", () => {
    expect(bpmnPluginHeader(map, options())).toMatch(/^%%\{init: [^\n]*\}%%$/);
  });

  it("stays the same whatever look, family or destination is chosen", () => {
    const chosen = options({ look: "neo", diagramFamily: "flowchart", rendererTarget: "github" });
    expect(bpmnPluginHeader(map, chosen)).toBe(bpmnPluginHeader(map, options()));
  });

  it("keeps the author's other settings and replaces the theme", () => {
    const code = `%%{init: {"theme": "forest", "securityLevel": "strict", "fontSize": 18}}%%\n${map}`;
    const settings = settingsOf(bpmnPluginHeader(code, options()));
    expect(settings).toMatchObject({ theme: "base", fontSize: 18 });
  });

  it("keeps a title in front matter", () => {
    const code = `---\ntitle: Go\n---\n${map}`;
    const header = bpmnPluginHeader(code, options({ outputFormat: "frontmatter" }));
    expect(header).toMatch(/^---\ntitle: Go\nconfig:\n[\s\S]*mainBkg[\s\S]*\n---$/);
  });

  it("reads an older or fenced diagram", () => {
    const header = bpmnPluginHeader(map, options());
    expect(bpmnPluginHeader('bpmn-beta\n  start s "Go"', options())).toBe(header);
    expect(bpmnPluginHeader("```mermaid\n" + map + "\n```", options())).toBe(header);
  });

  it.each([
    ["another type", "flowchart LR\n  a --> b"],
    ["settings that cannot be read", `%%{init: {"theme": }}%%\n${map}`],
  ])("is not offered for %s", (_, code) => {
    expect(bpmnPluginHeader(code, options())).toBeUndefined();
  });
});
