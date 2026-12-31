import { useCallback, useEffect, useMemo, useRef, useState, useId } from "react";
import { type TypographySettings, generateTypographyCss } from "@/lib/typography";
import { DARK_PAGE, LIGHT_PAGE } from "@/lib/contrast";
import { renderDiagram, type RenderDiagramOptions } from "@/lib/mermaid-renderer";
import { describeRenderError, type RenderProblem } from "@/lib/render-error";
import { createStyleCapture } from "@/lib/style-cleanup";
import { queuePreviewRender } from "@/lib/preview-render-queue";
import { type LegibilityReport, measureSvgLegibility } from "@/lib/legibility";
import { setVisionMode, useVisionMode, visionModeInfo } from "@/lib/vision-simulation";
import { LegibilityPanel } from "@/components/LegibilityPanel";

interface MermaidPreviewProps extends Pick<RenderDiagramOptions, "target"> {
  code: string;
  className?: string;
  typography?: TypographySettings;
  /** The theme's own background. Without one the diagram is shown on a light page. */
  background?: string;
  /** The author's text, when `code` has generated lines in front of it. */
  source?: string;
  /** Lets the author jump to the line that Mermaid stopped at. */
  onShowLine?: (line: number) => void;
}

interface OutlineBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Measurement {
  /** The SVG string and page color the report was measured from. */
  svg: string;
  pageColor: string | undefined;
  report: LegibilityReport;
  /** Positions of failing labels, in unscaled preview coordinates. */
  outlines: OutlineBox[];
}

/** Mermaid puts code in backticks inside its messages. */
function MessageText({ text }: { text: string }) {
  return text.split(/`([^`]+)`/).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <code key={index} className="rounded bg-background px-1 font-mono text-[0.9em]">
        {part}
      </code>
    )
  );
}

/** Most hosts do not paint a theme's background, so a theme has to be checked on both pages. */
type PreviewPage = "theme" | "light" | "dark";

const MIN_SCALE = 0.1;
const MAX_SCALE = 8;
const ZOOM_STEP = 0.15;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function IconZoomIn() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6.5" cy="6.5" r="4.5" />
      <line x1="10.5" y1="10.5" x2="14" y2="14" />
      <line x1="6.5" y1="4.5" x2="6.5" y2="8.5" />
      <line x1="4.5" y1="6.5" x2="8.5" y2="6.5" />
    </svg>
  );
}

function IconZoomOut() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6.5" cy="6.5" r="4.5" />
      <line x1="10.5" y1="10.5" x2="14" y2="14" />
      <line x1="4.5" y1="6.5" x2="8.5" y2="6.5" />
    </svg>
  );
}

function IconReset() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 8a5.5 5.5 0 1 0 1.1-3.3" />
      <polyline points="2.5 3 2.5 6 5.5 6" />
    </svg>
  );
}

function IconFit() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="1 5 1 1 5 1" />
      <line x1="1" y1="1" x2="5.5" y2="5.5" />
      <polyline points="15 5 15 1 11 1" />
      <line x1="15" y1="1" x2="10.5" y2="5.5" />
      <polyline points="1 11 1 15 5 15" />
      <line x1="1" y1="15" x2="5.5" y2="10.5" />
      <polyline points="15 11 15 15 11 15" />
      <line x1="15" y1="15" x2="10.5" y2="10.5" />
    </svg>
  );
}

/** Short stable hash of a rendered SVG string. */
function renderKey(svg: string): string {
  let hash = 5381;
  for (let i = 0; i < svg.length; i++) hash = ((hash << 5) + hash + svg.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

function scopedTypographyCss(css: string, scopeId: string): string {
  const scope = `#${scopeId}`;
  return css
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("/*")) return line;
      return `${scope} ${line}`;
    })
    .join("\n");
}

