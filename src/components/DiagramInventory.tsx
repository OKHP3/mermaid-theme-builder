import { useState, useMemo, useCallback } from "react";
import { CapabilityNote } from "@/components/CapabilityNote";
import {
  DIAGRAM_CAPABILITIES,
  CAPABILITY_GAPS,
  MERMAID_VERSION_VERIFIED,
  SUPPORT_STATUS_LABELS,
  SUPPORT_STATUS_STYLES,
  THEME_CONFIDENCE_LABELS,
  THEME_CONFIDENCE_STYLES,
  NOTATION_COMPLIANCE_LABELS,
  STABILITY_LABELS,
  type DiagramCapability,
  type GapEntry,
  type SupportStatus,
  type GapSupportStatus,
} from "@/data/mermaid-capabilities";

type FilterTab = "all" | "native" | "beta" | "gaps";

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "native", label: "Native" },
  { id: "beta", label: "Beta" },
  { id: "gaps", label: "Gaps & Unsupported" },
];

function StatusBadge({ status }: { status: SupportStatus | GapSupportStatus }) {
  return (
    <span
      className={`inline-flex items-center text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full border ${SUPPORT_STATUS_STYLES[status]}`}
    >
      {SUPPORT_STATUS_LABELS[status]}
    </span>
  );
}

function ThemeBadge({ confidence }: { confidence: string }) {
  const style =
    THEME_CONFIDENCE_STYLES[confidence as keyof typeof THEME_CONFIDENCE_STYLES] ??
    "bg-muted text-muted-foreground";
  const label =
    THEME_CONFIDENCE_LABELS[confidence as keyof typeof THEME_CONFIDENCE_LABELS] ?? confidence;
  return (
    <span
      className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded ${style}`}
    >
      {label}
    </span>
  );
}

function StabilityDot({ stability }: { stability: DiagramCapability["stability"] }) {
  return (
    <span
      className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${stability === "beta" ? "bg-sky-400" : "bg-emerald-400"}`}
      title={STABILITY_LABELS[stability]}
      role="img"
      aria-label={STABILITY_LABELS[stability]}
    />
  );
}

function CapabilityRow({ cap }: { cap: DiagramCapability }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <tr className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
        <th scope="row" className="px-3 py-2.5 text-left font-normal align-top">
          <div className="flex items-center gap-1.5">
            <StabilityDot stability={cap.stability} />
            <span className="text-xs font-medium text-foreground whitespace-nowrap">
              {cap.displayName}
            </span>
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">{cap.id}</div>
        </th>
        <td className="px-3 py-2.5 align-top">
          <StatusBadge status={cap.supportStatus} />
        </td>
        <td className="px-3 py-2.5 align-top">
          <ThemeBadge confidence={cap.themeConfidence} />
        </td>
        <td className="px-3 py-2.5 align-top hidden md:table-cell">
          <span className="text-[10px] text-muted-foreground">
            {NOTATION_COMPLIANCE_LABELS[cap.notationCompliance]}
          </span>
        </td>
        <td className="px-3 py-2.5 align-top hidden lg:table-cell max-w-[220px]">
          <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
            {cap.description}
          </p>
        </td>
        <td className="px-3 py-2.5 align-top">
          {cap.exampleFile ? (
            <div className="flex items-center gap-1">
              {cap.examplePending ? (
                <span className="text-[10px] text-muted-foreground italic">pending</span>
              ) : (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                  ✓
                </span>
              )}
              <span className="text-[10px] text-muted-foreground font-mono hidden xl:block truncate max-w-[160px]">
                {cap.exampleFile}
              </span>
            </div>
          ) : (
            <span className="text-[10px] text-muted-foreground/40">—</span>
          )}
        </td>
        <td className="px-3 py-2.5 align-top w-6">
          <button
            onClick={() => setExpanded((v) => !v)}
            className={`transition-colors ${expanded ? "text-sky-500" : "text-muted-foreground hover:text-foreground"}`}
            title={expanded ? "Hide details" : "Show details"}
            aria-label={`${expanded ? "Hide" : "Show"} details for ${cap.displayName}`}
            aria-expanded={expanded}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-border bg-sky-50/40 dark:bg-sky-950/10">
          <td colSpan={7} className="px-4 py-3">
            <CapabilityNote capability={cap} />
          </td>
        </tr>
      )}
    </>
  );
}

