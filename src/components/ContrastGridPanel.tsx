import { useMemo } from "react";
import { formatRatio } from "@/lib/contrast";
import {
  DECLARED_PAIRINGS,
  type GridCell,
  auditDeclaredPairings,
  buildContrastGrid,
} from "@/lib/legibility";
import type { ThemeColor } from "@/lib/palettes";

interface ContrastGridPanelProps {
  /** Effective theme colors, with any edits applied. */
  colors: ThemeColor[];
  onColorChange: (key: string, value: string) => void;
}

/** Number of declared pairings below AA. Shown on the section header. */
export function countDeclaredIssues(colors: ThemeColor[]): number {
  return auditDeclaredPairings(buildContrastGrid(colors)).reduce(
    (sum, issue) => sum + issue.failingFills.length,
    0
  );
}

/** Short fill names that fit under a sample. Full labels stay in the tooltip. */
const SHORT_FILL_NAMES: Record<string, string> = {
  primaryColor: "Primary",
  secondaryColor: "Second",
  tertiaryColor: "Tertiary",
  mainBkg: "Node",
  clusterBkg: "Group",
  edgeLabelBackground: "Edge",
  background: "Page",
};

function Cell({ cell, text, declared }: { cell: GridCell; text: string; declared: boolean }) {
  const failing = cell.level === "fail";
  const ratio = cell.ratio === null ? "n/a" : formatRatio(cell.ratio);
  const status = failing ? "below AA" : cell.level === "AAA" ? "passes AAA" : "passes AA";
  return (
    <li
      className="flex w-12 flex-col items-center gap-0.5"
      title={`${cell.fillLabel}: ${ratio}, ${status}`}
      data-contrast-cell={failing ? "fail" : "pass"}
      data-declared={declared ? "true" : undefined}
    >
      <span
        aria-hidden="true"
        className={`flex h-7 w-10 items-center justify-center rounded text-[11px] font-semibold ${
          failing && declared
            ? "outline outline-2 outline-offset-1 outline-destructive"
            : declared
              ? "outline outline-1 outline-offset-1 outline-foreground/50"
              : "border border-border"
        } ${failing && !declared ? "opacity-70" : ""}`}
        style={{ color: text, backgroundColor: cell.fill }}
      >
        Aa
      </span>
      <span
        aria-hidden="true"
        className={`font-mono text-[9px] tabular-nums ${
          failing ? "font-semibold text-destructive" : "text-muted-foreground"
        }`}
      >
        {cell.ratio === null ? "n/a" : cell.ratio.toFixed(1)}
      </span>
      <span aria-hidden="true" className="text-[9px] leading-none text-muted-foreground">
        {SHORT_FILL_NAMES[cell.fillKey] ?? cell.fillLabel}
      </span>
      <span className="sr-only">
        On {cell.fillLabel}: {ratio}, {status}
        {declared ? ", normally drawn here" : ""}.
      </span>
    </li>
  );
}

/**
 * Contrast grid for the theme being edited. Every declared text color is
 * shown on every declared fill, with a one-step fix for the pairings the
 * author controls directly.
 */
export function ContrastGridPanel({ colors, onColorChange }: ContrastGridPanelProps) {
  const grid = useMemo(() => buildContrastGrid(colors), [colors]);
  const issues = useMemo(() => auditDeclaredPairings(grid), [grid]);
  const issueByKey = useMemo(
    () => new Map(issues.map((issue) => [issue.textKey, issue])),
    [issues]
  );

  const issueCount = issues.reduce((sum, issue) => sum + issue.failingFills.length, 0);

  if (grid.rows.length === 0 || grid.fills.length === 0) {
    return (
      <p className="p-3 text-[11px] text-muted-foreground">
        Enter hex, rgb, or hsl colors to check contrast.
      </p>
    );
  }

  return (
    <div className="space-y-3 p-3" data-contrast-grid>
      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Each sample shows one text color on one fill, with its contrast ratio. WCAG AA asks for 4.5
        or more. Outlined samples are where that text is normally drawn. The other pairings are
        handled for you: derived labels are adjusted to stay readable when a theme is applied.
      </p>

      <p
        className={`text-[11px] font-medium ${issueCount > 0 ? "text-destructive" : "text-foreground"}`}
        role="status"
        data-contrast-summary
      >
        {issueCount === 0
          ? "Every outlined pairing reaches AA."
          : `${issueCount} outlined ${issueCount === 1 ? "pairing is" : "pairings are"} below AA.`}
      </p>

      {grid.rows.map((row) => {
        const declared = DECLARED_PAIRINGS[row.textKey] ?? [];
        const issue = issueByKey.get(row.textKey);
        return (
          <section key={row.textKey} aria-label={`${row.textLabel} contrast`}>
            <h4 className="flex items-baseline justify-between gap-2 text-[11px] font-medium text-foreground">
              <span>{row.textLabel}</span>
              <span className="font-mono text-[10px] font-normal text-muted-foreground">
                {row.text}
              </span>
            </h4>
            <ul className="mt-1.5 flex flex-wrap gap-x-1 gap-y-2">
              {row.cells.map((cell) => (
                <Cell
                  key={cell.fillKey}
                  cell={cell}
                  text={row.text}
                  declared={declared.includes(cell.fillKey)}
                />
              ))}
            </ul>
            {issue && (
              <div className="mt-2 rounded border border-destructive/30 bg-destructive/5 p-2 text-[11px]">
                <p className="text-foreground">
                  Below AA on {issue.failingFills.map((fill) => fill.label).join(", ")}.
                </p>
                {issue.suggestion ? (
                  <button
                    type="button"
                    className="workspace-button mt-1.5 flex items-center gap-1.5"
                    onClick={() => onColorChange(issue.textKey, issue.suggestion as string)}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-sm border border-border"
                      style={{ backgroundColor: issue.suggestion }}
                    />
                    Use {issue.suggestion}
                  </button>
                ) : (
                  <p className="mt-1 text-muted-foreground">
                    No single shade of this color reads on all of them. Change one of the fills.
                  </p>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
