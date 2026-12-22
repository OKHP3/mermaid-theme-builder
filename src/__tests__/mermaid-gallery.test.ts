// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { EXAMPLE_CATALOG } from "@/data/example-library";
import { MERMAID_VERSION_VERIFIED } from "@/data/mermaid-capabilities";
import { detectDiagram } from "@/lib/detector";
import { renderDiagram } from "@/lib/mermaid-renderer";
import { BRAND_PALETTES } from "@/lib/palettes";
import { generateThemedCode } from "@/lib/theme-engine";

describe("Gallery through the shipped renderer", () => {
  it.each(EXAMPLE_CATALOG)("renders the themed $id example", async ({ id, content }) => {
    const diagramFamily = detectDiagram(content).family;
    expect(diagramFamily).not.toBe("unknown");
    const code = generateThemedCode(content, {
      palette: BRAND_PALETTES[0],
      diagramFamily,
      includeMetaComments: true,
      includeBadge: false,
    });
    const { svg, warnings } = await renderDiagram(`gallery-${id}`, code);
    expect(svg).toContain(`data-mermaid-version="${MERMAID_VERSION_VERIFIED}"`);
    expect(svg).toMatch(/aria-label(?:ledby)?=|<title\b/);
    expect(warnings.filter((warning) => warning.code.startsWith("CONFIG_"))).toEqual([]);
  });
});
