// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { measureDocumentDiagram } from "@/lib/document-render";
import { measureSvgLegibility, type LegibilityReport } from "@/lib/legibility";
import { renderDiagram } from "@/lib/mermaid-renderer";
import { queuePreviewRender } from "@/lib/preview-render-queue";

vi.mock("@/lib/mermaid-renderer", () => ({ renderDiagram: vi.fn() }));
vi.mock("@/lib/legibility", () => ({ measureSvgLegibility: vi.fn() }));

const code = "flowchart LR\n  A[Private label]";
const canvas = "#ffffff";
const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>Private label</text></svg>';
const emptyReport: LegibilityReport = {
  labels: [],
  pairs: [],
  total: 0,
  passing: 0,
  failing: 0,
  unmeasured: 0,
  truncated: false,
  canvas,
};

function renderResult(markup = svg): Awaited<ReturnType<typeof renderDiagram>> {
  return {
    diagramType: "flowchart",
    svg: markup,
    warnings: [
      { code: "WARNING", message: "Renderer warning" },
      { code: "WARNING", message: "Renderer warning" },
    ],
  };
}

function addStyle(css: string) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return style;
}

afterEach(() => {
  vi.resetAllMocks();
  document.head.replaceChildren();
  document.body.replaceChildren();
});

describe("measureDocumentDiagram", () => {
  it("measures attached SVG with local styles and returns only aggregate evidence", async () => {
    const existingStyle = addStyle(".outside { color: blue }");
    const injectedCss = "text { fill: red }";
    let host: Element | undefined;
    vi.mocked(renderDiagram).mockImplementationOnce(async () => {
      addStyle(injectedCss);
      return renderResult();
    });
    vi.mocked(measureSvgLegibility).mockImplementationOnce((mounted, options) => {
      const root = mounted.getRootNode() as ShadowRoot;
      host = root.host;
      expect(mounted.isConnected).toBe(true);
      expect(host.hasAttribute("inert")).toBe(true);
      expect(host.getAttribute("aria-hidden")).toBe("true");
      expect(root.querySelector("style")?.textContent).toBe(injectedCss);
      expect(document.head.querySelectorAll("style")).toHaveLength(1);
      expect(options).toEqual({ canvasColor: canvas });
      const label = {
        text: "Private label",
        foreground: "#ff0000",
        background: "#ffffff",
        onCanvas: true,
        large: false,
        rect: { left: 0, top: 0, width: 100, height: 20 },
      };
      return {
        ...emptyReport,
        labels: [
          { ...label, ratio: 5.1, level: "AA" },
          { ...label, ratio: 2.7, level: "fail" },
        ],
        total: 2,
        passing: 1,
        failing: 1,
        unmeasured: 1,
        truncated: true,
      };
    });

    await expect(
      measureDocumentDiagram(code, canvas, new AbortController().signal)
    ).resolves.toEqual({
      total: 2,
      failed: 1,
      unmeasured: 1,
      truncated: true,
      warnings: ["Renderer warning"],
      worstRatio: 2.7,
    });
    expect(vi.mocked(renderDiagram)).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-document-/),
      code
    );
    expect(host?.isConnected).toBe(false);
    expect(existingStyle.isConnected).toBe(true);
  });

  it.each([0, 2])(
    "returns no ratio when zero labels are measured and %i are unmeasured",
    async (unmeasured) => {
      vi.mocked(renderDiagram).mockResolvedValueOnce(renderResult());
      vi.mocked(measureSvgLegibility).mockReturnValueOnce({ ...emptyReport, unmeasured });
      await expect(
        measureDocumentDiagram(code, canvas, new AbortController().signal)
      ).resolves.toMatchObject({
        total: 0,
        failed: 0,
        unmeasured,
        worstRatio: null,
      });
    }
  );

  it("skips rendering when canceled before entry or while waiting in the queue", async () => {
    const preCanceled = new AbortController();
    preCanceled.abort();
    await expect(measureDocumentDiagram(code, canvas, preCanceled.signal)).rejects.toMatchObject({
      name: "AbortError",
    });

    const blocker = Promise.withResolvers<void>();
    const blockingTurn = queuePreviewRender(() => blocker.promise);
    const queued = new AbortController();
    const measurement = measureDocumentDiagram(code, canvas, queued.signal);
    queued.abort();
    blocker.resolve();
    await blockingTurn;
    await expect(measurement).rejects.toMatchObject({ name: "AbortError" });
    expect(renderDiagram).not.toHaveBeenCalled();
  });

  it("retains the queue through an in-flight cancellation until styles are collected", async () => {
    const started = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<Awaited<ReturnType<typeof renderDiagram>>>();
    const controller = new AbortController();
    vi.mocked(renderDiagram).mockImplementationOnce(async () => {
      started.resolve();
      const result = await finish.promise;
      addStyle("text { fill: red }");
      return result;
    });
    vi.mocked(renderDiagram).mockResolvedValueOnce(renderResult());
    vi.mocked(measureSvgLegibility).mockReturnValueOnce(emptyReport);

    const canceled = measureDocumentDiagram(code, canvas, controller.signal);
    await started.promise;
    controller.abort();
    const next = measureDocumentDiagram(code, canvas, new AbortController().signal);
    await Promise.resolve();
    expect(renderDiagram).toHaveBeenCalledTimes(1);
    finish.resolve(renderResult());

    await expect(canceled).rejects.toMatchObject({ name: "AbortError" });
    await expect(next).resolves.toMatchObject({ total: 0, worstRatio: null });
    expect(measureSvgLegibility).toHaveBeenCalledTimes(1);
    expect(document.head.querySelector("style")).toBeNull();
    expect(document.body.childElementCount).toBe(0);
  });

  it("cleans up captured styles if rendering rejects and the DOM if measurement throws", async () => {
    vi.mocked(renderDiagram).mockImplementationOnce(async () => {
      addStyle("text { fill: red }");
      throw new Error("Render failure");
    });
    await expect(
      measureDocumentDiagram(code, canvas, new AbortController().signal)
    ).rejects.toThrow("Render failure");

    vi.mocked(renderDiagram).mockResolvedValueOnce(renderResult());
    vi.mocked(measureSvgLegibility).mockImplementationOnce(() => {
      throw new Error("Measurement failure");
    });
    await expect(
      measureDocumentDiagram(code, canvas, new AbortController().signal)
    ).rejects.toThrow("Measurement failure");
    expect(document.head.querySelector("style")).toBeNull();
    expect(document.body.childElementCount).toBe(0);
  });

  it("rejects output without an SVG", async () => {
    vi.mocked(renderDiagram).mockResolvedValueOnce(renderResult("<div>Not an SVG</div>"));
    await expect(
      measureDocumentDiagram(code, canvas, new AbortController().signal)
    ).rejects.toThrow("Mermaid did not return an SVG to measure.");
    expect(measureSvgLegibility).not.toHaveBeenCalled();
  });
});
