import { useState } from "react";
import { HostVersionField } from "@/components/HostVersionField";
import { useMenuKeyboard } from "@/hooks/useMenuKeyboard";
import { DIAGRAM_CAPABILITIES, type DiagramFamily } from "@/data/mermaid-capabilities";
import { RENDERER_PROFILES, type RendererProfile } from "@/data/renderer-parity";
import type { DetectionResult } from "@/lib/detector";
import { resolveMermaidConfigTarget, type MermaidLook } from "@/lib/theme-engine";

interface DiagramDetectHeaderProps {
  detection: DetectionResult;
  effectiveDetection: DetectionResult;
  familyOverride: DiagramFamily | null;
  onFamilyOverrideChange: (family: DiagramFamily | null) => void;
  look: MermaidLook;
  onLookChange: (v: MermaidLook) => void;
  rendererTarget: string;
  onRendererTargetChange: (v: string) => void;
  hostVersion: string;
  onHostVersionChange: (hostId: string, version: string) => void;
  onNavigateToRendererExport?: (rendererId: string) => void;
  rendererProfile: RendererProfile | undefined;
  rendererLookWarning: string | null;
  showSyntaxTipButton?: boolean;
  onResetSyntaxHints?: () => void;
}

/** Size in pixels. The position needs it before the menu is drawn. */
const FAMILY_MENU = { width: 220, height: 320 };

