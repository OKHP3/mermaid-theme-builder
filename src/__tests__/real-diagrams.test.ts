import { expect, it } from "vitest";
import { diagramsIn, regressions, sample, unique } from "../../scripts/lib/real-diagrams.mjs";

const drawing = { labels: 5, failing: 0, lowest: 7, unmeasured: 0 };

it("finds diagrams in Markdown, with the line they start on", () => {
  const text =
    "# Title\n\n```mermaid\nflowchart LR\n  a --> b\n```\n\n~~~mermaid-example\npie\n~~~\n\n```js\nx\n```\n";
  expect(diagramsIn("docs/a.md", text)).toEqual([
    { where: "docs/a.md:3", code: "flowchart LR\n  a --> b\n" },
    { where: "docs/a.md:8", code: "pie\n" },
  ]);
});

it("removes the indent of a fence in a list, and keeps the diagram's own", () => {
  const [{ code }] = diagramsIn("a.md", "- step\n\n  ```mermaid\n  mindmap\n    root\n  ```\n");
  expect(code).toBe("mindmap\n  root\n");
});

it("reads a diagram file whole, and skips empty and unrelated files", () => {
  expect(diagramsIn("a.mmd", "pie\r\n")).toEqual([{ where: "a.mmd", code: "pie\n" }]);
  expect(diagramsIn("a.mmd", "\n")).toEqual([]);
  expect(diagramsIn("a.txt", "pie\n")).toEqual([]);
});

it("keeps the first of two equal diagrams", () => {
  const list = [
    { where: "a", code: "pie\n" },
    { where: "b", code: "pie" },
  ];
  expect(unique(list)).toEqual([list[0]]);
});

it("samples evenly from start to end", () => {
  expect(sample([0, 1, 2, 3, 4, 5, 6, 7], 4)).toEqual([0, 2, 4, 6]);
  expect(sample([0, 1], 5)).toEqual([0, 1]);
  expect(sample([0, 1], 0)).toEqual([0, 1]);
});

it("reports a diagram that stops drawing, and not one that never drew", () => {
  expect(regressions(drawing, { error: "Parse error" })).toEqual(["no longer draws: Parse error"]);
  expect(regressions({ error: "a" }, { error: "b" })).toEqual([]);
  expect(regressions({ error: "a" }, drawing)).toEqual([]);
});

it("reports labels that got unreadable, vanished or can no longer be measured", () => {
  expect(regressions(drawing, { ...drawing, failing: 2, lowest: 1.5 })).toEqual([
    "labels below the contrast target 0 to 2",
    "lowest contrast 7.00 to 1.50",
  ]);
  expect(regressions(drawing, { ...drawing, labels: 4 })).toEqual(["labels 5 to 4"]);
  expect(regressions(drawing, { ...drawing, unmeasured: 1 })).toEqual([
    "labels that cannot be measured 0 to 1",
  ]);
});

it("reports a label that already failed and got worse", () => {
  const poor = { ...drawing, failing: 1, lowest: 3 };
  expect(regressions(poor, { ...poor, lowest: 2 })).toEqual(["lowest contrast 3.00 to 2.00"]);
});

it("accepts less contrast while every label still passes", () => {
  expect(regressions(drawing, { ...drawing, lowest: 5 })).toEqual([]);
});
