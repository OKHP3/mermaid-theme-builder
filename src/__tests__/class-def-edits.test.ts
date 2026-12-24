// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import {
  applyEditedClassDefs,
  editableClassDefNames,
  styleStatements,
} from "@/lib/class-def-edits";
import { extractTheme } from "@/lib/extractor";
import { ExtractTab } from "@/pages/tabs/ExtractTab";

vi.mock("@/components/MermaidPreview", () => ({ MermaidPreview: () => null }));

afterEach(cleanup);

describe("classDef swatch edits", () => {
  const code = [
    "flowchart TD; A:::alert --> B:::quiet",
    String.raw`  classDef alert fill = #aabbcc  ,stroke-dasharray:4\,2, opacity:.7, color:#112233 !important ; classDef quiet stroke:#ffeedd,stroke-width:2px;`,
    "  style B opacity:.4; linkStyle 0 stroke:#654321",
    "",
  ].join("\r\n");

  it("leaves all source bytes intact when extracting or reapplying unedited swatches", () => {
    const defs = extractTheme(code).classDefs;
    expect(defs).toEqual([
      { name: "alert", fill: "#aabbcc", color: "#112233" },
      { name: "quiet", stroke: "#ffeedd", strokeWidth: "2px" },
    ]);
    expect(applyEditedClassDefs(code, Object.fromEntries(defs.map((def) => [def.name, def])))).toBe(
      code
    );
    expect(applyEditedClassDefs(code, {})).toBe(code);
  });

  it("replaces only edited values and preserves properties, whitespace, separators, and clauses", () => {
    expect(
      applyEditedClassDefs(code, {
        alert: { name: "alert", fill: "#cab123", color: "#223344", strokeWidth: "99px" },
        quiet: { name: "quiet", stroke: "#f0f1f2" },
      })
    ).toBe(
      code.replace("#aabbcc", "#cab123").replace("#112233", "#223344").replace("#ffeedd", "#f0f1f2")
    );
  });

  it("keeps grouped classDefs, duplicate definitions, and duplicate color properties read-only", () => {
    const diagram = [
      "flowchart TD",
      "A:::safe --> B:::first",
      "classDef first, second fill:#456",
      "classDef repeated fill:#123",
      "classDef repeated stroke:#234",
      "classDef duplicate fill:#abc,fill:#cba",
      "classDef safe fill:#fed",
      "classDef mtb_watermark fill:#def",
    ].join("\n");
    expect(editableClassDefNames(diagram)).toEqual(new Set(["safe"]));
    expect(extractTheme(diagram).classDefs.map(({ name }) => name)).toEqual([
      "first",
      "second",
      "repeated",
      "repeated",
      "duplicate",
      "safe",
    ]);
    const edits = Object.fromEntries(
      ["first", "second", "repeated", "duplicate", "safe", "mtb_watermark"].map((name) => [
        name,
        { name, fill: "#fff", stroke: "#000" },
      ])
    );
    expect(applyEditedClassDefs(diagram, edits)).toBe(diagram.replace("fill:#fed", "fill:#fff"));
  });

  it("does not confuse multiline labels, settings, accessibility descriptions, or comments for styles", () => {
    const diagram = [
      "---",
      "title: |",
      "  classDef safe fill:#123",
      "---",
      "%%{init: {",
      '  "theme": "base"',
      "}}%%",
      "flowchart TD",
      '  A["`A label;',
      "classDef safe fill:#222; linkStyle 0 stroke:#333",
      'finish`"] --> B:::safe',
      "B -->|A multiline edge label (with punctuation;",
      "classDef safe fill:#234| C:::safe",
      "  accDescr {",
      '   A literal "quote and a semicolon; classDef safe fill:#444',
      "  }",
      "  %% classDef safe fill:#789",
      "  classDef safe fill:#aaa; style B fill:#eee %% classDef safe fill:#abc",
    ].join("\n");
    expect(styleStatements(diagram).map(({ start, end }) => diagram.slice(start, end))).toEqual([
      "classDef safe fill:#aaa",
      "style B fill:#eee ",
    ]);
    expect(extractTheme(diagram).classDefs).toEqual([{ name: "safe", fill: "#aaa" }]);
    expect(applyEditedClassDefs(diagram, { safe: { name: "safe", fill: "#fff" } })).toBe(
      diagram.replace("fill:#aaa", "fill:#fff")
    );
  });

  it("handles functional colors and rejects edits that would add unrelated syntax", () => {
    const diagram = "flowchart LR\nA:::box --> B\nclassDef box fill:rgb(17, 34, 51),stroke:#fff";
    expect(extractTheme(diagram).classDefs[0]).toMatchObject({
      fill: "rgb(17, 34, 51)",
      stroke: "#fff",
    });
    expect(applyEditedClassDefs(diagram, { box: { name: "box", fill: "rgb(51, 34, 17)" } })).toBe(
      diagram.replace("rgb(17, 34, 51)", "rgb(51, 34, 17)")
    );
    for (const value of [
      "",
      "#333,opacity:.8",
      "#333; classDef injected fill:#fff",
      "#333\nA --> C",
      "rgb(1, 2",
    ]) {
      expect(applyEditedClassDefs(diagram, { box: { name: "box", fill: value } })).toBe(diagram);
    }
    const missingSeparator = "flowchart LR\nclassDef box fill:#abc style A stroke:#aaa";
    expect(applyEditedClassDefs(missingSeparator, { box: { name: "box", fill: "#fff" } })).toBe(
      missingSeparator
    );
  });

  it("shows ambiguous colors as read-only and sends the edited swatch to Apply", () => {
    const source = [
      "flowchart TD",
      "  A:::safe --> B:::first",
      "  classDef first,second fill:#456,opacity:.4;",
      String.raw`  classDef safe fill:#abc,stroke-dasharray:4\,2,stroke-width:2px;`,
    ].join("\n");
    const onUseExtractedTheme = vi.fn();
    render(
      createElement(ExtractTab, {
        onUseExtractedTheme,
        onShowToast: vi.fn(),
        onSwitchTab: vi.fn(),
      })
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Paste themed Mermaid diagram here" }), {
      target: { value: source },
    });
    fireEvent.click(screen.getByRole("button", { name: "Extract theme" }));
    expect(screen.getAllByText(/read-only because a single color/)).toHaveLength(2);
    const useTheme = screen.getByRole("button", { name: /Use extracted theme in Apply tab/ });
    fireEvent.click(useTheme);
    expect(onUseExtractedTheme).toHaveBeenLastCalledWith(expect.anything(), source);

    const fill = screen.getByRole("textbox", { name: "Hex value for fill" });
    fireEvent.change(fill, { target: { value: "#def" } });
    fireEvent.click(useTheme);
    expect(onUseExtractedTheme).toHaveBeenLastCalledWith(
      expect.anything(),
      source.replace("#abc", "#def")
    );
  });
});
