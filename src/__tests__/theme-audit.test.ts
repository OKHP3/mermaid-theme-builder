import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import { auditTheme } from "@/lib/theme-audit";

const withColors = (colors: Record<string, string>): Palette => ({
  ...BUILTIN_PALETTES[0],
  colors: Object.entries(colors).map(([key, value]) => ({ key, label: key, value })),
});
const failing = (palette: Palette) =>
  auditTheme(palette).filter((check) => !check.page && !check.passes);

describe("auditTheme", () => {
  it("passes a readable palette and skips absent or unreadable colors", () => {
    const checks = auditTheme(
      withColors({
        primaryTextColor: "#111111",
        mainBkg: "#ffffff",
        primaryColor: "rebeccapurple",
        background: "#ffffff",
        lineColor: "#555555",
      })
    );
    expect(checks.filter((check) => !check.page).map((check) => check.id)).toEqual([
      "primaryTextColor-on-mainBkg",
      "lineColor-on-background",
    ]);
    expect(checks.every((check) => check.page === "dark" || check.passes)).toBe(true);
  });

  it("suggests one title color that passes on both fills", () => {
    const checks = failing(
      withColors({ titleColor: "#999999", background: "#ffffff", clusterBkg: "#eeeeee" })
    );
    expect(checks).toHaveLength(2);
    for (const check of checks) {
      expect(contrastRatio(check.suggestion!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(check.suggestion!, "#eeeeee")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("checks textColor in place of primaryTextColor when the palette has one", () => {
    const checks = failing(
      withColors({
        primaryTextColor: "#000000",
        textColor: "#eeeeee",
        mainBkg: "#ffffff",
        edgeLabelBackground: "#ffffff",
      })
    );
    expect(checks.map((check) => check.inkKey)).toEqual(["textColor", "textColor"]);
  });

  it("offers no fix when one ink sits on a light and a dark fill", () => {
    const [check, ...others] = failing(
      withColors({ titleColor: "#1e3a5f", background: "#ffffff", clusterBkg: "#111827" })
    );
    expect(others).toEqual([]);
    expect(check.id).toBe("titleColor-on-clusterBkg");
    expect(check.suggestion).toBeUndefined();
    expect(check.note).toBe("One color cannot be read on both fills. Change one of the fills.");
  });

  it("does not report text that exports already draw in a readable color", () => {
    // Dark primary fill, dark text: participants and tasks get a light ink on export.
    expect(failing(BUILTIN_PALETTES.find(({ id }) => id === "ocean-depth")!)).toEqual([]);
  });

  it("finds nothing to fix in the built-in themes except one title color", () => {
    const found = BUILTIN_PALETTES.flatMap((palette) =>
      failing(palette).map((check) => `${palette.id}: ${check.id}`)
    );
    expect(found).toEqual([
      "glee-fully: titleColor-on-background",
      "glee-fully: titleColor-on-clusterBkg",
    ]);
  });
});
