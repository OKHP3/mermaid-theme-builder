import { describe, it, expect } from "vitest";
import mermaid from "mermaid";
import { separateStyle, restoreStyle, styleColors, changeStyleColors } from "@/lib/style-files";

const diagram = [
  "---",
  "title: Returns",
  "config:",
  "  layout: dagre",
  "  theme: base",
  "  themeVariables:",
  '    primaryColor: "#eff6ff"',
  "---",
  "flowchart LR",
  "  A[Review]:::work -->|Return| B{Accepted?}",
  "  B -->|No| A",
  "  class A work",
  "  classDef work fill:#eff6ff,stroke:#334155,stroke-width:2px;",
  "  style B fill:#fff,stroke:#334155",
  "  linkStyle 0,1 stroke:#334155,stroke-width:3px",
  "",
].join("\n");
const serialize = (source: string) => {
  const { content, style } = separateStyle(source);
  return restoreStyle(content, JSON.stringify(style));
};

describe("separate content and style files", () => {
  it("never swallows a diagram between two directives when the first shares a line", () => {
    const source =
      '%%{init: {"theme":"base"}}%% flowchart LR\n A --> B\n%%{init: {"theme":"dark"}}%%\n';
    expect(separateStyle(source).content).toBe(source);
  });

  it("leaves flowchart class assignments, multiline descriptions and comments alone", () => {
    const source =
      "flowchart LR\n accDescr {\n style A fill:#ccc\n }\n A --> B\n class A step\n %% classDef step fill:#ddd\n classDef step fill:#fff";
    expect(separateStyle(source).style.sections.map((s) => s.kind)).toEqual(["classDef"]);
    expect(serialize(source)).toBe(source);
  });

  it("keeps an arrow's name and class in the content file", async () => {
    const source = [
      "flowchart LR",
      "  A --> B",
      "  B retry@-->|No| A",
      "  classDef rework stroke:#b45309,stroke-width:3px",
      "  class retry rework",
      "",
    ].join("\n");
    const { content, style } = separateStyle(source);
    expect(content).toContain("B retry@-->|No| A");
    expect(content).toContain("class retry rework");
    expect(style.sections.map((s) => s.kind)).toEqual(["classDef"]);
    expect(serialize(source)).toBe(source);
    expect(await mermaid.parse(content)).toBeTruthy();
  });

  it("round-trips an authored diagram and preserves the loop, class bindings and layout", async () => {
    const { content, style } = separateStyle(diagram);
    expect(content).toContain("title: Returns");
    expect(content).toContain("layout: dagre");
    expect(content).toContain("class A work");
    expect(content).toContain("B -->|No| A");
    expect(content).not.toMatch(/primaryColor|classDef|linkStyle|style B/);
    expect(JSON.stringify(style)).not.toMatch(/Returns|Review|Accepted|-->/);
    expect(restoreStyle(content, JSON.stringify(style))).toBe(diagram);
    expect(await mermaid.parse(content)).toBeTruthy();
    expect(await mermaid.parse(diagram)).toBeTruthy();
  });

  it("edits repeated paint values without rewriting labels or non-color declarations", () => {
    const { content, style } = separateStyle(diagram.replace("Review", "Review #eff6ff"));
    expect(styleColors(style)).toEqual(["#eff6ff", "#334155", "#fff"]);
    const updated = changeStyleColors(style, { "#eff6ff": "#fedcba" });
    expect(restoreStyle(content, JSON.stringify(updated))).toBe(
      diagram.replaceAll("#eff6ff", "#fedcba").replace("Review", "Review #eff6ff")
    );
    expect(styleColors(style)).toContain("#eff6ff");
  });

  it("keeps non-style directive fields and restores the author formatting", () => {
    const source =
      "%%{init: {'theme':'base','flowchart':{'curve':'linear'}}}%%\nsequenceDiagram\n A->>B: Receive";
    const { content, style } = separateStyle(source);
    expect(content).toContain("linear");
    expect(content).not.toContain("base");
    expect(style.sections.length).toBe(1);
    expect(serialize(source)).toBe(source);
  });

  it("preserves original line endings, duplicates and a final line without a newline", () => {
    const source =
      "\uFEFFflowchart LR\r\n A --> B\n classDef a,b fill:rgb(1,2,3)\r\n classDef a fill:#aaccee\r\n style A stroke:#decade";
    expect(serialize(source)).toBe(source);
    expect(separateStyle(source).style.sections).toHaveLength(3);
  });

  it("leaves comments, multiline labels, annotations and compound statements in content", () => {
    const source =
      'flowchart LR\n  %% style G fill:#ddd\n  A["first\nstyle A fill:#bad\nlast"] --> B\n  A --> C; style C fill:#bad\n  linkStyle 0 stroke:#def';
    const { content, style } = separateStyle(source);
    expect(style.sections.map((s) => s.kind)).toEqual(["linkStyle"]);
    expect(content).toContain("style A fill:#bad");
    expect(content).toContain("A --> C; style C fill:#bad");
    expect(serialize(source)).toBe(source);
  });

  it("refuses wrong content, forged structure and malformed or unsupported files", () => {
    const { content, style } = separateStyle(diagram);
    expect(() => restoreStyle(content.replace("Review", "Rework"), JSON.stringify(style))).toThrow(
      /match/
    );
    expect(() => restoreStyle(content, "{")).toThrow(/JSON/);
    expect(() => restoreStyle(content, '{"format":"other"}')).toThrow();
    for (const text of [
      "A --> C\n",
      "style B fill:#abc; B --> C\n",
      "style B fill:#abc\nA --> C\n",
      '%%{init: {"layout":"elk"}}%%\n',
    ]) {
      const changed = structuredClone(style);
      changed.sections[1].text = text;
      expect(() => restoreStyle(content, JSON.stringify(changed))).toThrow();
    }
  });

  it.each(["process-map", "bpmn-beta"])("names the BPMN plugin for %s", (word) => {
    const source = `${word}\n  start s "Go"`;
    const split = separateStyle(source);
    expect(split.content).toBe(source);
    expect(split.note).toContain("needs the BPMN for Mermaid plugin");
  });

  it("does not reinterpret other diagram bodies or an unreadable configuration", () => {
    for (const source of [
      "sequenceDiagram\nNote over A: Hello\nstyle B fill:#f00",
      "---\nconfig: [\n---\nflowchart LR\n A --> B",
      "flowchart LR\n A --> B",
    ]) {
      expect(separateStyle(source).content).toBe(source);
      expect(separateStyle(source).style.sections).toHaveLength(0);
    }
  });
});