function scopeInjectedCss(css: string, scopeId: string): string {
  if (!css.trim()) return "";
  const scope = `#${scopeId}`;
  const out: string[] = [];
  let pos = 0;

  while (pos < css.length) {
    const wsEnd = pos;
    while (pos < css.length && /\s/.test(css[pos])) pos++;
    if (pos > wsEnd) {
      out.push(css.slice(wsEnd, pos));
    }
    if (pos >= css.length) break;

    if (css.slice(pos, pos + 2) === "/*") {
      const end = css.indexOf("*/", pos + 2);
      const commentEnd = end === -1 ? css.length : end + 2;
      out.push(css.slice(pos, commentEnd));
      pos = commentEnd;
      continue;
    }

    let bracePos = pos;
    while (bracePos < css.length && css[bracePos] !== "{") bracePos++;
    if (bracePos >= css.length) {
      out.push(css.slice(pos));
      break;
    }

    const selector = css.slice(pos, bracePos).trim();

    let depth = 1;
    let blockPos = bracePos + 1;
    while (blockPos < css.length && depth > 0) {
      if (css[blockPos] === "{") depth++;
      else if (css[blockPos] === "}") depth--;
      blockPos++;
    }
    const blockContent = css.slice(bracePos + 1, blockPos - 1);

    if (selector.startsWith("@keyframes") || selector.startsWith("@-")) {
      out.push(`${selector}{${blockContent}}`);
    } else if (
      selector.startsWith("@media") ||
      selector.startsWith("@supports") ||
      selector.startsWith("@layer")
    ) {
      out.push(`${selector}{${scopeInjectedCss(blockContent, scopeId)}}`);
    } else if (selector.startsWith("@")) {
      out.push(`${selector}{${blockContent}}`);
    } else {
      const scoped = selector
        .split(",")
        .map((s) => {
          const t = s.trim();
          if (!t) return s;
          if (t === ":root") return scope;
          return `${scope} ${t}`;
        })
        .join(",");
      out.push(`${scoped}{${blockContent}}`);
    }

    pos = blockPos;
  }

  return out.join("");
}

