// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ColorEditorPanel } from "@/pages/tabs/apply/ColorEditorPanel";
import { BRAND_PALETTES, baseColorValues } from "@/lib/palettes";

afterEach(cleanup);

it("preserves focused text and selection across draft-save renders while using the latest close callback", () => {
  const firstClose = vi.fn();
  const latestClose = vi.fn();
  const props = {
    selectedPalette: BRAND_PALETTES[0],
    baseValues: baseColorValues(BRAND_PALETTES[0].id, BRAND_PALETTES),
    hasCustomizations: false,
    onColorChange: vi.fn(),
    onResetPalette: vi.fn(),
    onSwitchToCompose: vi.fn(),
  };
  const view = render(<ColorEditorPanel {...props} onClose={firstClose} />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="text"]')!;
  input.focus();
  input.setSelectionRange(1, 4);
  view.rerender(<ColorEditorPanel {...props} onClose={latestClose} />);
  expect(document.activeElement).toBe(input);
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 4]);
  fireEvent.keyDown(input, { key: "Escape" });
  expect(latestClose).toHaveBeenCalledOnce();
  expect(firstClose).not.toHaveBeenCalled();
});

it("offers a reset for an edited color only", () => {
  const onColorChange = vi.fn();
  const [base] = BRAND_PALETTES;
  const original = base.colors.find((color) => color.key === "lineColor")!.value;
  const colors = base.colors.map((color) =>
    color.key === "lineColor" ? { ...color, value: "#123456" } : color
  );
  render(
    <ColorEditorPanel
      selectedPalette={{ ...base, colors }}
      baseValues={baseColorValues(base.id, BRAND_PALETTES)}
      hasCustomizations
      onColorChange={onColorChange}
      onResetPalette={vi.fn()}
      onClose={vi.fn()}
      onSwitchToCompose={vi.fn()}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Reset Lines & arrows to default" }));
  expect(onColorChange).toHaveBeenCalledWith("lineColor", original);
});
