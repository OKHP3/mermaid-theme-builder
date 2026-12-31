// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DiagramInventory } from "@/components/DiagramInventory";

afterEach(cleanup);

describe("BPMN 2.0 entry in the diagram inventory", () => {
  it("names BPMN for Mermaid and links to it", () => {
    render(<DiagramInventory embedded open />);
    const row = screen.getByText("BPMN 2.0").closest("tr") as HTMLElement;
    fireEvent.click(within(row).getByTitle("Show gap details"));

    const link = screen.getByRole("link", { name: "Open BPMN for Mermaid" });
    expect(link.getAttribute("href")).toBe("https://okhp3.github.io/mermaid-diagram-bpmn/");
    expect(screen.getByText(/Theme Builder leaves those diagrams as they are/)).toBeTruthy();
    expect(screen.queryByText(/not implementable in Mermaid/i)).toBeNull();
  });

  it("keeps the general heading for a notation Mermaid can't draw", () => {
    render(<DiagramInventory embedded open />);
    const row = screen.getByText("ArchiMate").closest("tr") as HTMLElement;
    fireEvent.click(within(row).getByTitle("Show gap details"));
    expect(screen.getByText(/not implementable in Mermaid/)).toBeTruthy();
  });
});