function GapRow({ gap }: { gap: GapEntry }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <tr className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
        <th scope="row" className="px-3 py-2.5 text-left font-normal align-top">
          <span className="text-xs font-medium text-foreground whitespace-nowrap">
            {gap.displayName}
          </span>
          <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">{gap.id}</div>
        </th>
        <td className="px-3 py-2.5 align-top">
          <StatusBadge status={gap.supportStatus} />
        </td>
        <td className="px-3 py-2.5 align-top">
          <ThemeBadge confidence={gap.themeConfidence} />
        </td>
        <td className="px-3 py-2.5 align-top hidden md:table-cell">
          <span className="text-[10px] text-muted-foreground">
            {NOTATION_COMPLIANCE_LABELS[gap.notationCompliance]}
          </span>
        </td>
        <td className="px-3 py-2.5 align-top hidden lg:table-cell max-w-[220px]">
          <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
            {gap.description}
          </p>
          {gap.approximatedBy && (
            <span className="inline-block mt-0.5 text-[10px] text-sky-600 dark:text-sky-400">
              Approx. via {gap.approximatedBy}
            </span>
          )}
        </td>
        <td className="px-3 py-2.5 align-top">
          <span className="text-[10px] text-muted-foreground/40 italic">none</span>
        </td>
        <td className="px-3 py-2.5 align-top w-6">
          <button
            onClick={() => setExpanded((v) => !v)}
            className={`transition-colors ${expanded ? "text-amber-600 dark:text-amber-300" : "text-amber-500 hover:text-amber-600 dark:text-amber-400"}`}
            title={expanded ? "Hide details" : "Show gap details"}
            aria-expanded={expanded}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
              <path
                fillRule="evenodd"
                d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-border bg-amber-50/40 dark:bg-amber-950/10">
          <td colSpan={7} className="px-4 py-3">
            <div className="rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700/40 px-4 py-3">
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300 mb-1">
                {gap.link
                  ? "Capability gap: not part of Mermaid itself"
                  : "Capability gap — not implementable in Mermaid"}
              </p>
              <p className="text-xs text-amber-700/80 dark:text-amber-400/80 leading-relaxed">
                {gap.warning}
              </p>
              {gap.link && (
                <a
                  href={gap.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-1.5 text-xs font-medium underline text-amber-800 dark:text-amber-300"
                >
                  Open {gap.link.label}
                </a>
              )}
              {gap.approximatedBy && (
                <p className="text-[11px] text-sky-600 dark:text-sky-400 mt-1.5">
                  Can be approximated using: {gap.approximatedBy}
                </p>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

interface DiagramInventoryProps {
  onClose?: () => void;
  embedded?: boolean;
  open?: boolean;
  onToggle?: () => void;
}

export function DiagramInventory({
  onClose,
  embedded = false,
  open: controlledOpen,
  onToggle: onControlledToggle,
}: DiagramInventoryProps) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");

  const filteredCapabilities = useMemo(() => {
    let caps = DIAGRAM_CAPABILITIES.filter((c) => c.id !== "unknown");
    if (filter === "native") caps = caps.filter((c) => c.supportStatus === "native");
    else if (filter === "beta") caps = caps.filter((c) => c.stability === "beta");
    else if (filter === "gaps") caps = [];
    if (search.trim()) {
      const q = search.toLowerCase();
      caps = caps.filter(
        (c) =>
          c.displayName.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.bestUsedFor.toLowerCase().includes(q)
      );
    }
    return caps;
  }, [filter, search]);

  const filteredGaps = useMemo(() => {
    if (filter !== "all" && filter !== "gaps") return [];
    let gaps = CAPABILITY_GAPS;
    if (search.trim()) {
      const q = search.toLowerCase();
      gaps = gaps.filter(
        (g) =>
          g.displayName.toLowerCase().includes(q) ||
          g.id.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
      );
    }
    return gaps;
  }, [filter, search]);

  const tableHeader = (
    <thead>
      <tr className="border-b border-border bg-muted/40">
        <th
          scope="col"
          className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-36"
        >
          Diagram Type
        </th>
        <th
          scope="col"
          className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-24"
        >
          Support
        </th>
        <th
          scope="col"
          className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-28"
        >
          Theme Confidence
        </th>
        <th
          scope="col"
          className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hidden md:table-cell"
        >
          Notation
        </th>
        <th
          scope="col"
          className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hidden lg:table-cell"
        >
          Description
        </th>
        <th
          scope="col"
          className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-20"
        >
          Example
        </th>
        <th scope="col" className="px-3 py-2 w-6" aria-label="Details" />
      </tr>
    </thead>
  );

  const [inventoryOpen, setInventoryOpen] = useState(false);
  const toggleInventory = useCallback(() => setInventoryOpen((v) => !v), []);
  const isOpen = controlledOpen !== undefined ? controlledOpen : inventoryOpen;
  const handleToggle = onControlledToggle ?? toggleInventory;

  const familyCount = DIAGRAM_CAPABILITIES.filter((c) => c.id !== "unknown").length;
  const gapCount = CAPABILITY_GAPS.length;

  return (
    <div
      className={
        embedded
          ? "flex flex-col"
          : "fixed inset-0 z-50 flex flex-col bg-background overflow-hidden"
      }
    >
      {embedded ? (
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between px-4 py-2.5 border-b border-border bg-card/80 hover:bg-muted/40 transition-colors select-none cursor-pointer shrink-0"
        >
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-3.5 h-3.5 text-muted-foreground"
            >
              <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
            </svg>
            <span className="text-xs font-medium text-foreground">Diagram Inventory</span>
            <span className="text-[10px] text-muted-foreground">
              {familyCount} Mermaid families · {gapCount} gaps tracked
            </span>
          </div>
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${isOpen ? "rotate-180" : ""}`}
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      ) : (
        <div className="border-b border-border bg-card/80 backdrop-blur px-4 md:px-6 py-2.5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-3.5 h-3.5 text-muted-foreground"
            >
              <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
            </svg>
            <span className="text-xs font-medium text-foreground">Diagram Inventory</span>
            <span className="text-[10px] text-muted-foreground">
              {familyCount} Mermaid families · {gapCount} gaps tracked
            </span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 rounded-md border border-border hover:bg-muted"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
              <span className="hidden sm:inline">Back to Builder</span>
            </button>
          )}
        </div>
      )}

      {(!embedded || isOpen) && (
        <>
          <div className="border-b border-border bg-card/30 px-4 md:px-6 py-1.5 flex items-center gap-0.5 shrink-0">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-all ${
                  filter === tab.id
                    ? "bg-primary/10 text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
            <div className="flex-1" />
            <input
              type="search"
              aria-label="Search diagram types"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search diagrams…"
              className="text-xs bg-background border border-border rounded-md px-2.5 py-1 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 w-36 sm:w-44"
            />
          </div>

          <div className={embedded ? "" : "flex-1 overflow-y-auto"}>
            {filteredCapabilities.length > 0 && (
              <div className="px-4 md:px-6 py-4">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Mermaid Families
                  </h3>
                  <span className="text-[10px] text-muted-foreground">
                    {filteredCapabilities.length} entries
                  </span>
                </div>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full text-left relative" aria-label="Mermaid families">
                    {tableHeader}
                    <tbody>
                      {filteredCapabilities.map((cap) => (
                        <CapabilityRow key={cap.id} cap={cap} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {filteredGaps.length > 0 && (
              <div className="px-4 md:px-6 py-4">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Capability Gaps
                  </h3>
                  <span className="text-[10px] text-muted-foreground">
                    {filteredGaps.length} entries
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-400/20">
                    Not built into Mermaid
                  </span>
                </div>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full text-left relative" aria-label="Capability gaps">
                    {tableHeader}
                    <tbody>
                      {filteredGaps.map((gap) => (
                        <GapRow key={gap.id} gap={gap} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {filteredCapabilities.length === 0 && filteredGaps.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-8 h-8 text-muted-foreground/30 mb-3"
                >
                  <path
                    fillRule="evenodd"
                    d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                    clipRule="evenodd"
                  />
                </svg>
                <p className="text-sm text-muted-foreground">No results for "{search}"</p>
                <button
                  onClick={() => setSearch("")}
                  className="mt-2 text-xs text-accent-foreground hover:underline"
                >
                  Clear search
                </button>
              </div>
            )}

            <div className="px-4 md:px-6 py-4 border-t border-border bg-muted/10">
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Stable
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 inline-block" /> Beta
                </div>
                <span className="text-muted-foreground/40">·</span>
                <span>
                  Support Status shows whether Mermaid natively supports this diagram type. Theme
                  Confidence shows how reliably Mermaid Theme Builder can control the visual output.
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground/50 mt-2">
                Mermaid Theme Builder does not implement unsupported formal notations (BPMN,
                ArchiMate, SysML). Gaps are tracked for honest reference only. Verified against
                Mermaid {MERMAID_VERSION_VERIFIED}.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
