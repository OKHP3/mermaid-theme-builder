import mermaid from "mermaid";
import { describe, expect, it } from "vitest";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { describeRenderError } from "@/lib/render-error";
import { generateThemedCode } from "@/lib/theme-engine";

async function failure(code: string): Promise<unknown> {
  try {
    await mermaid.parse(code);
  } catch (error) {
    return error;
  }
  throw new Error("Expected Mermaid to refuse this diagram");
}

const BROKEN = `---
title: Orders
---
flowchart LR
  A[ok] --> B
  B --> C[bad (label]
  C --> D`;

describe("describeRenderError", () => {
  it("reports the author's line when the code has a generated theme in front", async () => {
    const themed = generateThemedCode(BROKEN, {
      palette: BUILTIN_PALETTES[0],
      diagramFamily: "flowchart",
      includeMetaComments: true,
      includeBadge: false,
      outputFormat: "frontmatter",
    });
    const error = await failure(themed);
    expect((error as { line: number }).line).toBeGreaterThan(20);

    const problem = describeRenderError(error, themed, BROKEN);
    expect(problem.line).toBe(6);
    expect(problem.frame).toBe("  B --> C[bad (label]\n              ^");
    expect(problem.summary).toMatch(/put it in quotes/);
  });

  it("uses the reported line when nothing was added", async () => {
    expect(describeRenderError(await failure(BROKEN), BROKEN).line).toBe(6);
  });

  it("explains an unknown diagram type without quoting the renderer", async () => {
    const code = "flowchrt LR\n  A --> B";
    const problem = describeRenderError(await failure(code), code);
    expect(problem.summary).toMatch(/does not recognize this diagram type/);
    expect(problem.line).toBeUndefined();
  });

  it.each(["process-map", "bpmn-beta"])("sends %s to the BPMN plugin", async (word) => {
    const source = `${word}\n  start s "Go"`;
    const code = `---\nconfig:\n  theme: base\n---\n${source}`;
    const problem = describeRenderError(await failure(code), code, source);
    expect(problem.summary).toContain(`This ${word} diagram needs the BPMN for Mermaid plugin`);
    expect(problem.link?.url).toBe("https://okhp3.github.io/mermaid-diagram-bpmn/");
  });

  it("leaves the line out when it cannot be found in the source", () => {
    const error = Object.assign(new Error("Unexpected token"), { line: 2, column: 1 });
    expect(describeRenderError(error, "flowchart LR\nX", "flowchart LR\nY")).toEqual({
      summary: "Unexpected token",
    });
  });

  it("removes markup from messages and accepts anything that was thrown", () => {
    expect(describeRenderError(new Error("Bad<br/><b>token</b>"), "").summary).toBe("Bad\ntoken");
    expect(describeRenderError("offline", "").summary).toBe("offline");
    expect(describeRenderError(undefined, "").summary).toBe("undefined");
  });

  it.each([
    "Failed to fetch dynamically imported module: https://example.com/assets/a.js",
    "error loading dynamically imported module: https://example.com/assets/a.js",
    "Importing a module script failed.",
    "'text/html' is not a valid JavaScript MIME type.",
  ])("says to reload when a file of the app is gone: %s", (message) => {
    expect(describeRenderError(new TypeError(message), "").summary).toMatch(/Reload the page/);
  });
});
