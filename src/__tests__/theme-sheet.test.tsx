// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeSheet } from "@/components/ThemeSheet";
import { CROSS_DIAGRAM_SAMPLES } from "@/lib/cross-diagram-preview";
import { BUILTIN_PALETTES, type Palette } from "@/lib/palettes";
import type { ExportOptions } from "@/lib/theme-engine";

afterEach(cleanup);

const optionsFor = (palette: Palette): ExportOptions => ({
  palette,
  diagramFamily: "flowchart",
  includeMetaComments: true,
  includeBadge: true,
});
const drawn = () => document.querySelectorAll('[data-state="drawn"]');
const flowchart = () =>
  screen
    .getByRole("button", { name: "Open the Flowchart sample" })
    .closest(".theme-sheet-card")!
    .innerHTML.toLowerCase();

describe("ThemeSheet", () => {
  it("draws every diagram type and follows a theme change", async () => {
    const props = { onOpenSample: vi.fn(), onUseTheme: vi.fn() };
    const [first, second] = BUILTIN_PALETTES;
    const border = (palette: Palette) =>
      palette.colors.find(({ key }) => key === "nodeBorder")!.value.toLowerCase();

    const { rerender } = render(<ThemeSheet options={optionsFor(first)} {...props} />);
    await waitFor(() => expect(drawn()).toHaveLength(CROSS_DIAGRAM_SAMPLES.length), {
      timeout: 20_000,
    });
    expect(document.querySelectorAll('[data-state="failed"]')).toHaveLength(0);
    expect(flowchart()).toContain(border(first));

    rerender(<ThemeSheet options={optionsFor(second)} {...props} />);
    await waitFor(() => expect(flowchart()).toContain(border(second)), { timeout: 20_000 });
    expect(flowchart()).not.toContain(border(first));
  }, 45_000);

  it("opens the chosen sample", () => {
    const onOpenSample = vi.fn();
    render(
      <ThemeSheet
        options={optionsFor(BUILTIN_PALETTES[0])}
        onOpenSample={onOpenSample}
        onUseTheme={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Open the Sequence Diagram sample" }));
    const sequence = CROSS_DIAGRAM_SAMPLES.find(
      ({ capability }) => capability.id === "sequenceDiagram"
    );
    expect(onOpenSample).toHaveBeenCalledWith(sequence!.entry.id);
  });
});
