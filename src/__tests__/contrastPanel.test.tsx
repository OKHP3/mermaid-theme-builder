// @vitest-environment happy-dom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContrastPanel } from "@/components/ContrastPanel";
import { contrastRatio } from "@/lib/contrast";
import { BUILTIN_PALETTES } from "@/lib/palettes";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const gleeFully = BUILTIN_PALETTES.find((palette) => palette.id === "glee-fully")!;
/** Titles in the accent color, which is too pale for text on both of its fills. */
const paleTitles = {
  ...gleeFully,
  colors: gleeFully.colors.map((c) => (c.key === "titleColor" ? { ...c, value: "#d94f63" } : c)),
};
const onChange = vi.fn();
let root: Root;
let container: HTMLDivElement;

function Harness() {
  const [palette, setPalette] = useState(paleTitles);
  return (
    <ContrastPanel
      palette={palette}
      onColorChange={(key, value) => {
        onChange(key, value);
        setPalette((current) => ({
          ...current,
          colors: current.colors.map((c) => (c.key === key ? { ...c, value } : c)),
        }));
      }}
    />
  );
}

const render = () => {
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() => root.render(<Harness />));
};
const button = (name: string) =>
  [...container.querySelectorAll("button")].find(
    (el) => (el.getAttribute("aria-label") ?? el.textContent) === name
  )!;

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("ContrastPanel", () => {
  it("hides passing checks until asked", () => {
    render();
    expect(container.textContent).toContain("2 of 5 checks need attention");
    expect(container.textContent).not.toContain("Node text on node background");
    act(() => button("Show passing checks").click());
    expect(container.textContent).toContain("Node text on node background");
  });

  it("applies a passing color, announces it, and keeps focus in the panel", () => {
    render();
    act(() => button("Fix title on background").click());
    const [key, value] = onChange.mock.calls[0];
    expect(key).toBe("titleColor");
    expect(contrastRatio(value, "#fff7f1")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(value, "#f9f3ef")).toBeGreaterThanOrEqual(4.5);
    expect(container.querySelector('[role="status"]')!.textContent).toBe(
      "Fixed title on background."
    );
    expect(container.textContent).toContain("All text in this theme can be read");
    expect(document.activeElement?.textContent).toBe("All text in this theme can be read");
  });

  it("fixes every failing check at once", () => {
    onChange.mockClear();
    render();
    act(() => button("Fix all").click());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[role="status"]')!.textContent).toBe("Fixed 2 checks.");
  });
});