export function MermaidPreview({
  code,
  className,
  typography,
  target,
  background,
  source = code,
  onShowLine,
}: MermaidPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // The latest measurement, tagged with the render it describes. It is shown
  // only while that render is still the one on screen and still matches the
  // source, so a stale result can never be read as the current diagram's.
  const [measurement, setMeasurement] = useState<Measurement | null>(null);
  const [renderedCode, setRenderedCode] = useState("");
  const [legibilityOpen, setLegibilityOpen] = useState(false);
  const [outlineFailing, setOutlineFailing] = useState(false);
  const visionMode = useVisionMode();
  const [error, setError] = useState<RenderProblem | null>(null);
  const [page, setPage] = useState<PreviewPage>("theme");
  const activePage = page === "theme" && !background ? "light" : page;
  const pageColor = { theme: background, light: LIGHT_PAGE, dark: DARK_PAGE }[activePage];
  const [svgContent, setSvgContent] = useState<string>("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [injectedCss, setInjectedCss] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");

  const panAnchor = useRef<{ mouseX: number; mouseY: number; tx: number; ty: number } | null>(null);
  const translateRef = useRef({ x: 0, y: 0 });
  const lastPinchDistance = useRef<number | null>(null);
  const lastTapTime = useRef<number>(0);
  // Always-current scale ref so fitToWindow can read the live scale value
  // without needing it in its dependency array (which would make it unstable).
  const scaleRef = useRef(1);
  scaleRef.current = scale;
  const uniqueId = useId().replace(/:/g, "");

  const typographyCss = useMemo(() => {
    if (!typography) return "";
    const raw = generateTypographyCss(typography);
    const previewScopeId = `mermaid-preview-${uniqueId}`;
    return scopedTypographyCss(raw, previewScopeId);
  }, [typography, uniqueId]);

  useEffect(() => {
    translateRef.current = translate;
  }, [translate]);

  const resetView = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, []);

  const fitToWindow = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerW = container.clientWidth;
    const containerH = container.clientHeight;
    if (!containerW || !containerH) return;

    const svg = container.querySelector("svg");
    if (!svg) return;

    // Primary: measure the SVG's natural (scale=1) CSS pixel dimensions using
    // getBoundingClientRect(). This accounts for all ancestor CSS transforms,
    // including the pan/zoom parent div's scale(S). Dividing by scaleRef.current
    // recovers the at-scale-1 rendered size regardless of the user's current
    // zoom level. This avoids the previous approach of inferring pixel dimensions
    // from max-width style attributes and SVG user units (which breaks when
    // max-width is a percentage, or when user units ≠ CSS pixels).
    const rect = svg.getBoundingClientRect();
    const cur = scaleRef.current;
    let svgW = rect.width > 0 && cur > 0 ? rect.width / cur : 0;
    let svgH = rect.height > 0 && cur > 0 ? rect.height / cur : 0;

    // Fallback: viewBox dimensions as CSS pixels.
    // Mermaid sets max-width ≈ viewBox.width, making 1 user unit ≈ 1 CSS pixel.
    if (!svgW || !svgH) {
      const vb = svg.viewBox?.baseVal;
      if (vb && vb.width > 0 && vb.height > 0) {
        svgW = vb.width;
        svgH = vb.height;
      }
    }

    // Optional tighter fit: getBBox returns the tight content bounding box in
    // SVG user units — smaller than the full viewBox for diagram types that
    // reserve extra whitespace (e.g. requirementDiagram, Gantt). Only apply
    // when the tight box is meaningfully smaller to avoid over-zooming diagrams
    // whose edge labels or arrows approach the viewBox boundary.
    if (svgW > 0 && svgH > 0) {
      const vb = svg.viewBox?.baseVal;
      if (vb && vb.width > 0 && vb.height > 0) {
        try {
          const bbox = (svg as SVGGraphicsElement).getBBox();
          if (bbox.width > 0 && bbox.height > 0) {
            const pxPerUnit = svgW / vb.width;
            const tightW = bbox.width * pxPerUnit;
            const tightH = bbox.height * pxPerUnit;
            if (tightW > 0 && tightH > 0 && tightW < svgW * 0.9) {
              svgW = tightW;
              svgH = tightH;
            }
          }
        } catch {
          // getBBox() throws when the SVG is not attached to a visible document
        }
      }
    }

    if (!svgW || !svgH) return;

    const fitScale = clamp(
      Math.min(containerW / svgW, containerH / svgH) * 0.9,
      MIN_SCALE,
      MAX_SCALE
    );

    setScale(Math.round(fitScale * 100) / 100);
    setTranslate({ x: 0, y: 0 });
  }, []); // containerRef and scaleRef are refs — always current, no stale closure risk

  const zoomBy = useCallback((delta: number) => {
    setScale((s) => clamp(Math.round((s + delta) * 100) / 100, MIN_SCALE, MAX_SCALE));
  }, []);

  const zoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(-ZOOM_STEP), [zoomBy]);

  // Wheel zoom — must be non-passive to call preventDefault.
  // Depends on svgContent so the listener re-attaches each time the
  // canvas div mounts (containerRef is null until SVG renders).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setScale((s) => clamp(Math.round((s + delta) * 100) / 100, MIN_SCALE, MAX_SCALE));
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [svgContent]);

  // Mouse pan start; middle-button (button 1) resets view
  const onMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button === 1) {
        e.preventDefault(); // prevent browser auto-scroll mode
        resetView();
        return;
      }
      if (e.button !== 0) return;
      e.preventDefault();
      panAnchor.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        tx: translateRef.current.x,
        ty: translateRef.current.y,
      };
      setIsPanning(true);
    },
    [resetView]
  );

  // Mouse pan move/end at window level so dragging outside container still works
  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: MouseEvent) => {
      if (!panAnchor.current) return;
      setTranslate({
        x: panAnchor.current.tx + e.clientX - panAnchor.current.mouseX,
        y: panAnchor.current.ty + e.clientY - panAnchor.current.mouseY,
      });
    };
    const onUp = () => {
      panAnchor.current = null;
      setIsPanning(false);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isPanning]);

  // Touch: pinch-to-zoom + double-tap reset
  const onTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        lastPinchDistance.current = Math.hypot(dx, dy);
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapTime.current < 300) {
          resetView();
          lastTapTime.current = 0;
        } else {
          lastTapTime.current = now;
        }
      }
    },
    [resetView]
  );

  const onTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && lastPinchDistance.current !== null) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const distance = Math.hypot(dx, dy);
      const factor = distance / lastPinchDistance.current;
      setScale((s) => clamp(s * factor, MIN_SCALE, MAX_SCALE));
      lastPinchDistance.current = distance;
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    lastPinchDistance.current = null;
  }, []);

  const onDoubleClick = useCallback(() => resetView(), [resetView]);

  // Diagram rendering
  useEffect(() => {
    setWarnings([]);
    if (!code.trim()) {
      setSvgContent("");
      setInjectedCss("");
      setError(null);
      setLoading(false);
      return;
    }

    let canceled = false;
    const diagramId = `mermaid-${uniqueId}-${Date.now()}`;
    setLoading(true);

    void queuePreviewRender(async () => {
      if (canceled) return;
      try {
        // Keep any styles from optional renderers scoped to this preview.
        const renderCapture = createStyleCapture();
        let result: Awaited<ReturnType<typeof renderDiagram>>;
        let renderCapturedCss = "";
        try {
          result = await renderDiagram(diagramId, code, { target });
        } finally {
          renderCapturedCss = renderCapture.finish();
        }

        const capturedCss = renderCapturedCss;

        if (!canceled) {
          const messages = [...new Set((result.warnings ?? []).map((warning) => warning.message))];
          setWarnings(messages);
          setSvgContent(result.svg);
          setRenderedCode(code);
          setInjectedCss(
            capturedCss ? scopeInjectedCss(capturedCss, `mermaid-preview-${uniqueId}`) : ""
          );
          setError(null);
          setLoading(false);
          setStatusAnnouncement(
            messages.length ? "Diagram rendered with warnings" : "Diagram rendered"
          );
        }
      } catch (err) {
        if (!canceled) {
          const problem = describeRenderError(err, code, source);
          setError(problem);
          setSvgContent("");
          setInjectedCss("");
          setLoading(false);
          const position = problem.line ? ` on line ${problem.line}` : "";
          setStatusAnnouncement(`Render error${position}: ${problem.summary.slice(0, 160)}`);
        }
      }
    });

    return () => {
      canceled = true;
    };
  }, [code, source, target, uniqueId]);

  // Auto-fit whenever a new SVG is committed to the DOM.
  // If the container has zero dimensions (e.g., the tab is not yet active or the
  // panel flex layout has not resolved), defer via ResizeObserver and fit on the
  // first frame where non-zero dimensions are available.
  useEffect(() => {
    if (!svgContent) return;
    const container = containerRef.current;
    if (!container) return;

    if (container.clientWidth > 0 && container.clientHeight > 0) {
      fitToWindow();
      return;
    }

    const ro = new ResizeObserver(() => {
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        ro.disconnect();
        fitToWindow();
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [svgContent, fitToWindow]);

  // Measure label contrast once the SVG and its scoped styles are in the DOM.
  // A hidden or zero-size preview is measured when it first gets a size.
  useEffect(() => {
    if (!svgContent) return;
    const stage = stageRef.current;
    if (!stage) return;

    let canceled = false;
    let frame = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    let observer: ResizeObserver | undefined;

    const measure = () => {
      if (canceled) return;
      const svg = stage.querySelector("svg");
      if (!svg) return;
      try {
        const report = measureSvgLegibility(svg as SVGSVGElement, { canvasColor: pageColor });
        // Text with no measurable box means layout has not settled. Try again
        // shortly instead of reporting an empty diagram.
        if (
          report.total + report.unmeasured === 0 &&
          attempts < 5 &&
          svg.querySelector("text, foreignObject")
        ) {
          attempts += 1;
          retry = setTimeout(schedule, 120);
          return;
        }
        const stageRect = stage.getBoundingClientRect();
        const zoom = scaleRef.current || 1;
        setMeasurement({
          svg: svgContent,
          pageColor,
          report,
          outlines: report.labels
            .filter((label) => label.level === "fail")
            .map((label) => ({
              left: (label.rect.left - stageRect.left) / zoom,
              top: (label.rect.top - stageRect.top) / zoom,
              width: label.rect.width / zoom,
              height: label.rect.height / zoom,
            })),
        });
      } catch {
        // Measurement is advisory. A renderer quirk must never break the preview.
        setMeasurement(null);
      }
    };

    const schedule = () => {
      // Two frames: one for React to commit the scoped styles, one for layout.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(measure);
      });
    };

    const rect = stage.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      schedule();
    } else if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        const next = stage.getBoundingClientRect();
        if (next.width > 0 && next.height > 0) {
          observer?.disconnect();
          schedule();
        }
      });
      observer.observe(stage);
    }

    return () => {
      canceled = true;
      cancelAnimationFrame(frame);
      clearTimeout(retry);
      observer?.disconnect();
    };
  }, [svgContent, typographyCss, injectedCss, pageColor]);

  const current =
    measurement !== null &&
    measurement.svg === svgContent &&
    measurement.pageColor === pageColor &&
    renderedCode === code
      ? measurement
      : null;
  const legibility = current?.report ?? null;
  const outlineBoxes = current?.outlines ?? [];
  const legibilityKey = current ? renderKey(current.svg) : undefined;

  const visionFilterDomId = `mtb-vision-${uniqueId}`;
  const visionMatrix = visionModeInfo(visionMode).matrix;

  const btnBase = "forge-preview-btn";
  const isEmpty = !code.trim();
  const isLoadingInitial = loading && !svgContent && !error;

  const previewScopeId = `mermaid-preview-${uniqueId}`;

  return (
    <div
      id={previewScopeId}
      className={`relative overflow-hidden ${className ?? ""}`}
      data-legibility-state={legibility ? "measured" : "pending"}
      data-legibility-key={legibilityKey}
      data-legibility-total={legibility?.total}
      data-legibility-failing={legibility?.failing}
      data-legibility-unmeasured={legibility?.unmeasured}
      data-vision-mode={visionMode}
    >
      {typographyCss && <style>{typographyCss}</style>}
      {injectedCss && <style>{injectedCss}</style>}
      {/* Always-mounted screen reader live region — stays in the DOM across all render states */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {statusAnnouncement}
      </div>

      {isEmpty ? (
        <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 9h1M9 12h1M9 15h1M13 9h2M13 12h2M13 15h2" />
          </svg>
          <p className="text-sm">Paste a Mermaid diagram to see the preview</p>
        </div>
      ) : isLoadingInitial ? (
        <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-3">
          <svg
            className="animate-spin w-8 h-8 text-primary/60"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
          <p className="text-xs">Rendering diagram…</p>
        </div>
      ) : error ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3">
          <div className="w-full max-w-lg max-h-full overflow-auto rounded-lg border border-destructive/30 bg-destructive/8 p-4">
            <p className="text-sm font-semibold text-destructive mb-1">
              {error.link ? "Plugin needed" : "Render Error"}
            </p>
            <p className="text-sm text-foreground whitespace-pre-wrap break-words">
              {error.line ? `Line ${error.line}: ` : ""}
              <MessageText text={error.summary} />
            </p>
            {error.frame && (
              <pre className="mt-3 overflow-x-auto rounded border border-border bg-background p-2 text-xs text-foreground font-mono">
                {error.frame}
              </pre>
            )}
            {error.link && (
              <a
                href={error.link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-sm font-medium underline text-foreground"
              >
                Open {error.link.label}
              </a>
            )}
            {onShowLine && error.line && (
              <button
                type="button"
                className="workspace-button mt-3"
                onClick={() => onShowLine(error.line!)}
              >
                Go to line {error.line}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Pan/zoom canvas */}
          <div
            ref={containerRef}
            data-preview-page={activePage}
            className="w-full h-full overflow-hidden select-none flex items-center justify-center rounded-md"
            style={{
              cursor: isPanning ? "grabbing" : "grab",
              touchAction: "none",
              backgroundColor: pageColor,
            }}
            onMouseDown={onMouseDown}
            onDoubleClick={onDoubleClick}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onTouchCancel={onTouchEnd}
            title="Drag to pan · Scroll to zoom · Double-click to reset"
          >
            <div
              style={{
                position: "relative",
                transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
                transformOrigin: "center center",
                flexShrink: 0,
                filter: visionMatrix ? `url(#${visionFilterDomId})` : undefined,
              }}
            >
              <div ref={stageRef} dangerouslySetInnerHTML={{ __html: svgContent }} />
              {outlineFailing &&
                outlineBoxes.map((box, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    data-legibility-outline
                    className="pointer-events-none absolute rounded-sm border-2 border-dashed border-destructive"
                    style={{
                      left: box.left - 3,
                      top: box.top - 3,
                      width: box.width + 6,
                      height: box.height + 6,
                    }}
                  />
                ))}
            </div>
          </div>

          {visionMatrix && (
            <svg width="0" height="0" aria-hidden="true" className="absolute" focusable="false">
              <filter id={visionFilterDomId} colorInterpolationFilters="linearRGB">
                <feColorMatrix type="matrix" values={visionMatrix} />
              </filter>
            </svg>
          )}

          <LegibilityPanel
            report={legibility}
            open={legibilityOpen}
            onOpenChange={setLegibilityOpen}
            outline={outlineFailing}
            onOutlineChange={setOutlineFailing}
            visionMode={visionMode}
            onVisionModeChange={setVisionMode}
            canvasFromTheme={activePage === "theme"}
          />

          {warnings.length > 0 && (
            <details className="absolute top-2 left-2 z-10 max-h-[60%] max-w-[90%] overflow-auto rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground shadow-sm">
              <summary className="cursor-pointer font-medium">
                {warnings.length} renderer {warnings.length === 1 ? "warning" : "warnings"}
              </summary>
              <ul className="mt-2 max-w-md list-disc space-y-1 pl-4 break-words">
                {warnings.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </details>
          )}

          <label className="absolute bottom-2 left-2 z-10 flex items-center gap-1 forge-preview-controls">
            <span className="forge-preview-counter">Page</span>
            <select
              className="forge-preview-select"
              value={activePage}
              onChange={(event) => setPage(event.target.value as PreviewPage)}
            >
              {background && <option value="theme">Theme background</option>}
              <option value="light">Light page</option>
              <option value="dark">Dark page</option>
            </select>
          </label>

          {/* Controls overlay */}
          <div
            className="absolute bottom-2 right-2 z-10 flex items-center gap-0.5 forge-preview-controls"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              className={btnBase}
              onClick={zoomOut}
              title="Zoom out (scroll down)"
              disabled={scale <= MIN_SCALE}
              aria-label="Zoom out"
            >
              <IconZoomOut />
            </button>
            <span className="forge-preview-counter tabular-nums" title="Current zoom level">
              {Math.round(scale * 100)}%
            </span>
            <button
              className={btnBase}
              onClick={zoomIn}
              title="Zoom in (scroll up)"
              disabled={scale >= MAX_SCALE}
              aria-label="Zoom in"
            >
              <IconZoomIn />
            </button>
            <div className="mx-0.5 h-3.5 w-px bg-white/15" />
            <button
              className={btnBase}
              onClick={fitToWindow}
              title="Fit to window"
              aria-label="Fit to window"
            >
              <IconFit />
            </button>
            <div className="mx-0.5 h-3.5 w-px bg-white/15" />
            <button
              className={btnBase}
              onClick={resetView}
              title="Reset view (double-click)"
              aria-label="Reset view"
            >
              <IconReset />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
