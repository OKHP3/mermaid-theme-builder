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
      configTarget: "mermaid-13",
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

describe("renderer options", () => {
  const code = "flowchart LR\n  A --> B\n  A --> C";

  it("writes plain colors for files, because converters paint CSS variables black", async () => {
    const live = await renderDiagram("live", code);
    const file = await renderDiagram("file", code, { staticColors: true });
    expect(live.svg).toContain("var(--mermaid-");
    expect(file.svg).not.toMatch(/var\(|color-mix\(|light-dark\(/);
  });

  it("draws what the destination draws when a diagram leaves its look open", async () => {
    const { createMermaid } = await import("mermaid");
    const page = createMermaid();
    page.initialize({ startOnLoad: false });
    const paths = (svg: string) => svg.match(/ d="[^"]+"/g);
    const host = await page.render("host", code);
    expect(paths((await renderDiagram("a", code)).svg)).toEqual(paths(host.svg));

    const legacy = await renderDiagram("b", code, { target: "legacy" });
    expect(paths(legacy.svg)).not.toEqual(paths(host.svg));
  });
});
