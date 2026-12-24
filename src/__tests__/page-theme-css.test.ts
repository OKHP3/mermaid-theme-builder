// @vitest-environment happy-dom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import * as overlays from "@/lib/family-theming";
import { buildPageThemeCss, DEFAULT_THEME_FILLS, pageThemeVariables } from "@/lib/page-theme-css";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import {
  referencedCssVariables,
  renderAsHost,
  SERIES_BOXES,
} from "./helpers/mermaid-css-references";

const base = BUILTIN_PALETTES[0];

function palette(name: string, colors: Record<string, string>): Palette {
  return {
    ...base,
    name,
    colors: Object.entries(colors).map(([key, value]) => ({ key, label: key, value })),
  };
}

/** The declarations of the block that starts with `selector`. */
function block(css: string, selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
  expect(start).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf("}", start));
}

describe("page theme variables against the installed Mermaid", () => {
  let referenced: Set<string>;
  beforeAll(async () => {
    referenced = await referencedCssVariables();
  }, 60_000);

  it("overrides the fixed fills that Mermaid's default theme writes", async () => {
    const svg = await renderAsHost("series-boxes", SERIES_BOXES);
    const fills = [...svg.matchAll(/<rect class="outer-path"[^>]*\sfill="([^"]+)"/g)];
    expect(new Set(fills.map((match) => match[1]))).toEqual(new Set(DEFAULT_THEME_FILLS));
  });

  it("matches the variable names in the installed Mermaid's output", async () => {
    const json = `${JSON.stringify([...referenced].sort(), null, 2)}\n`;
    await expect(json).toMatchFileSnapshot("../data/mermaid-css-variables.json");
  });

  it("emits every referenced name that the palette or an overlay sets", () => {
    for (const theme of BUILTIN_PALETTES) {
      const set = new Set(theme.colors.map((color) => color.key));
      for (const { id } of DIAGRAM_CAPABILITIES) {
        Object.keys(overlays.familyThemeOverlay(theme, id, "mermaid-13")).forEach((name) =>
          set.add(name)
        );
      }
      const emitted = pageThemeVariables(theme);
      expect(
        [...set].filter((name) => referenced.has(name) && !emitted[`--mermaid-${name}`])
      ).toEqual([]);
    }
  });

  it("never emits a name that no rendered diagram references", () => {
    for (const theme of BUILTIN_PALETTES) {
      const names = Object.keys(pageThemeVariables(theme)).map((n) => n.slice("--mermaid-".length));
      expect(names.filter((name) => !referenced.has(name))).toEqual([]);
    }
  });
});

describe("buildPageThemeCss", () => {
  const light = palette("Day", {
    primaryColor: "#112233",
    lineColor: "#2255aa",
    edgeLabelBackground: "#eeeeee",
  });
  const dark = palette("Night", { primaryColor: "#ddeeff" });

  it("writes one :root block with exact names when there is no dark theme", () => {
    const css = buildPageThemeCss(light);
    expect(block(css, ":root")).toContain("--mermaid-primaryColor: #112233;");
    expect(block(css, ":root")).toContain("--mermaid-signalColor: #2255aa;");
    expect(css).toContain('[fill="#fdf4ff"]');
    expect(css).not.toContain("@media");
    expect(css).toContain("Needs Mermaid 13");
  });

  it("follows the system setting", () => {
    const css = buildPageThemeCss(light, { dark });
    expect(css).toMatch(
      /@media \(prefers-color-scheme: dark\) \{\n {2}:root \{\n {4}--mermaid-primaryColor: #ddeeff;/
    );
    expect(css).not.toContain(".dark");
  });

  it("follows only the site's own switch when asked, so a dark device cannot override it", () => {
    const css = buildPageThemeCss(light, { dark, darkMode: "site" });
    expect(css).not.toContain("@media");
    for (const selector of [".dark", "data-theme", "data-bs-theme", "data-md-color-scheme"]) {
      expect(css).toContain(selector);
    }
    // Equal specificity, so source order decides.
    expect(css.indexOf(".dark,")).toBeGreaterThan(css.indexOf(":root"));
    expect(css.slice(css.indexOf(".dark,"))).toContain("--mermaid-primaryColor: #ddeeff;");
  });

  it("gives the default theme's series boxes the theme's node fill", () => {
    const vars = pageThemeVariables(base);
    const fill = vars["--mermaid-mainBkg"];
    expect(vars["--mermaid-mindmapSectionFill3"]).toBe(fill);
    expect(vars["--mermaid-timelineSlotFill11"]).toBe(fill);
  });

  it("clears a value that only the other theme sets", () => {
    const css = buildPageThemeCss(light, { dark });
    expect(css.slice(css.indexOf("@media"))).toContain("--mermaid-edgeLabelBackground: initial;");
  });

  it("leaves out palette lists, objects and names Mermaid does not read", () => {
    const vars = pageThemeVariables(base);
    for (const name of ["cScale0", "git0", "xyChart", "xyChartPlotColorPalette"]) {
      expect(vars).not.toHaveProperty([`--mermaid-${name}`]);
    }
  });

  it("leaves out a name that two diagram families set differently", () => {
    const spy = vi
      .spyOn(overlays, "familyThemeOverlay")
      .mockImplementation((_palette, family): Record<string, string> => {
        if (family === "flowchart") return { actorBkg: "#111111", signalColor: "#333333" };
        if (family === "gantt") return { actorBkg: "#222222", signalColor: "#333333" };
        return {};
      });
    const vars = pageThemeVariables(light);
    spy.mockRestore();
    expect(vars).not.toHaveProperty(["--mermaid-actorBkg"]);
    expect(vars["--mermaid-signalColor"]).toBe("#333333");
  });

  it("cannot be broken out of by a theme name or value", () => {
    const hostile = palette("x */ } body{display:none;} </style><script>", {
      primaryColor: "#fff; } body { display: none",
      secondaryColor: "url(https://example.com/a)",
      lineColor: "rgb(1, 2, 3); } body { display: none",
      fontFamily: 'Inter", sans-serif',
    });
    const css = buildPageThemeCss(hostile, { dark: hostile });
    expect(css.match(/\*\//g)).toHaveLength(1);
    expect(css).not.toMatch(/<\/style|<script|url\(|display:|--mermaid-(fontFamily|lineColor)\b/);
    expect(css).not.toContain("--mermaid-primaryColor");
    const body = css.slice(css.indexOf("*/") + 2);
    expect(body.match(/\{/g)).toHaveLength(body.match(/\}/g)!.length);
  });

  it("keeps a color in any form that CSS has", () => {
    const colors = { lineColor: "teal", primaryColor: "hsl(200, 50%, 40%)", mainBkg: "rgb(1 2 3)" };
    expect(pageThemeVariables(palette("Forms", colors))).toMatchObject({
      "--mermaid-lineColor": "teal",
      "--mermaid-primaryColor": "hsl(200, 50%, 40%)",
      "--mermaid-mainBkg": "rgb(1 2 3)",
    });
  });

  it("keeps a quoted font list", () => {
    const font = `"Recursive Variable", 'DM Sans', system-ui, sans-serif`;
    expect(pageThemeVariables(palette("Type", { fontFamily: font }))["--mermaid-fontFamily"]).toBe(
      font
    );
  });
});
