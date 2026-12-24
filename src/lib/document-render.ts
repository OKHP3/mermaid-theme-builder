import { measureSvgLegibility } from "./legibility";
import { renderDiagram } from "./mermaid-renderer";
import { queuePreviewRender } from "./preview-render-queue";
import { createStyleCapture } from "./style-cleanup";

export interface DocumentMeasurement {
  total: number;
  failed: number;
  unmeasured: number;
  truncated: boolean;
  warnings: string[];
  worstRatio: number | null;
}

let nextRenderId = 0;

export async function measureDocumentDiagram(
  code: string,
  canvasColor: string,
  signal: AbortSignal
): Promise<DocumentMeasurement> {
  signal.throwIfAborted();

  return queuePreviewRender(async () => {
    signal.throwIfAborted();

    const capture = createStyleCapture();
    let capturedCss: string;
    let rendered: Awaited<ReturnType<typeof renderDiagram>>;
    try {
      rendered = await renderDiagram(`mermaid-document-${++nextRenderId}`, code);
    } finally {
      // Let pending style mutations reach the observer before disconnecting.
      await Promise.resolve();
      capturedCss = capture.finish();
      signal.throwIfAborted();
    }

    const host = document.createElement("div");
    host.setAttribute("aria-hidden", "true");
    host.setAttribute("inert", "");
    host.style.cssText =
      "position:fixed;top:0;left:-2048px;width:1024px;height:768px;contain:strict;overflow:hidden;pointer-events:none;";
    const shadow = host.attachShadow({ mode: "open" });

    const output = document.createElement("template");
    output.innerHTML = rendered.svg;
    const svg = output.content.firstElementChild;
    if (svg?.localName !== "svg" || svg.namespaceURI !== "http://www.w3.org/2000/svg") {
      throw new Error("Mermaid did not return an SVG to measure.");
    }

    if (capturedCss) {
      // The shadow root scopes captured styles alongside the SVG's own CSS.
      const style = document.createElement("style");
      style.textContent = capturedCss;
      shadow.append(style);
    }
    shadow.append(svg);

    try {
      document.body.append(host);
      const report = measureSvgLegibility(svg as SVGSVGElement, { canvasColor });
      return {
        total: report.total,
        failed: report.failing,
        unmeasured: report.unmeasured,
        truncated: report.truncated,
        warnings: [...new Set((rendered.warnings ?? []).map((warning) => warning.message))],
        worstRatio: report.labels.length
          ? Math.min(...report.labels.map((label) => label.ratio))
          : null,
      };
    } finally {
      host.remove();
    }
  });
}