export function DiagramDetectHeader({
  detection,
  effectiveDetection,
  familyOverride,
  onFamilyOverrideChange,
  look,
  onLookChange,
  rendererTarget,
  onRendererTargetChange,
  hostVersion,
  onHostVersionChange,
  onNavigateToRendererExport,
  rendererProfile,
  rendererLookWarning,
  showSyntaxTipButton = false,
  onResetSyntaxHints,
}: DiagramDetectHeaderProps) {
  // Mermaid 13 takes Neo from another setting than older versions do.
  const lookNote = {
    classic: "",
    neo:
      resolveMermaidConfigTarget({ rendererTarget, hostVersion }) === "mermaid-13"
        ? "Shows in Mermaid 13."
        : "Shows in Mermaid 11.14 to 12. For 13, choose Mermaid Live.",
    handDrawn: "Shows from Mermaid 11. Version 13 needs its hand-drawn plugin.",
  }[look];
  const [showFamilyMenu, setShowFamilyMenu] = useState(false);
  const [familyMenuPos, setFamilyMenuPos] = useState({ top: 0, left: 0 });
  const familyMenu = useMenuKeyboard(showFamilyMenu, setShowFamilyMenu);

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b border-border bg-card/20 px-3 pb-3 print-hide">
      {/* Chart Type */}
      <div className="contents">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
          Type
        </span>
        <div className="relative">
          <button
            ref={familyMenu.triggerRef}
            type="button"
            onClick={() => {
              const rect = familyMenu.triggerRef.current?.getBoundingClientRect();
              if (rect) {
                // Stay on screen when the button sits low or far to the right.
                const lowest = window.innerHeight - FAMILY_MENU.height - 8;
                const rightmost = window.innerWidth - FAMILY_MENU.width - 8;
                setFamilyMenuPos({
                  top: Math.max(8, Math.min(rect.bottom + 4, lowest)),
                  left: Math.max(8, Math.min(rect.left, rightmost)),
                });
              }
              setShowFamilyMenu((v) => !v);
            }}
            onKeyDown={familyMenu.onTriggerKeyDown}
            aria-haspopup="menu"
            aria-expanded={showFamilyMenu}
            title={
              familyOverride
                ? `Family override: ${effectiveDetection.label} (auto-detected: ${detection.label}). Click to change or clear.`
                : detection.family === "unknown"
                  ? "Diagram family not auto-detected — click to set manually."
                  : `Auto-detected family: ${detection.label}. Click to override.`
            }
            className={`min-h-6 max-w-full px-2 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1 transition-colors ${
              familyOverride
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 hover:bg-amber-500/25"
                : effectiveDetection.family === "unknown"
                  ? "bg-muted text-muted-foreground border border-border hover:bg-muted/70"
                  : "bg-primary/10 text-accent-foreground hover:bg-primary/20"
            }`}
          >
            <span>
              {effectiveDetection.family === "unknown" ? "Set family…" : effectiveDetection.label}
            </span>
            {familyOverride && <span className="text-[9px] opacity-70">override</span>}
            <svg
              viewBox="0 0 12 12"
              className="w-2.5 h-2.5 opacity-60"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M3 4.5l3 3 3-3z" />
            </svg>
          </button>
          {showFamilyMenu && (
            <>
              <div className="fixed inset-0 z-30" onClick={familyMenu.close} aria-hidden="true" />
              <div
                ref={familyMenu.menuRef}
                onKeyDown={familyMenu.onMenuKeyDown}
                style={{
                  ...familyMenuPos,
                  width: FAMILY_MENU.width,
                  maxHeight: `min(${FAMILY_MENU.height}px, calc(100dvh - 16px))`,
                }}
                className="fixed z-40 overflow-auto rounded-md border border-border bg-popover shadow-lg py-1"
                role="menu"
                aria-label="Override diagram family"
              >
                <button
                  type="button"
                  role="menuitemradio"
                  tabIndex={-1}
                  aria-checked={!familyOverride}
                  onClick={() => {
                    onFamilyOverrideChange(null);
                    familyMenu.close();
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors flex items-center justify-between gap-2 ${
                    !familyOverride ? "font-medium text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <span>Auto-detect</span>
                  <span className="text-[10px] opacity-60">
                    {detection.family === "unknown" ? "unknown" : detection.label}
                  </span>
                </button>
                <div className="border-t border-border my-1" aria-hidden="true" />
                {DIAGRAM_CAPABILITIES.map((cap) => {
                  const active = familyOverride === cap.id;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      role="menuitemradio"
                      tabIndex={-1}
                      aria-checked={active}
                      onClick={() => {
                        onFamilyOverrideChange(cap.id);
                        familyMenu.close();
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors ${
                        active ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground"
                      }`}
                    >
                      {cap.displayName}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Target */}
      <div className="contents">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
          Target
        </span>
        <select
          value={rendererTarget}
          onChange={(e) => onRendererTargetChange(e.target.value)}
          className="min-w-0 min-h-7 w-full text-xs bg-background border border-border rounded-md px-1.5 py-0.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 cursor-pointer"
          aria-label="Select target renderer"
        >
          <option value="">Generic (most compatible)</option>
          {RENDERER_PROFILES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.displayName}
            </option>
          ))}
        </select>
        {(rendererProfile || rendererLookWarning) && (
          <div className="col-start-2 flex flex-wrap items-center gap-1.5">
            {rendererLookWarning ? (
              <span className="flex text-xs text-amber-700 dark:text-amber-400 items-center gap-1">
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3 shrink-0">
                  <path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM0 8a8 8 0 1116 0A8 8 0 010 8zm8-3a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 018 5zm0 8.25a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
                {rendererLookWarning}
              </span>
            ) : (
              rendererProfile && (
                <span className="text-xs text-muted-foreground">
                  {rendererProfile.mermaidVersionApprox}
                </span>
              )
            )}
            {rendererProfile && onNavigateToRendererExport && (
              <button
                type="button"
                onClick={() => onNavigateToRendererExport(rendererProfile.id)}
                aria-label={`Open ${rendererProfile.shortName} export card in Reference`}
                title={`Open Reference > Use in… for ${rendererProfile.displayName}`}
                className="min-h-6 inline-flex items-center gap-1 rounded border border-primary/25 bg-primary/5 px-1.5 py-0.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-primary/15"
              >
                <span aria-hidden="true">→</span>
                Use in…
              </button>
            )}
            {rendererProfile?.versionVaries && (
              <HostVersionField
                profile={rendererProfile}
                value={hostVersion}
                onChange={(version) => onHostVersionChange(rendererProfile.id, version)}
              />
            )}
          </div>
        )}
      </div>

      {/* Look */}
      <div className="contents">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
          Look
        </span>
        <div className="flex flex-wrap gap-1">
          {(
            [
              { value: "classic" as MermaidLook, label: "Classic" },
              { value: "neo" as MermaidLook, label: "Neo" },
              { value: "handDrawn" as MermaidLook, label: "Hand Drawn" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onLookChange(opt.value)}
              aria-pressed={look === opt.value}
              className={`text-xs min-h-6 px-2 py-0.5 rounded-full border font-medium transition-all ${
                look === opt.value
                  ? "border-primary/50 bg-primary/10 text-accent-foreground"
                  : "border-border bg-background hover:border-primary/40 hover:bg-muted text-muted-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {lookNote && <span className="col-start-2 text-xs text-muted-foreground">{lookNote}</span>}
      </div>

      {showSyntaxTipButton && onResetSyntaxHints && (
        <button
          type="button"
          onClick={onResetSyntaxHints}
          className="col-span-2 min-h-6 text-xs text-muted-foreground hover:text-sky-700 dark:hover:text-sky-400 transition-colors inline-flex items-center gap-1"
          aria-label="Show syntax tip for this diagram type"
        >
          <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3" aria-hidden="true">
            <path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM0 8a8 8 0 1116 0A8 8 0 010 8zm6.5-1.5A.75.75 0 017.25 6h1a.75.75 0 01.75.75v3.75h.25a.75.75 0 010 1.5h-2a.75.75 0 010-1.5h.25V7.5h-.25a.75.75 0 01-.75-.75zM8 4a1 1 0 110 2 1 1 0 010-2z" />
          </svg>
          Show syntax tip
        </button>
      )}
    </div>
  );
}
