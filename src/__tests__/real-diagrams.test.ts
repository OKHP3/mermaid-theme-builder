import { expect, it } from "vitest";
import { diagramsIn, regressions, sample, unique } from "../../scripts/lib/real-diagrams.mjs";

const label = (text: string, ratio: number) => ({ text, ratio, fails: ratio < 4.5 });
const drawing = { labels: [label("a", 7), label("b", 9)], unmeasured: 0 };
const drawn = (...labels: ReturnType<typeof label>[]) => ({ labels, unmeasured: 0 });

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
  expect(regressions(drawing, drawn(label("a", 1.5), label("b", 4)))).toEqual([
    '2 harder to read, such as "a" 7.00 to 1.50',
  ]);
  expect(regressions(drawing, drawn(label("a", 7)))).toEqual(["labels 2 to 1"]);
  expect(regressions(drawing, { labels: [label("a", 7)], unmeasured: 1 })).toEqual([
    "labels that cannot be measured 0 to 1",
  ]);
});

it("reports a label that breaks while another one is repaired", () => {
  expect(
    regressions(drawn(label("a", 1), label("b", 9)), drawn(label("a", 9), label("b", 2)))
  ).toEqual(['1 harder to read, such as "b" 9.00 to 2.00']);
});

it("reports a failing label that got worse, even below a worse one", () => {
  expect(
    regressions(drawn(label("a", 1), label("b", 4.4)), drawn(label("a", 1), label("b", 1.5)))
  ).toEqual(['1 harder to read, such as "b" 4.40 to 1.50']);
});

it("compares labels with the same text in order of contrast", () => {
  expect(
    regressions(drawn(label("a", 2), label("a", 9)), drawn(label("a", 9), label("a", 2)))
  ).toEqual([]);
  expect(
    regressions(drawn(label("a", 2), label("a", 9)), drawn(label("a", 2), label("a", 3)))
  ).toEqual(['1 harder to read, such as "a" 9.00 to 3.00']);
});

it("accepts failing text that is only split differently, and reports it beyond that", () => {
  const whole = drawn(label("a b", 2), label("c", 9));
  expect(regressions(whole, drawn(label("a", 2), label("b", 9), label("c", 9)))).toEqual([]);
  expect(regressions(drawing, drawn(label("new", 2), label("a", 7), label("b", 9)))).toEqual([
    '1 harder to read, such as "new" at 2.00',
  ]);
});

it("accepts less contrast while every label still passes", () => {
  expect(regressions(drawing, drawn(label("a", 5), label("b", 9)))).toEqual([]);
});
