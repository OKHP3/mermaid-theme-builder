// @vitest-environment happy-dom

/**
 * Component tests for the preview contrast badge, its details panel, the
 * color vision control, and the Compose contrast grid.
 */

import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, within } from "@testing-library/react";
import { createElement, useState } from "react";
import { LegibilityPanel } from "@/components/LegibilityPanel";
import { ContrastGridPanel, countDeclaredIssues } from "@/components/ContrastGridPanel";
import { type LegibilityReport, summarizePairs } from "@/lib/legibility";
import {
  VISION_MODES,
  type VisionMode,
  getVisionMode,
  resetVisionMode,
  setVisionMode,
  visionModeInfo,
} from "@/lib/vision-simulation";
import { BUILTIN_PALETTES, type ThemeColor } from "@/lib/palettes";
import { contrastRatioOf } from "@/lib/contrast";

afterEach(() => {
  cleanup();
  resetVisionMode();
});

function report(failing: number, passing: number, unmeasured = 0): LegibilityReport {
  const rect = { left: 0, top: 0, width: 10, height: 10 };
  const labels = [
    ...Array.from({ length: failing }, (_, i) => ({
      text: `Low ${i}`,
      foreground: "#3d3937",
      background: "#1a4f8a",
      ratio: 1.38,
      large: false,
      level: "fail" as const,
      onCanvas: false,
      rect,
    })),
    ...Array.from({ length: passing }, (_, i) => ({
      text: `Fine ${i}`,
      foreground: "#1e3a5f",
      background: "#f0f9ff",
      ratio: 10.79,
      large: false,
      level: "AAA" as const,
      onCanvas: true,
      rect,
    })),
  ];
  return {
    labels,
    pairs: summarizePairs(labels),
    total: labels.length,
    passing,
    failing,
    unmeasured,
    truncated: false,
    canvas: "#f0f9ff",
  };
}

function Harness({ initial }: { initial: LegibilityReport | null }) {
  const [open, setOpen] = useState(false);
  const [outline, setOutline] = useState(false);
  const [mode, setMode] = useState<VisionMode>("normal");
  return createElement(LegibilityPanel, {
    report: initial,
    open,
    onOpenChange: setOpen,
    outline,
    onOutlineChange: setOutline,
    visionMode: mode,
    onVisionModeChange: setMode,
    canvasFromTheme: true,
  });
}

describe("LegibilityPanel", () => {
  it("renders nothing before a measurement when no simulation is active", () => {
    const { container } = render(createElement(Harness, { initial: null }));
    expect(container.innerHTML).toBe("");
  });

  it("announces a passing diagram and stays collapsed by default", () => {
    render(createElement(Harness, { initial: report(0, 7) }));
    const badge = screen.getByRole("button", { name: /all 7 labels pass AA/i });
    expect(badge.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("region", { name: "Contrast details" })).toBeNull();
  });

  it("lists failing pairings first with ratio, colors, and a sample label", () => {
    render(createElement(Harness, { initial: report(2, 5) }));
    fireEvent.click(screen.getByRole("button", { name: /2 of 7 labels below AA/i }));
    const region = screen.getByRole("region", { name: "Contrast details" });
    const rows = within(region).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0].getAttribute("data-legibility-pair")).toBe("fail");
    expect(rows[0].textContent).toContain("1.38:1");
    expect(rows[0].textContent).toContain("Below AA");
    expect(rows[0].textContent).toContain("#3d3937");
    expect(rows[0].textContent).toContain("Low 0");
    expect(rows[1].textContent).toContain("on the page");
    expect(rows[1].textContent).toContain("On a white page");
  });

  it("offers the outline toggle only when something fails", () => {
    const { unmount } = render(createElement(Harness, { initial: report(0, 3) }));
    fireEvent.click(screen.getByRole("button", { name: /all 3 labels pass/i }));
    expect(screen.queryByLabelText(/Outline low-contrast labels/)).toBeNull();
    unmount();

    render(createElement(Harness, { initial: report(1, 3) }));
    fireEvent.click(screen.getByRole("button", { name: /1 of 4 labels below AA/i }));
    const toggle = screen.getByLabelText(/Outline low-contrast labels/) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
  });

  it("says plainly when labels could not be measured", () => {
    render(createElement(Harness, { initial: report(0, 0, 12) }));
    fireEvent.click(screen.getByRole("button", { name: /Contrast not measured/i }));
    expect(screen.getByRole("region").textContent).toContain(
      "12 labels sit on a hatched, gradient, or pattern fill and were not measured."
    );
  });

  it("starts a simulation from the panel and clears it from the chip", () => {
    render(createElement(Harness, { initial: report(0, 3) }));
    fireEvent.click(screen.getByRole("button", { name: /all 3 labels pass/i }));
    fireEvent.change(screen.getByLabelText("Simulate color vision"), {
      target: { value: "deuteranopia" },
    });
    const chip = screen.getByRole("button", { name: /Deuteranopia/ });
    expect(screen.getByRole("region").textContent).toContain("Downloads are not affected");
    fireEvent.click(chip);
    expect(screen.queryByRole("button", { name: /Deuteranopia/ })).toBeNull();
  });
});

