import { describe, expect, it } from "vitest";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { buildPreflightReport } from "@/pages/tabs/apply/PreflightPanel";

const items = (id: string) =>
  buildPreflightReport({
    family: "flowchart",
    capability: null,
    rendererProfile: undefined,
    look: "classic",
    selectedPalette: BUILTIN_PALETTES.find((palette) => palette.id === id)!,
    outputFormat: "init-directive",
  }).items;
const item = (id: string, feature: string) => items(id).find((entry) => entry.feature === feature);

describe("preflight readability items", () => {
  it("passes a readable theme and flags an unreadable one", () => {
    expect(item("askjamie", "Readability")?.status).toBe("preserved");
    expect(item("ocean-depth", "Readability")).toMatchObject({
      status: "degraded",
      detail: "Some text in this theme is hard to read",
      editTheme: true,
    });
  });

  it("warns about the page only for a dark background", () => {
    expect(item("slate-ember", "Dark background")?.detail).toContain("needs a dark page");
    expect(item("askjamie", "Dark background")).toBeUndefined();
  });
});
