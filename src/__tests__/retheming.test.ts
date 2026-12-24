import { describe, expect, it } from "vitest";
import { SYNTAX_GUIDES } from "@/data/syntax-guides";
import type { DiagramFamily } from "@/lib/detector";
import { removeThemeSettings } from "@/lib/earlier-export";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const theme = (id: string) => BUILTIN_PALETTES.find((palette) => palette.id === id)!;
const themed = (source: string, id: string, options: Partial<ExportOptions>) =>
  generateThemedCode(source, {
    palette: theme(id),
    diagramFamily: "flowchart",
    includeMetaComments: false,
    includeBadge: true,
    ...options,
  });

describe("a second theme", () => {
  const cases = (["mermaid-13", "any-version", "legacy"] as const).flatMap((configTarget) =>
    (["init-directive", "frontmatter"] as const).map((outputFormat) => ({
      configTarget,
      outputFormat,
    }))
  );

  it.each(cases)("leaves nothing of the first in $outputFormat for $configTarget", (options) => {
    for (const [family, { sample }] of Object.entries(SYNTAX_GUIDES)) {
      const all = { ...options, diagramFamily: family as DiagramFamily };
      const first = themed(sample, "overkill-hill", all);
      expect(themed(first, "askjamie", all), family).toBe(themed(sample, "askjamie", all));
    }
  });

  it.each([
    ["c4Diagram", '{"c4": {"person_bg_color": "#123456"}}', /"person_bg_color": ?"#123456"/],
    ["sankey", '{"sankey": {"nodeColors": {"Rent": "#123456"}}}', /"Rent": ?"#123456"/],
  ] as const)("keeps a color that the author chose in a %s", (diagramFamily, config, color) => {
    const source = `%%{init: ${config}}%%\n${SYNTAX_GUIDES[diagramFamily].sample}`;
    const first = themed(source, "overkill-hill", { diagramFamily });
    expect(first).toMatch(color);
    expect(themed(first, "askjamie", { diagramFamily })).toMatch(color);
  });

  it("drops the layout that releases before 0.13 wrote for a named host", () => {
    const vars = '"themeVariables": {"primaryColor": "#111827"}';
    const earlier = `%%{init: {"theme": "base", "look": "classic", "layout": "dagre", ${vars}}}%%\n`;
    const code = (diagramFamily: "flowchart" | "swimlane", source: string) =>
      themed(source + SYNTAX_GUIDES[diagramFamily].sample, "askjamie", {
        diagramFamily,
        configTarget: "legacy",
      });
    const marked =
      earlier +
      "%% Created with: Mermaid Theme Builder by OverKill Hill P³\n%% Tool Version: 0.12.0\n";
    expect(code("swimlane", marked)).toBe(code("swimlane", ""));
    expect(code("swimlane", earlier)).toContain('"layout": "dagre"');
    expect(code("flowchart", earlier)).toContain('"layout": "dagre"');
    // Without a theme next to it, the layout is the author's.
    expect(code("swimlane", '%%{init: {"layout": "dagre"}}%%\n')).toContain('"layout": "dagre"');
  });
});

describe("removing a theme", () => {
  it.each(Object.entries(SYNTAX_GUIDES))("gives back the %s without it", (family, { sample }) => {
    const code = themed(sample, "overkill-hill", {
      diagramFamily: family as DiagramFamily,
      includeMetaComments: true,
      configTarget: "mermaid-13",
    });
    expect(removeThemeSettings(code)).toBe(sample.trimEnd());
  });
});
