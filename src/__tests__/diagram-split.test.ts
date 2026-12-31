import { describe, expect, it } from "vitest";
import { splitDiagrams } from "@/lib/diagram-split";

describe("splitDiagrams", () => {
  const flowchart = "flowchart LR\nA --> B";

  it.each([
    ["json", '{"example": "info"}'],
    ["yaml", "formats:\n  - info"],
    ["agentflow", "  task Review"],
    ["sankey", "A,B,1"],
    ["sankey-beta", "A,B,1"],
    ["flowchart-elk LR", "A --> B"],
  ])("recognizes %s declarations in either position", (header, body) => {
    const diagram = `${header}\n${body}`;
    const keyword = header.split(" ")[0];
    expect(splitDiagrams(`${flowchart}\n${diagram}`)).toEqual([
      { index: 0, label: "1. flowchart", content: flowchart },
      { index: 1, label: `2. ${keyword}`, content: diagram },
    ]);
    expect(splitDiagrams(`${diagram}\n${flowchart}`)).toEqual([
      { index: 0, label: `1. ${keyword}`, content: diagram },
      { index: 1, label: "2. flowchart", content: flowchart },
    ]);
  });

  it.each(["process-map", "bpmn-beta"])("separates a %s diagram for the BPMN plugin", (word) => {
    const process = `${word}\ntask info "Inform"\ninfo --> e`;
    expect(splitDiagrams(process)).toHaveLength(1);
    const parts = splitDiagrams(`${flowchart}\n${process}\nsequenceDiagram\nA->>B: Hi`);
    expect(parts.map(({ label }) => label)).toEqual([
      "1. flowchart",
      `2. ${word}`,
      "3. sequenceDiagram",
    ]);
    expect(parts[1].content).toBe(process);
  });

  it.each(["info ~~> e", "block ..> e", "timeline ==> e"])(
    "keeps the process edge %s with its diagram",
    (edge) => {
      const process = `process-map\ntask info "Inform"\nend e "Done"\n${edge}`;
      expect(splitDiagrams(process)).toHaveLength(1);
    }
  );

  it.each(["process-map --> B", "process-map[Map]", "process-map & B --> C"])(
    "keeps the flowchart line %s with its diagram",
    (line) => {
      expect(splitDiagrams(`${flowchart}\n${line}`)).toHaveLength(1);
    }
  );

  it.each([
    "process-map --> B",
    "end",
    "B --> C",
    "A o--o B",
    "class A step",
    "subgraph S",
    "%% note\nstyle A fill:#fff",
    "",
  ])("keeps a flowchart node named process-map when %j follows", (next) => {
    expect(splitDiagrams(`${flowchart}\nprocess-map\n${next}`)).toHaveLength(1);
    expect(splitDiagrams(`${flowchart}\nbpmn-beta\n${next}`)).toHaveLength(1);
  });

  it("keeps a process with empty front matter apart from the diagram after it", () => {
    const process = '---\n---\nprocess-map\n  start s "Go"';
    const next = `---\ntitle: Next\n---\n${flowchart}`;
    expect(splitDiagrams(`${process}\n${next}`).map(({ content }) => content)).toEqual([
      process,
      next,
    ]);
  });

  it.each(['start s "Go"', "\n%% note\n  task:user t1", "accTitle: Name", "title Purchase"])(
    "starts a process when %j follows",
    (next) => {
      expect(splitDiagrams(`${flowchart}\nprocess-map\n${next}`)).toHaveLength(2);
    }
  );

  it.each(["block --> C", "timeline -.-> D", "xychart ==> E", "sankey --- F", "info <--> G"])(
    "keeps the flowchart edge %s with its diagram",
    (edge) => {
      const source = `${flowchart}\n${edge}`;
      expect(splitDiagrams(source)).toEqual([{ index: 0, label: "Diagram 1", content: source }]);
      expect(splitDiagrams(`${source}\nblock\n  a b`).map(({ content }) => content)).toEqual([
        source,
        "block\n  a b",
      ]);
    }
  );

  it("recognizes info as a complete diagram without a body", () => {
    expect(splitDiagrams(`info\n${flowchart}\ninfo`)).toEqual([
      { index: 0, label: "1. info", content: "info" },
      { index: 1, label: "2. flowchart", content: flowchart },
      { index: 2, label: "3. info", content: "info" },
    ]);
  });

  it("keeps diagram-like YAML keys and block scalar content in the payload", () => {
    const yaml = [
      "yaml-beta",
      "agentflow: enabled",
      "timeline: 3",
      "sequenceDiagram : preview",
      "flowchart LR: a left-to-right diagram",
      "diagram: |",
      "  flowchart LR",
      "  A --> B",
    ].join("\n");
    const [first, second] = splitDiagrams(`${yaml}\n${flowchart}`);
    expect(first.content).toBe(yaml);
    expect(second.content).toBe(flowchart);
  });

  it("keeps frontmatter, multiline init directives, and comments with their diagrams", () => {
    const first = ["---", "title: First", "---", "%% Initial comment", flowchart].join("\n");
    const second = [
      "---",
      "title: Second",
      "---",
      "%%{init: {",
      '  "theme": "base"',
      "}}%%",
      "%% Before declaration",
      "sequenceDiagram",
      "Alice->>Bob: Hello",
    ].join("\n");
    const source = [first, "%% Last comment in first diagram", "", second]
      .join("\n")
      .replaceAll("\n", "\r\n");

    expect(splitDiagrams(source)).toEqual([
      { index: 0, label: "1. flowchart", content: `${first}\n%% Last comment in first diagram` },
      { index: 1, label: "2. sequenceDiagram", content: second },
    ]);
  });

  it("reads front matter and the last line the way a single diagram is read", () => {
    const first = "---\n---\ntitle: X\n---\nflowchart LR\nA-->B";
    const second = "---\n---\nwardley-beta\nevolution A -> ";
    const parts = splitDiagrams(`${first}\n\n${second}\n\n`).map(({ content }) => content);
    expect(parts).toEqual([first, second]);
  });

  it("keeps a block whole when its directive fills several lines", () => {
    const directive = '%%{init: {\n"sequence": {\n"mirrorActors": false\n}\n}}%%';
    const host = `flowchart LR\nA --> x\nmermaid x["T"] {\n${directive}\nsequenceDiagram\nA->>B: Hi\n}`;
    expect(splitDiagrams(host)).toHaveLength(1);
  });

  it("keeps a block whole below a diagram with an open block", () => {
    const open = 'flowchart LR\nmermaid y {\npie\n"a": 1';
    const host = 'flowchart TD\nA --> x\nmermaid x["T"] {\nsequenceDiagram\nA->>B: Hi\n}';
    expect(splitDiagrams(`${open}\n${host}`).at(-1)?.content).toBe(host);
  });

  it("splits below empty front matter and a comment", () => {
    const first = "---\n---\n%% note\nflowchart LR\nA-->B";
    const second = '---\ntitle: Y\n---\npie\n"a": 1';
    const parts = splitDiagrams(`${first}\n${second}`).map(({ content }) => content);
    expect(parts).toEqual([first, second]);
  });

  it("keeps an unindented diagram inside its host", () => {
    const host = 'flowchart LR\nA --> x\nmermaid x["T"] {\nsequenceDiagram\nA->>B: Hi\n}';
    expect(splitDiagrams(host)).toHaveLength(1);
    expect(splitDiagrams(`${host}\npie\n"A": 1`).map(({ label }) => label)).toEqual([
      "1. flowchart",
      "2. pie",
    ]);
  });
});
