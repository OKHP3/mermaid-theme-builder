import mermaid from "mermaid";
import { describe, expect, it } from "vitest";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, TOOL_URL } from "@/lib/theme-engine";

const diagram = `flowchart LR
  MTB_ATTR[Customer] --> B[Receipt]
  B --> MTB_ATTR_1[Archive]
  style MTB_ATTR fill:#fff
  click MTB_ATTR "https://example.com/orders" _blank
  classDef mtb_watermark fill:#fafafa
  class MTB_ATTR mtb_watermark
  _mtb_attr[Author note]`;

function theme(code: string, includeBadge: boolean, customThemeName = "Sample") {
  return generateThemedCode(code, {
    palette: BUILTIN_PALETTES[0],
    diagramFamily: "flowchart",
    configTarget: "mermaid-13",
    includeBadge,
    includeMetaComments: false,
    customThemeName,
  });
}

describe("attribution badges preserve author content", () => {
  it("retains author nodes, links, and styles that use badge names", async () => {
    const output = theme(diagram, false);
    expect(output.endsWith(diagram)).toBe(true);
    await expect(mermaid.parse(output)).resolves.toMatchObject({ diagramType: "flowchart-v2" });
  });

  it("adds one badge with free names and removes it cleanly when themed again", async () => {
    const first = theme(diagram, true);
    expect(first).toContain(diagram);
    expect(first).toContain('MTB_ATTR_2(["Styled with Sample via Mermaid Theme Builder"])');
    expect(first).toContain("class MTB_ATTR_2 mtb_watermark_2");
    expect(theme(first, true)).toBe(first);

    const renamed = theme(first, true, "Second");
    expect(renamed).toContain(diagram);
    expect(renamed.match(/Styled with .* via Mermaid Theme Builder/g)).toEqual([
      "Styled with Second via Mermaid Theme Builder",
    ]);
    expect(theme(renamed, false)).toBe(theme(diagram, false));
    await expect(mermaid.parse(renamed)).resolves.toBeTruthy();
  });

  it("recognizes a complete legacy badge", () => {
    const withoutBadge = "flowchart LR\n  A --> B";
    const oldExport = `${withoutBadge}
    _mtb_attr["Themed with Mermaid Theme Builder · Sample"]
    style _mtb_attr fill:#181f26,stroke:#c46a2c,color:#e5e7eb,font-size:9px,opacity:0.7
    click _mtb_attr href "${TOOL_URL}" _blank`;
    expect(theme(oldExport, false)).toBe(theme(withoutBadge, false));
  });

  it("chooses a free class name even when the default badge node name is unused", () => {
    const classOnly = "flowchart LR\n  A --> B\n  classDef mtb_watermark fill:#fafafa";
    const output = theme(classOnly, true);
    expect(output).toContain(classOnly);
    expect(output).toContain("class MTB_ATTR_1 mtb_watermark_1");
  });

  it("recognizes the old badge without a link on a non-flowchart", () => {
    const source = "sequenceDiagram\n  A->>B: Order received";
    const withOldBadge = `${source}
    MTB_ATTR(["Styled with Sample via Mermaid Theme Builder"])
    classDef mtb_watermark fill:none,stroke:#888,stroke-width:1px,color:#888,font-size:10px
    class MTB_ATTR mtb_watermark`;
    const output = generateThemedCode(withOldBadge, {
      palette: BUILTIN_PALETTES[0],
      diagramFamily: "sequenceDiagram",
      configTarget: "mermaid-13",
      includeBadge: false,
      includeMetaComments: false,
    });
    expect(output.endsWith(source)).toBe(true);
  });
});
