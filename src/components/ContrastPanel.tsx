import { useEffect, useRef, useState } from "react";
import type { Palette } from "@/lib/palettes";
import { auditTheme, type ThemeCheck } from "@/lib/theme-audit";

interface ContrastPanelProps {
  palette: Palette;
  onColorChange: (key: string, value: string) => void;
}

// Rounds down so that a failing 4.49 never reads as "4.5:1, needs 4.5:1".
const formatRatio = (ratio: number) => `${Math.floor(ratio * 10) / 10}:1`;

const BUTTON =
  "shrink-0 text-[11px] px-2 py-1 rounded-md border border-border bg-background text-foreground font-medium hover:bg-muted hover:border-primary/40 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary";

export function ContrastPanel({ palette, onColorChange }: ContrastPanelProps) {
  const [showPassing, setShowPassing] = useState(false);
  const [fixed, setFixed] = useState<{ message: string; values: [string, string][] } | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);

  // The clicked button leaves the list, so focus moves to the next one, or to the summary.
  useEffect(() => {
    if (!fixed) return;
    const next = sectionRef.current?.querySelector<HTMLElement>("[data-fix]");
    (next ?? summaryRef.current)?.focus();
  }, [fixed]);

  const checks = auditTheme(palette);
  const themeChecks = checks.filter((check) => !check.page);
  const failing = themeChecks.filter((check) => !check.passes);
  const passing = themeChecks.filter((check) => check.passes);
  const fixable = failing.filter((check) => check.suggestion);
  const pageInks = [...new Set(checks.filter((c) => c.page).map((c) => c.inkKey))];

  // A reset or a manual edit makes an earlier announcement untrue.
  const announcement = fixed?.values.every(([key, value]) =>
    palette.colors.some((color) => color.key === key && color.value === value)
  )
    ? fixed.message
    : "";

  const fix = (targets: ThemeCheck[], message: string) => {
    const values = new Map(targets.map((check) => [check.inkKey, check.suggestion!]));
    values.forEach((value, key) => onColorChange(key, value));
    setFixed({ message, values: [...values] });
  };

  const row = (check: ThemeCheck) => (
    <li key={check.id} className="flex items-start gap-2 py-1.5">
      <span
        aria-hidden="true"
        className="w-7 h-7 shrink-0 rounded border border-border flex items-center justify-center text-xs font-medium"
        style={{ color: check.ink, backgroundColor: check.fill }}
      >
        Aa
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-foreground leading-snug">{check.label}</p>
        <p className="text-[11px] text-muted-foreground">
          {formatRatio(check.ratio)}, needs {check.minimum}:1
        </p>
        {check.note && (
          <p className="text-[11px] text-muted-foreground leading-snug">{check.note}</p>
        )}
      </div>
      {check.suggestion && (
        <button
          type="button"
          data-fix
          className={BUTTON}
          aria-label={`Fix ${check.label.toLowerCase()}`}
          onClick={() => fix([check], `Fixed ${check.label.toLowerCase()}.`)}
        >
          Fix
        </button>
      )}
    </li>
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Readability"
      className="border-b border-border px-4 py-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-medium text-foreground">Readability</h4>
        {fixable.length > 1 && (
          <button
            type="button"
            className={BUTTON}
            onClick={() => fix(fixable, `Fixed ${fixable.length} checks.`)}
          >
            Fix all
          </button>
        )}
      </div>
      <p ref={summaryRef} tabIndex={-1} className="text-[11px] text-muted-foreground mt-1">
        {failing.length === 0
          ? "All text in this theme can be read"
          : `${failing.length} of ${themeChecks.length} checks ${failing.length === 1 ? "needs" : "need"} attention`}
      </p>
      <p role="status" aria-live="polite" className="text-[11px] text-foreground">
        {announcement}
      </p>
      {failing.length > 0 && <ul>{failing.map(row)}</ul>}
      {passing.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showPassing}
            onClick={() => setShowPassing((value) => !value)}
            className="text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground py-1"
          >
            {showPassing ? "Hide passing checks" : "Show passing checks"}
          </button>
          {showPassing && <ul>{passing.map(row)}</ul>}
        </>
      )}
      {pageInks.length > 0 && (
        <div className="mt-1.5 text-[11px] text-muted-foreground leading-snug">
          <p>Drawn on the page, without the theme background:</p>
          <ul>
            {pageInks.map((inkKey) => {
              const pages = checks.filter((c) => c.page && c.inkKey === inkKey);
              return (
                <li key={inkKey}>
                  {pages[0].label}:{" "}
                  {pages
                    .map((c) => `${c.passes ? "works" : "hard to see"} on ${c.page} pages`)
                    .join(", ")}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
