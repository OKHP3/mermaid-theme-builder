import { beforeAll, describe, expect, it } from "vitest";
import { createMermaid } from "mermaid";
import elk from "@mermaid-js/layout-elk";
import { EXAMPLE_CATALOG } from "@/data/example-library";
import { COLOR_KEYS } from "@/lib/color-coverage";
import { detectDiagram, normalizeDiagramDeclaration } from "@/lib/detector";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import { generateThemedCode, type MermaidLook } from "@/lib/theme-engine";

// Which keys a palette leaves out changes what Mermaid derives from the others,
// so measure one palette that sets every color and one that sets only the core ones.
const builtin = (id: string) => BUILTIN_PALETTES.find((palette) => palette.id === id)!;
const SHAPES = { all: builtin("overkill-hill"), core: builtin("ocean-depth") };
// Looks draw with different variables. A color counts as used if any of these changes.
const LOOKS = ["classic", "neo"] as const;
// Two probes, because a color derived from one probe can land on the same result as before.
const PROBES = ["#ff00fe", "#013f02"];

function withColor(palette: Palette, key: string, value: string): Palette {
  const colors = palette.colors.some((color) => color.key === key)
    ? palette.colors.map((color) => (color.key === key ? { ...color, value } : color))
    : [...palette.colors, { key, label: key, value }];
  return { ...palette, colors };
}

const mermaid = createMermaid();

async function render(palette: Palette, look: MermaidLook, content: string): Promise<string> {
  const code = generateThemedCode(content, {
    palette,
    diagramFamily: detectDiagram(content).family,
    configTarget: "mermaid-13",
    look,
    includeMetaComments: false,
    includeBadge: false,
  });
  return (await mermaid.render("coverage", normalizeDiagramDeclaration(code))).svg;
}

describe("Measured color coverage", () => {
  beforeAll(async () => {
    await mermaid.registerPlugins([elk]);
    mermaid.initialize({
      startOnLoad: false,
      deterministic: true,
      output: { cssVariables: false },
    } as Parameters<typeof mermaid.initialize>[0]);
  });

  it("matches what the installed Mermaid draws", async () => {
    const examples = new Map<string, string[]>();
    for (const { content } of EXAMPLE_CATALOG) {
      const { family } = detectDiagram(content);
      examples.set(family, [...(examples.get(family) ?? []), content]);
    }

    const baselines = new Map<string, string>();
    let version = "";
    async function changes(family: string, key: string, palette: Palette): Promise<boolean> {
      for (const look of LOOKS) {
        for (const [index, content] of examples.get(family)!.entries()) {
          const id = `${look} ${family} ${index} ${palette.id}`;
          let baseline = baselines.get(id);
          if (baseline === undefined) {
            baseline = await render(palette, look, content);
            baselines.set(id, baseline);
            version ||= /data-mermaid-version="([^"]+)"/.exec(baseline)?.[1] ?? "";
          }
          for (const probe of PROBES) {
            const probed = await render(withColor(palette, key, probe), look, content);
            if (probed !== baseline) return true;
          }
        }
      }
      return false;
    }

    const families: Record<string, Record<keyof typeof SHAPES, string[]>> = {};
    for (const family of [...examples.keys()].sort()) {
      families[family] = { all: [], core: [] };
      for (const shape of ["all", "core"] as const) {
        for (const key of [...COLOR_KEYS].sort()) {
          if (await changes(family, key, SHAPES[shape])) families[family][shape].push(key);
        }
      }
    }

    expect(version).not.toBe("");
    const json = `${JSON.stringify({ mermaid: version, families }, null, 2)}\n`;
    await expect(json).toMatchFileSnapshot("../data/color-coverage.json");
  }, 60_000);
});
