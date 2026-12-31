// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MermaidPreview } from "@/components/MermaidPreview";
import { DARK_PAGE } from "@/lib/contrast";

afterEach(cleanup);

const canvas = () => document.querySelector<HTMLElement>("[data-preview-page]");

describe("MermaidPreview", () => {
  it("shows a theme on its own background and lets the author check other pages", async () => {
    render(<MermaidPreview code={"flowchart LR\n  A --> B"} background="#111827" />);
    const page = await screen.findByLabelText("Page");
    expect((page as HTMLSelectElement).value).toBe("theme");
    expect(canvas()!.style.backgroundColor).toBe("#111827");
    fireEvent.change(page, { target: { value: "dark" } });
    expect(canvas()!.style.backgroundColor).toBe(DARK_PAGE);
  });

  it("shows an unthemed diagram on a light page", async () => {
    render(<MermaidPreview code={"flowchart LR\n  A --> B"} />);
    const page = await screen.findByLabelText("Page");
    expect((page as HTMLSelectElement).value).toBe("light");
    expect(screen.queryByRole("option", { name: "Theme background" })).toBeNull();
  });

  it("links to the BPMN plugin for a process-map diagram", async () => {
    render(<MermaidPreview code={'process-map\n  start s "Go"'} />);
    const link = await screen.findByRole("link", { name: "Open BPMN for Mermaid" });
    expect(link.getAttribute("href")).toBe("https://okhp3.github.io/mermaid-diagram-bpmn/");
  });

  it("points at the author's line and offers to go there", async () => {
    const onShowLine = vi.fn();
    const source = "flowchart LR\n  A --> B[bad (label]";
    const code = `---\nconfig:\n  theme: base\n---\n${source}`;
    render(<MermaidPreview code={code} source={source} onShowLine={onShowLine} />);
    fireEvent.click(await screen.findByRole("button", { name: "Go to line 2" }));
    expect(onShowLine).toHaveBeenCalledWith(2);
    await waitFor(() =>
      expect(document.querySelector("[aria-live]")!.textContent).toMatch(
        /^Render error on line 2: /
      )
    );
  });
});