describe("vision simulation store", () => {
  it("defaults to typical vision and notifies on change", () => {
    expect(getVisionMode()).toBe("normal");
    setVisionMode("tritanopia");
    expect(getVisionMode()).toBe("tritanopia");
    resetVisionMode();
    expect(getVisionMode()).toBe("normal");
  });

  it("defines a 20-value color matrix for every simulated mode", () => {
    for (const mode of VISION_MODES) {
      if (mode.id === "normal") {
        expect(mode.matrix).toBeUndefined();
        continue;
      }
      const values = mode.matrix!.trim().split(/\s+/).map(Number);
      expect(values).toHaveLength(20);
      expect(values.every(Number.isFinite)).toBe(true);
      // Each RGB row sums to about 1, so white stays white and grays stay gray.
      for (const row of [0, 1, 2]) {
        const sum = values[row * 5] + values[row * 5 + 1] + values[row * 5 + 2];
        expect(sum).toBeCloseTo(1, 3);
      }
    }
    expect(visionModeInfo("normal").label).toBe("Typical vision");
  });
});

describe("ContrastGridPanel", () => {
  function gleeWithOldTitle(): ThemeColor[] {
    const glee = BUILTIN_PALETTES.find((palette) => palette.id === "glee-fully")!;
    return glee.colors.map((color) =>
      color.key === "titleColor" ? { ...color, value: "#d94f63" } : color
    );
  }

  it("reports that every built-in theme passes its outlined pairings", () => {
    for (const palette of BUILTIN_PALETTES) {
      expect(countDeclaredIssues(palette.colors), palette.name).toBe(0);
    }
    const okhp3 = BUILTIN_PALETTES.find((palette) => palette.id === "overkill-hill")!;
    render(createElement(ContrastGridPanel, { colors: okhp3.colors, onColorChange: vi.fn() }));
    expect(screen.getByRole("status").textContent).toBe("Every outlined pairing reaches AA.");
    expect(screen.queryByRole("button", { name: /^Use #/ })).toBeNull();
  });

  it("flags a low-contrast title color and applies the suggested fix", () => {
    const colors = gleeWithOldTitle();
    const onColorChange = vi.fn();
    expect(countDeclaredIssues(colors)).toBe(3);
    render(createElement(ContrastGridPanel, { colors, onColorChange }));
    expect(screen.getByRole("status").textContent).toBe("3 outlined pairings are below AA.");

    const fix = screen.getByRole("button", { name: /^Use #/ });
    fireEvent.click(fix);
    expect(onColorChange).toHaveBeenCalledTimes(1);
    const [key, value] = onColorChange.mock.calls[0];
    expect(key).toBe("titleColor");
    for (const fillKey of ["background", "clusterBkg", "mainBkg"]) {
      const fill = colors.find((color) => color.key === fillKey)!.value;
      expect(contrastRatioOf(value, fill)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives every sample an accessible description", () => {
    const okhp3 = BUILTIN_PALETTES.find((palette) => palette.id === "overkill-hill")!;
    const { container } = render(
      createElement(ContrastGridPanel, { colors: okhp3.colors, onColorChange: vi.fn() })
    );
    const cells = container.querySelectorAll("[data-contrast-cell]");
    expect(cells.length).toBeGreaterThan(10);
    for (const cell of cells) {
      expect(cell.querySelector(".sr-only")?.textContent).toMatch(/On .+: [\d.]+:1, /);
    }
  });

  it("asks for readable colors when nothing can be compared", () => {
    render(
      createElement(ContrastGridPanel, {
        colors: [{ key: "fontFamily", label: "Font", value: "DM Sans" }],
        onColorChange: vi.fn(),
      })
    );
    expect(screen.getByText(/Enter hex, rgb, or hsl colors/)).toBeTruthy();
  });
});
