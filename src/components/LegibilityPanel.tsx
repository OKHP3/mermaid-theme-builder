import { useId } from "react";
import { formatRatio } from "@/lib/contrast";
import { type LegibilityReport, type MeasuredPair, describeReport } from "@/lib/legibility";
import { VISION_MODES, type VisionMode, visionModeInfo } from "@/lib/vision-simulation";

interface LegibilityPanelProps {
  /** Null while the first measurement is pending or when it could not run. */
  report: LegibilityReport | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outline: boolean;
  onOutlineChange: (outline: boolean) => void;
  visionMode: VisionMode;
  onVisionModeChange: (mode: VisionMode) => void;
  /** True when the page color came from the theme rather than the app canvas. */
  canvasFromTheme: boolean;
}

const MAX_PAIRS_SHOWN = 12;

function levelLabel(pair: MeasuredPair): string {
  if (pair.level === "fail") return "Below AA";
  return pair.level;
}

function PairRow({ pair }: { pair: MeasuredPair }) {
  const failing = pair.level === "fail";
  return (
    <li className="flex items-start gap-2 py-1.5" data-legibility-pair={pair.level}>
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-6 w-8 shrink-0 items-center justify-center rounded border border-border text-[11px] font-semibold"
        style={{ color: pair.foreground, backgroundColor: pair.background }}
      >
        Aa
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-mono tabular-nums text-foreground">{formatRatio(pair.ratio)}</span>
          <span
            className={
              failing
                ? "rounded bg-destructive/10 px-1 text-[10px] font-semibold text-destructive"
                : "rounded bg-muted px-1 text-[10px] font-medium text-muted-foreground"
            }
          >
            {levelLabel(pair)}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {pair.count} {pair.count === 1 ? "label" : "labels"}
            {pair.large ? ", large text" : ""}
            {pair.onCanvas ? ", on the page" : ""}
          </span>
        </span>
        <span className="block truncate text-[11px] text-muted-foreground" title={pair.sample}>
          <span className="font-mono">{pair.foreground}</span> on{" "}
          <span className="font-mono">{pair.background}</span>, for example "{pair.sample}"
        </span>
        {pair.onCanvas && pair.onLightPage !== undefined && pair.onDarkPage !== undefined && (
          <span className="block text-[10px] text-muted-foreground">
            On a white page {formatRatio(pair.onLightPage)}. On a dark page{" "}
            {formatRatio(pair.onDarkPage)}.
          </span>
        )}
      </span>
    </li>
  );
}

/**
 * Contrast badge and details for one diagram preview, plus the color vision
 * simulation control. Rendered inside `MermaidPreview`.
 */
export function LegibilityPanel({
  report,
  open,
  onOpenChange,
  outline,
  onOutlineChange,
  visionMode,
  onVisionModeChange,
  canvasFromTheme,
}: LegibilityPanelProps) {
  const panelId = useId();
  const visionId = useId();
  const outlineId = useId();

  const measured = report !== null && (report.total > 0 || report.unmeasured > 0);
  if (!measured && visionMode === "normal") return null;

  const failing = report?.failing ?? 0;
  const total = report?.total ?? 0;
  const summary = report ? describeReport(report) : "Contrast not measured";
  const simulating = visionMode !== "normal";

  let badgeText: string;
  if (!report || total === 0) badgeText = "Contrast n/a";
  else if (failing === 0) badgeText = `AA ${total}/${total}`;
  else badgeText = `AA ${total - failing}/${total}`;

  const dotClass =
    !report || total === 0 ? "bg-white/40" : failing === 0 ? "bg-emerald-400" : "bg-red-400";

  return (
    <div
      className="absolute right-2 top-2 z-10 flex max-h-[calc(100%-3.5rem)] max-w-[min(22rem,calc(100%-1rem))] flex-col items-end gap-1"
      onMouseDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      data-legibility-panel
    >
      <div className="forge-preview-controls flex items-center gap-1">
        <button
          type="button"
          className="flex h-6 items-center gap-1.5 rounded px-1.5 font-mono text-[10px] leading-none text-[color:var(--okh-forge-code-fg)] hover:bg-white/10"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => onOpenChange(!open)}
          title="Text contrast measured in this preview"
        >
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dotClass}`} />
          <span aria-hidden="true">{badgeText}</span>
          <span className="sr-only">
            {summary}. {open ? "Hide" : "Show"} contrast details.
          </span>
        </button>
        {simulating && (
          <button
            type="button"
            className="flex h-6 items-center gap-1 rounded px-1.5 text-[10px] leading-none text-[color:var(--okh-forge-code-fg)] hover:bg-white/10"
            onClick={() => onVisionModeChange("normal")}
            title="Stop the color vision simulation"
          >
            <span>{visionModeInfo(visionMode).label}</span>
            <span aria-hidden="true">×</span>
            <span className="sr-only">Stop simulation</span>
          </button>
        )}
      </div>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Contrast details"
          className="w-full min-w-[16rem] overflow-auto rounded-md border border-border bg-background p-3 text-xs text-foreground shadow-lg"
        >
          <p className="font-semibold" data-legibility-summary>
            {summary}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            WCAG AA asks for 4.5:1, or 3:1 for large text. Measured from the colors drawn in this
            preview.
          </p>

          {report && report.pairs.length > 0 && (
            <ul className="mt-2 divide-y divide-border">
              {report.pairs.slice(0, MAX_PAIRS_SHOWN).map((pair) => (
                <PairRow
                  key={`${pair.foreground}-${pair.background}-${pair.large}-${pair.onCanvas}`}
                  pair={pair}
                />
              ))}
            </ul>
          )}
          {report && report.pairs.length > MAX_PAIRS_SHOWN && (
            <p className="mt-1 text-[10px] text-muted-foreground">
              {report.pairs.length - MAX_PAIRS_SHOWN} more color pairings are not listed.
            </p>
          )}

          {report && report.failing > 0 && (
            <label
              htmlFor={outlineId}
              className="mt-2 flex cursor-pointer items-center gap-2 text-[11px]"
            >
              <input
                id={outlineId}
                type="checkbox"
                checked={outline}
                onChange={(event) => onOutlineChange(event.target.checked)}
              />
              Outline low-contrast labels in the diagram
            </label>
          )}

          {report && (report.unmeasured > 0 || report.truncated) && (
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              {report.unmeasured > 0 &&
                `${report.unmeasured} ${report.unmeasured === 1 ? "label sits" : "labels sit"} on a hatched, gradient, or pattern fill and ${report.unmeasured === 1 ? "was" : "were"} not measured. `}
              {report.truncated && "This diagram is large. Only the first labels were measured."}
            </p>
          )}
          {report && report.labels.some((label) => label.onCanvas) && (
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Labels with no shape behind them are measured against{" "}
              <span className="font-mono">{report.canvas}</span>,{" "}
              {canvasFromTheme ? "the page color this theme declares" : "the preview background"}.
              The page your diagram lands on may differ.
            </p>
          )}

          <div className="mt-3 border-t border-border pt-2">
            <label htmlFor={visionId} className="block text-[11px] font-medium">
              Simulate color vision
            </label>
            <select
              id={visionId}
              className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-xs"
              value={visionMode}
              onChange={(event) => onVisionModeChange(event.target.value as VisionMode)}
            >
              {VISION_MODES.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
              {visionModeInfo(visionMode).description} Approximate. Applies to every preview until
              you turn it off. Downloads are not affected.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
