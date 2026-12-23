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

  it("inks edge labels with textColor when the palette has one", () => {
    const [check] = failing(
      withColors({
        primaryTextColor: "#000000",
        textColor: "#eeeeee",
        edgeLabelBackground: "#ffffff",
      })
    );
    expect(check.inkKey).toBe("textColor");
  });

  it("offers no fix when one ink sits on a light and a dark fill", () => {
    const [check, ...others] = failing(
      withColors({ primaryTextColor: "#3d3937", mainBkg: "#dbeafe", primaryColor: "#1a4f8a" })
    );
    expect(others).toEqual([]);
    expect(check.id).toBe("primaryTextColor-on-primaryColor");
    expect(check.suggestion).toBeUndefined();
    expect(check.note).toContain("Exports use a lighter text color there.");
  });
});
