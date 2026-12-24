import { describe, expect, it } from "vitest";
import { replaceMarkdownDiagrams, scanMarkdownDiagrams } from "@/lib/markdown-diagrams";

describe("scanMarkdownDiagrams", () => {
  it("finds Mermaid fences with either marker and records the nearest heading", () => {
    const markdown = [
      "```mermaid",
      "flowchart LR",
      "```",
      "# **Intake** ###",
      "~~~MeRmAiD description",
      "sequenceDiagram",
      "~~~~",
      "Review and follow-up",
      "-------------------",
      "   ```` mermaid",
      "   flowchart TD",
      "   `````",
    ].join("\n");

    expect(scanMarkdownDiagrams(markdown)).toEqual([
      { index: 0, line: 1, heading: "", code: "flowchart LR", closed: true },
      { index: 1, line: 5, heading: "**Intake**", code: "sequenceDiagram", closed: true },
      {
        index: 2,
        line: 10,
        heading: "Review and follow-up",
        code: "flowchart TD",
        closed: true,
      },
    ]);
  });

  it("ignores examples within non-Mermaid fences and mismatched fence endings", () => {
    const markdown = [
      "# Actual heading",
      "````markdown",
      "# Heading in sample",
      "```mermaid",
      "flowchart LR",
      "```",
      "~~~~",
      "```` ending with text",
      "````",
      "~~~~mermaid",
      "flowchart TD",
      "  ~~~",
      "    ~~~~",
      "   ~~~~ \t",
    ].join("\n");

    expect(scanMarkdownDiagrams(markdown)).toEqual([
      {
        index: 0,
        line: 10,
        heading: "Actual heading",
        code: "flowchart TD\n  ~~~\n    ~~~~",
        closed: true,
      },
    ]);
  });

  it("ignores fences and headings inside multiline HTML comments", () => {
    const comment = "  <!-- Example\r\n# Hidden heading\r\n```mermaid\r\nx\r\n```\r\n-->\r\n";
    const markdown = "# Visible heading\r\n" + comment + "```mermaid\r\ny\r\n```";

    expect(scanMarkdownDiagrams(markdown)).toEqual([
      { index: 0, line: 8, heading: "Visible heading", code: "y", closed: true },
    ]);
    expect(replaceMarkdownDiagrams(markdown, new Map([[0, "z"]]))).toBe(
      "# Visible heading\r\n" + comment + "```mermaid\r\nz\r\n```"
    );
    expect(scanMarkdownDiagrams("<!-- One comment -->\n~~~mermaid\nx\n~~~")).toHaveLength(1);
  });

  it("removes only the opening indentation and a single final newline", () => {
    const markdown = "  ```mermaid\r\n  flowchart LR\r\n    A --> B\n C\r\n\tD\r\n\r\n  ```";

    expect(scanMarkdownDiagrams(markdown)[0].code).toBe("flowchart LR\r\n  A --> B\nC\r\n\tD\r\n");
  });

  it("leaves metadata, invalid opening lines, and indented code outside its results", () => {
    const markdown = [
      "\uFEFF---",
      "title: Workflow",
      "sample: |",
      "  ```mermaid",
      "  ```",
      "---",
      "    ```mermaid",
      "```mermaid-like",
      "```",
      "```mermaid `invalid info`",
      "~~~mermaid",
      "~~~",
    ].join("\n");

    expect(scanMarkdownDiagrams(markdown)).toEqual([
      { index: 0, line: 11, heading: "", code: "", closed: true },
    ]);
  });

  it("reports an unterminated Mermaid fence and skips an unterminated example fence", () => {
    expect(scanMarkdownDiagrams("# Draft\n~~~~mermaid\nflowchart LR\n~~~")).toEqual([
      { index: 0, line: 2, heading: "Draft", code: "flowchart LR\n~~~", closed: false },
    ]);
    expect(scanMarkdownDiagrams("````md\n```mermaid\nflowchart LR\n```\n")).toEqual([]);
    expect(scanMarkdownDiagrams("```mermaid")).toEqual([
      { index: 0, line: 1, heading: "", code: "", closed: false },
    ]);
  });
});

describe("replaceMarkdownDiagrams", () => {
  it("replaces selected Mermaid bodies while keeping the rest of the document verbatim", () => {
    const opening = "\uFEFF# Intake  \r\n\r\n  ~~~~Mermaid \r\n";
    const ending = "\t\r\n ~~~~~  \r\n\r\n```js\r\nlet x = 1;\r\n```\r\n";
    const untouched = "```mermaid\nsequenceDiagram\n```\n";
    const unterminated = "~~~mermaid\r\nflowchart LR";
    const markdown = opening + "  flowchart LR\r\n A-->B\r\n" + ending + untouched + unterminated;

    const updated = replaceMarkdownDiagrams(
      markdown,
      new Map([
        [0, "flowchart TD\nA-->B\n\t"],
        [2, "flowchart TD"],
        [99, "flowchart TD"],
      ])
    );

    expect(updated).toBe(
      opening + "  flowchart TD\r\n A-->B\r\n" + ending + untouched + unterminated
    );
    expect(scanMarkdownDiagrams(updated)[0].code).toBe("flowchart TD\r\nA-->B\r\n\t");
  });

  it("handles empty bodies and retains intentional blank lines in replacement text", () => {
    const markdown = "```mermaid\r\n```\r\n\r\n~~~mermaid\nx\n~~~";
    const updated = replaceMarkdownDiagrams(
      markdown,
      new Map([
        [0, "flowchart LR\n"],
        [1, ""],
      ])
    );

    expect(updated).toBe("```mermaid\r\nflowchart LR\r\n\r\n```\r\n\r\n~~~mermaid\n~~~");
    expect(scanMarkdownDiagrams(updated).map(({ code }) => code)).toEqual(["flowchart LR\r\n", ""]);
  });

  it("adds the original fence indentation to new content without stripping its own spaces", () => {
    const markdown = "   ```mermaid\n flowchart LR\n  A --> B\n   ```";
    const updated = replaceMarkdownDiagrams(markdown, new Map([[0, "flowchart TD\n  C --> D"]]));

    expect(updated).toBe("   ```mermaid\n   flowchart TD\n     C --> D\n   ```");
    expect(scanMarkdownDiagrams(updated)[0].code).toBe("flowchart TD\n  C --> D");
  });

  it.each([
    ["", "\n"],
    ["   %% old header\r\n", "\r\n"],
  ])("keeps unchanged body lines byte for byte with header %j", (header, newline) => {
    const opening = "   ```mermaid\n";
    const source = " flowchart LR\r\n     A --> B\n\t%% note\r\n";
    const closing = "   ```\n";
    const markdown = opening + header + source + closing;
    const replacement = "%% new header\n%% second line\nflowchart LR\n  A --> B\n\t%% note";

    expect(scanMarkdownDiagrams(markdown)[0].code).toBe(
      header.trimStart() + "flowchart LR\r\n  A --> B\n\t%% note"
    );
    expect(replaceMarkdownDiagrams(markdown, new Map([[0, replacement]]))).toBe(
      opening + `   %% new header${newline}   %% second line\n` + source + closing
    );
  });

  it("returns the original string for identity replacements and rejects fence collisions", () => {
    const markdown = "  ```mermaid\r\n  flowchart LR\n  ```\r\n";

    expect(replaceMarkdownDiagrams(markdown, new Map([[0, "flowchart LR"]]))).toBe(markdown);
    expect(() => replaceMarkdownDiagrams(markdown, new Map([[0, "```"]]))).toThrow(RangeError);
  });
});
