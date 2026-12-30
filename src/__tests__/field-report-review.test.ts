import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import mermaid from "mermaid";
import { changeStyleColors, restoreStyle, separateStyle } from "@/lib/style-files";

const read = (file: string) => readFileSync("docs/mermaid-review/" + file, "utf8");
const review = JSON.parse(read("field-report-review.json"));
const source = read(review.source);
const content = read(review.content);
const sidecar = read(review.style);

describe("field report review kit", () => {
  it("ships the exact files that Extract separates and rejoins", async () => {
    const split = separateStyle(source);
    expect(split.content).toBe(content);
    expect(split.style).toEqual(JSON.parse(sidecar));
    expect(split.style.format).toBe(review.format);
    expect(restoreStyle(content, sidecar)).toBe(source);
    expect(await mermaid.parse(content)).toBeTruthy();
    expect(await mermaid.parse(source)).toBeTruthy();
  });

  it("retains the evidence loop, both outcomes and the highlighted edge", () => {
    // This exercise uses one edge per line. This is not a general Mermaid parser.
    const edges = content
      .split("\n")
      .filter((line) => line.includes("-->"))
      .map((line) => {
        const match = line.match(/^\s*(\w+).*? -->(?:\|([^|]+)\|)? (\w+)/);
        if (!match) throw new Error("Unexpected field report edge: " + line);
        return [match[1], match[2] ?? "", match[3]];
      });
    expect(edges).toEqual(review.edges);
    expect(edges[review.focusEdge]).toEqual(["d1", "Missing", "r1"]);
    expect(edges).toContainEqual(["r1", "Resubmit", "d1"]);
    expect(edges).toContainEqual(["d2", "No", "e2"]);
    expect(edges).toContainEqual(["d2", "Yes", "e1"]);
    expect(source).toContain("linkStyle " + review.focusEdge + " ");
  });

  it("changes only one paint value and refuses a mismatched outcome", async () => {
    const { from, to } = review.edit;
    const edited = changeStyleColors(JSON.parse(sidecar), { [from]: to });
    const output = restoreStyle(content, JSON.stringify(edited));
    expect(output).not.toBe(source);
    expect(output).toBe(source.replace(from, to));
    expect(separateStyle(output).content).toBe(content);
    expect(await mermaid.parse(output)).toBeTruthy();
    const wrong = content.replace("Record decline", "Release report");
    expect(() => restoreStyle(wrong, sidecar)).toThrow(/do not match/);
  });
});
