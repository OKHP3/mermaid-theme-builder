import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { RENDERER_PROFILES, supportLabel } from "@/data/renderer-parity";
import { BRAND_PALETTES } from "@/lib/palettes";

const LOOKS = { classic: "Classic", neo: "Neo", handDrawn: "Hand-drawn" };
const CLASSES = { full: "Full", limited: "Limited", none: "None" };

/** The first table after `heading`, without the padding that an editor may add. */
function tableIn(file: string, heading = "# "): string[] {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const from = lines.findIndex((line) => line.startsWith(heading));
  const start = lines.findIndex((line, i) => i > from && line.startsWith("|"));
  const length = lines.slice(start).findIndex((line) => !line.startsWith("|"));
  return lines.slice(start, start + length).map((line) => line.replace(/\s*\|\s*/g, "|"));
}

const row = (cells: string[]) => `|${cells.join("|")}|`;
const table = (header: string[], rows: string[][]) => [
  row(header),
  row(header.map(() => "---")),
  ...rows.map(row),
];

describe("tables in the docs", () => {
  it("lists every diagram type as the registry has it", () => {
    expect(tableIn("docs/mermaid-capability-registry.md")).toEqual(
      table(
        ["Type", "ID", "Since Mermaid", "Classes", "Looks", "What takes the theme"],
        DIAGRAM_CAPABILITIES.map((type) => [
          type.displayName,
          `\`${type.id}\``,
          type.minMermaidVersion === "10.0.0" ? "10 or older" : `${type.minMermaidVersion}`,
          CLASSES[type.classDef],
          type.supportedLooks
            .filter((look) => look !== "classic")
            .map((look) => LOOKS[look])
            .join(", ") || "None",
          type.notes,
        ])
      )
    );
  });

  it.each(BRAND_PALETTES)("lists the colors of $name as the app has them", ({ id, colors }) => {
    expect(tableIn("docs/brand-presets.md", `**ID:** \`${id}\``)).toEqual(
      table(
        ["Role", "Key", "Value"],
        colors.map(({ label, key, value }) => [label, `\`${key}\``, `\`${value}\``])
      )
    );
  });

  it("lists every destination as the app has it", () => {
    expect(tableIn("docs/renderer-compatibility.md")).toEqual(
      table(
        [
          "Destination",
          "Mermaid",
          "Init directive",
          "Theme variables",
          "Classes",
          "CSS",
          "Custom fonts",
          "Neo",
          "Hand-drawn",
        ],
        RENDERER_PROFILES.map((host) => [
          host.displayName,
          host.mermaidVersionApprox,
          ...[
            host.initDirectiveSupport,
            host.themeVariableSupport,
            host.classDefSupport,
            host.cssInjectionSupport,
            host.customFontSupport,
            host.looksSupported.neo,
            host.looksSupported.handDrawn,
          ].map(supportLabel),
        ])
      )
    );
  });
});
