import { describe, expect, it } from "vitest";
import { getCapabilityById } from "@/data/mermaid-capabilities";
import { getRendererById } from "@/data/renderer-parity";
import type { DiagramFamily } from "@/lib/detector";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import { buildPreflightReport } from "@/pages/tabs/apply/PreflightPanel";

const theme = (id: string) => BUILTIN_PALETTES.find((palette) => palette.id === id)!;
const itemsFor = (selectedPalette: Palette, family: DiagramFamily = "flowchart", renderer = "") =>
  buildPreflightReport({
    family,
    capability: null,
    rendererProfile: getRendererById(renderer),
    look: "classic",
    selectedPalette,
    outputFormat: "init-directive",
  }).items;
const items = (id: string, family?: DiagramFamily, renderer?: string) =>
  itemsFor(theme(id), family, renderer);
const item = (id: string, feature: string) => items(id).find((entry) => entry.feature === feature);

describe("preflight legibility items", () => {
  it("passes a readable theme and flags an unreadable one", () => {
    expect(item("askjamie", "Legibility")?.status).toBe("preserved");
    const paleTitles = {
      ...theme("askjamie"),
      colors: theme("askjamie").colors.map((c) =>
        c.key === "titleColor" ? { ...c, value: "#e8e0d8" } : c
      ),
    };
    expect(itemsFor(paleTitles).find((entry) => entry.feature === "Legibility")).toMatchObject({
      status: "degraded",
      detail: "Some text in this theme is hard to read",
      editTheme: true,
    });
  });

  it("warns about the page only for a dark background", () => {
    expect(item("slate-ember", "Dark background")?.detail).toContain("needs a dark page");
    expect(item("askjamie", "Dark background")).toBeUndefined();
  });

  it("says when a host export reads on light and dark pages", () => {
    const features = (family: DiagramFamily, renderer?: string) =>
      items("slate-ember", family, renderer).map((entry) => entry.feature);
    expect(features("sequenceDiagram", "github")).toContain("Light and dark pages");
    expect(features("sequenceDiagram", "github")).not.toContain("Dark background");
    expect(features("sequenceDiagram")).toContain("Dark background");
    expect(features("flowchart", "github")).toContain("Light and dark pages");
    // Class diagrams write titles in the color of the text in their boxes.
    expect(features("classDiagram", "github")).toContain("Dark background");
  });
});

const KNOWN_HOSTS = ["github", "gitlab", "obsidian", "cli", "notion", "m365-loop"];

describe("preflight centered legend item", () => {
  const listed = (family: DiagramFamily, renderer?: string) =>
    items("askjamie", family, renderer).some(({ feature }) =>
      feature.startsWith("Centered legend")
    );

  it("names the risk for a pie only where the host's version is not confirmed", () => {
    expect(listed("pie", "confluence")).toBe(true);
    for (const host of [...KNOWN_HOSTS, "mermaid-live", undefined]) {
      expect(listed("pie", host), host).toBe(false);
    }
    expect(listed("flowchart", "confluence")).toBe(false);
  });
});

describe("preflight Mermaid version item", () => {
  const flagged = (family: DiagramFamily, renderer: string) =>
    buildPreflightReport({
      family,
      capability: getCapabilityById(family) ?? null,
      rendererProfile: getRendererById(renderer),
      look: "classic",
      selectedPalette: BUILTIN_PALETTES[0],
      outputFormat: "init-directive",
    }).items.find((entry) => entry.detail.includes("needs Mermaid"));

  it("flags a type that the host's Mermaid cannot draw", () => {
    expect(flagged("json", "github")?.detail).toBe(
      "This type needs Mermaid 13.0.0. GitHub runs 12.4.1, so it will not draw there."
    );
    expect(flagged("zenuml", "github")?.status).toBe("unsupported");
  });

  it("stays quiet for a type the host draws, and for a host whose version is unknown", () => {
    expect(flagged("cynefin", "github")).toBeUndefined();
    expect(flagged("flowchart", "gitlab")).toBeUndefined();
    expect(flagged("json", "confluence")).toBeUndefined();
  });
});

describe("preflight front matter item", () => {
  const listed = (renderer: string, outputFormat: "init-directive" | "frontmatter") =>
    buildPreflightReport({
      family: "flowchart",
      capability: null,
      rendererProfile: getRendererById(renderer),
      look: "classic",
      selectedPalette: BUILTIN_PALETTES[0],
      outputFormat,
    }).items.some(({ feature }) => feature.startsWith("YAML front matter"));

  it("warns only where the host's own theme changes a theme in front matter", () => {
    expect(listed("notion", "frontmatter")).toBe(true);
    expect(listed("notion", "init-directive")).toBe(false);
    expect(listed("m365-loop", "frontmatter")).toBe(false);
  });
});

describe("preflight line length item", () => {
  const long = `flowchart TD\n  A["${"x".repeat(240)}"]`;
  const lineItem = (renderer: string, exportCode: string) =>
    buildPreflightReport({
      family: "flowchart",
      capability: null,
      rendererProfile: getRendererById(renderer),
      look: "classic",
      selectedPalette: theme("askjamie"),
      outputFormat: "init-directive",
      exportCode,
    }).items.find(({ feature }) => feature.startsWith("Line length"));

  it("names the host, its limit and the line that is too long", () => {
    const found = lineItem("m365-loop", long);
    expect(found?.status).toBe("unsupported");
    expect(found?.detail).toContain(
      "Loop refuses a diagram with any line over 200 characters. Line 2 of the styled code has 247"
    );
  });

  it("accepts a line at the limit, and any line on other hosts", () => {
    expect(lineItem("m365-loop", "x".repeat(200))).toBeUndefined();
    expect(lineItem("m365-loop", "x".repeat(201))).toBeDefined();
    expect(lineItem("github", long)).toBeUndefined();
    expect(lineItem("", long)).toBeUndefined();
  });
});
