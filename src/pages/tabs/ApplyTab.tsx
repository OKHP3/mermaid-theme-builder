import { useState, useCallback, useMemo, useEffect, useRef, type ReactNode } from "react";
import { useCodeEditorOverride } from "@/hooks/useCodeEditorOverride";
import { editedImageCode } from "@/lib/edited-image";
import type { Palette, ThemeColor } from "@/lib/palettes";
import { BRAND_PALETTES, UTILITY_PALETTES } from "@/lib/palettes";
import { PaletteSelectorBar } from "@/components/PaletteSelectorBar";
import { bpmnPluginNote, bpmnPluginWord } from "@/lib/bpmn-plugin";
import { detectDiagram, type DetectionResult } from "@/lib/detector";
import { getCapabilityById, type DiagramFamily } from "@/data/mermaid-capabilities";
import { splitDiagrams } from "@/lib/diagram-split";
import {
  generateThemedCode,
  CLASSDEF_CAPABLE_FAMILIES,
  resolveMermaidConfigTarget,
  type ExportOptions,
  type MermaidLook,
} from "@/lib/theme-engine";
import { generatePromptScaffoldWithFormat, type ScaffoldFormat } from "@/lib/prompt-scaffold";
import { writeToClipboard } from "@/lib/clipboard";
import { PromptScaffoldModal } from "@/components/PromptScaffoldModal";
import { isExtractedPaletteId } from "@/lib/extractor";
import { describeLongLine, findLongLine, getHost } from "@/data/renderer-parity";
import { getFamilySyntaxHint, isHintDismissed } from "@/lib/family-syntax-hints";
import { type TypographySettings } from "@/lib/typography";
import type { AppTab } from "@/App";
import type { MyThemeSlot } from "@/lib/my-theme-slots";
import type { GovernanceProfile } from "@/lib/governance-profile";
import { DiagramDetectHeader } from "./apply/DiagramDetectHeader";
import { PreflightPanel, buildPreflightReport } from "./apply/PreflightPanel";
import { DiagramPreviewPanel, type PreviewMode } from "./apply/DiagramPreviewPanel";
import { ExportToolbar } from "./apply/ExportToolbar";
import { ProcessMapHeader } from "./apply/ProcessMapHeader";
import { declaredCanvas } from "@/lib/legibility";
import { ColorEditorPanel } from "./apply/ColorEditorPanel";
import { DocumentThemes } from "./apply/DocumentThemes";

interface ApplyTabProps {
  completeTheme?: GovernanceProfile;
  selectedPalette: Palette;
  selectedPaletteId: string;
  onSelectPalette: (id: string) => void;
  customColors: Record<string, ThemeColor[]>;
  /** The colors that Reset goes back to. */
  baseColors?: ThemeColor[];
  onColorChange: (key: string, value: string) => void;
  onResetPalette: () => void;
  hasCustomizations: boolean;
  inputCode: string;
  onInputChange: (code: string) => void;
  includeMetaComments: boolean;
  includeBadge: boolean;
  customThemeName?: string;
  effectiveThemeName: string;
  onSwitchTab: (tab: AppTab) => void;
  onExtractTheme: (name?: string) => Palette | null;
  userPalettes: Palette[];
  onShowToast: (msg: ReactNode) => void;
  recentPaletteIds: string[];
  look: MermaidLook;
  onLookChange: (v: MermaidLook) => void;
  fontSize: string;
  onFontSizeChange: (v: string) => void;
  typography: TypographySettings;
  rendererTarget: string;
  /** What the reader entered, by host, for hosts whose version varies. */
  hostVersions?: Record<string, string>;
  onHostVersionChange?: (hostId: string, version: string) => void;
  onRendererTargetChange: (v: string) => void;
  onNavigateToRendererExport?: (rendererId: string) => void;
  outputFormat?: "init-directive" | "frontmatter";
  onOutputFormatChange?: (format: "init-directive" | "frontmatter") => void;
  outputFormatOverridden?: boolean;
  onResetOutputFormat?: () => void;
  strokeWidth?: number;
  lastExampleType: Record<string, "flowchart" | "sequence">;
  onRecordExampleType: (id: string, type: "flowchart" | "sequence") => void;
  previewMode: PreviewMode;
  onPreviewModeChange: (mode: PreviewMode) => void;
  hintResetToken: number;
  settingsResetToken?: number;
  onResetSyntaxHints: () => void;
  myThemeSlots?: MyThemeSlot[];
  activeMyThemeSlotId?: string | null;
  onSelectMyThemeSlot?: (id: string) => void;
  onAddMyThemeSlot?: () => void;
  onDeleteMyThemeSlot?: (id: string) => void;
  onExportMyThemeSlot?: (id: string) => void;
  onDuplicateMyThemeSlot?: (id: string) => string | null | void;
  onRenameMyThemeSlot?: (id: string, newName: string) => void;
  onMoveMyThemeSlotUp?: (id: string) => void;
  onMoveMyThemeSlotDown?: (id: string) => void;
  onShowProfileDetails?: (id: string) => void;
  onImportThemeFile?: (json: string) => void;
  onImportAsNewSlot?: (
    palette: import("@/lib/palettes").Palette,
    warnings: {
      invalidValues: Array<{ key: string; value: string }>;
      warnValues: Array<{ key: string; value: string }>;
    }
  ) => void;
  advancedMermaidConfig?: import("@/lib/theme-engine").AdvancedMermaidConfig;
}

export function ApplyTab({
  completeTheme,
  selectedPalette,
  selectedPaletteId,
  onSelectPalette,
  customColors,
  onColorChange,
  baseColors = [],
  onResetPalette,
  hasCustomizations,
  inputCode,
  onInputChange,
  includeMetaComments,
  includeBadge,
  customThemeName = "",
  effectiveThemeName,
  onSwitchTab,
  onExtractTheme: _onExtractTheme,
  userPalettes,
  onShowToast,
  recentPaletteIds: _recentPaletteIds,
  look,
  onLookChange,
  fontSize,
  onFontSizeChange: _onFontSizeChange,
  typography,
  rendererTarget,
  hostVersions = {},
  onHostVersionChange = () => {},
  onRendererTargetChange,
  onNavigateToRendererExport,
  outputFormat = "init-directive",
  onOutputFormatChange,
  outputFormatOverridden = false,
  onResetOutputFormat,
  strokeWidth,
  lastExampleType: _lastExampleType,
  onRecordExampleType: _onRecordExampleType,
  previewMode,
  onPreviewModeChange,
  hintResetToken,
  settingsResetToken = 0,
  onResetSyntaxHints,
  myThemeSlots = [],
  activeMyThemeSlotId = null,
  onSelectMyThemeSlot = () => {},
  onAddMyThemeSlot = () => {},
  onDeleteMyThemeSlot = () => {},
  onExportMyThemeSlot = () => {},
  onDuplicateMyThemeSlot,
  onRenameMyThemeSlot,
  onMoveMyThemeSlotUp,
  onMoveMyThemeSlotDown,
  onShowProfileDetails,
  onImportAsNewSlot,
  onImportThemeFile,
  advancedMermaidConfig = {},
}: ApplyTabProps) {
  const [showColorEditor, setShowColorEditor] = useState(false);
  const [showDocument, setShowDocument] = useState(false);
  const [advisoryDismissed, setAdvisoryDismissed] = useState(false);
  const [familyHintDismissed, setFamilyHintDismissed] = useState(false);
  const [showScaffoldModal, setShowScaffoldModal] = useState(false);
  const [textareaExpanded, setTextareaExpanded] = useState(false);
  const sourceInputRef = useRef<HTMLTextAreaElement>(null);
  const [activeDiagramIdx, setActiveDiagramIdx] = useState(0);
  const [familyOverride, setFamilyOverride] = useState<DiagramFamily | null>(null);
  const [workspaceFocus, setWorkspaceFocus] = useState<"theme" | "preview" | "code">("preview");
  const guidanceRef = useRef<HTMLDivElement>(null);

  const hostVersion = hostVersions[rendererTarget] ?? "";
  const rendererProfile = useMemo(
    () => getHost({ rendererTarget, hostVersion }),
    [rendererTarget, hostVersion]
  );
  const rendererLookWarning = useMemo((): string | null => {
    if (!rendererProfile) return null;
    const support =
      rendererProfile.looksSupported[look as keyof typeof rendererProfile.looksSupported];
    if (support === "none") {
      const label = look === "neo" ? "Neo" : look === "handDrawn" ? "Hand Drawn" : "Classic";
      return `${rendererProfile.shortName} does not support ${label} look`;
    }
    if (support === "partial") {
      const label = look === "neo" ? "Neo" : look === "handDrawn" ? "Hand Drawn" : "Classic";
      return `${rendererProfile.shortName} has partial ${label} look support — validate before publishing`;
    }
    return null;
  }, [rendererProfile, look]);

  const diagrams = useMemo(() => splitDiagrams(inputCode), [inputCode]);
  const isMultiDiagram = diagrams.length > 1;

  // Inline reset: calling setState during render causes React to discard this
  // render and immediately re-render with the corrected index — no async effect
  // cycle, no intermediate frame where a stale selector label is visible.
  if (activeDiagramIdx > 0 && activeDiagramIdx >= diagrams.length) {
    setActiveDiagramIdx(0);
  }

  const safeDiagramIdx = Math.min(activeDiagramIdx, diagrams.length - 1);
  const activeDiagramCode = diagrams[safeDiagramIdx]?.content ?? inputCode;

  const detection = useMemo((): DetectionResult => {
    const found = detectDiagram(activeDiagramCode);
    const word = bpmnPluginWord(activeDiagramCode);
    if (!word) return found;
    // The detector reads every line, so a step named like a family can hide the plugin's word.
    // When it finds no family, its first warning asks for a valid diagram, and this is one.
    const others = found.family === "unknown" ? found.warnings.slice(1) : found.warnings;
    return {
      family: "unknown",
      label: "Unknown",
      capability: null,
      warnings: [bpmnPluginNote(word), ...others],
    };
  }, [activeDiagramCode]);

  // Effective detection — applies the user's manual family override on top of
  // auto-detection. Warnings/hasThemeInit always come from real detection (they
  // describe the input code itself, not the family selection). The override
  // swaps family/label/capability so downstream export options, capability
  // notes, and the chip all reflect the user's choice.
  const effectiveDetection = useMemo<DetectionResult>(() => {
    if (!familyOverride) return detection;
    const cap = getCapabilityById(familyOverride);
    return {
      ...detection,
      family: familyOverride,
      label: cap?.displayName ?? familyOverride,
      capability: cap ?? null,
    };
  }, [detection, familyOverride]);

  // Reset the advisory banner when the renderer target changes OR when the
  // detected diagram family changes — the new family may surface new advisories
  // that the user hasn't seen yet.
  useEffect(() => {
    setAdvisoryDismissed(false);
  }, [rendererTarget, effectiveDetection.family]);

  // Track whether the current family's syntax hint is dismissed so we can
  // offer a "Show tip" restore affordance. Re-evaluates when the family
  // changes or when the user resets dismissals (hintResetToken increment).
  useEffect(() => {
    const hint = getFamilySyntaxHint(effectiveDetection.family);
    if (!hint) {
      setFamilyHintDismissed(true);
      return;
    }
    setFamilyHintDismissed(isHintDismissed(effectiveDetection.family));
  }, [effectiveDetection.family, hintResetToken]);

  const exportAdvisories = useMemo((): string[] => {
    if (!inputCode.trim() || !rendererTarget) return [];
    const r = getHost({ rendererTarget });
    if (!r) return [];

    const advisories: string[] = [];
    const hasCustomFont = selectedPalette.colors.some(
      (c) => c.key === "fontFamily" && c.value && c.value.trim() !== ""
    );
    const classDefActive = CLASSDEF_CAPABLE_FAMILIES.includes(effectiveDetection.family);

    if (r.initDirectiveSupport !== "full") {
      advisories.push(
        `%%{init}%% directive has partial support on ${r.shortName} — some theme colors may differ`
      );
    }
    if (r.themeVariableSupport !== "full") {
      advisories.push(`${r.shortName} may apply only part of a theme, so check the colors there`);
    }
    if (classDefActive && r.classDefSupport !== "full") {
      advisories.push(
        `classDef node styles may render differently on ${r.shortName} — validate before publishing`
      );
    }
    if (hasCustomFont && r.customFontSupport === "none") {
      advisories.push(
        `Custom fontFamily is blocked on ${r.shortName} — system font fallback will apply`
      );
    }

    return advisories;
  }, [inputCode, selectedPalette, effectiveDetection.family, rendererTarget]);

  const isExtracted = isExtractedPaletteId(selectedPaletteId);

  const allPalettes = useMemo(
    () => [...BRAND_PALETTES, ...UTILITY_PALETTES, ...userPalettes],
    [userPalettes]
  );

  const exportOptions = useMemo(
    (): ExportOptions => ({
      palette: selectedPalette,
      diagramFamily: effectiveDetection.family,
      includeMetaComments,
      includeBadge,
      customThemeName:
        customThemeName.trim() || effectiveThemeName !== selectedPalette.name
          ? effectiveThemeName
          : undefined,
      look,
      fontSize: fontSize || undefined,
      typography,
      rendererTarget,
      hostVersion,
      outputFormat,
      strokeWidth,
      advancedMermaidConfig:
        Object.keys(advancedMermaidConfig).length > 0 ? advancedMermaidConfig : undefined,
    }),
    [
      selectedPalette,
      effectiveDetection.family,
      includeMetaComments,
      includeBadge,
      customThemeName,
      effectiveThemeName,
      look,
      fontSize,
      typography,
      rendererTarget,
      hostVersion,
      outputFormat,
      strokeWidth,
      advancedMermaidConfig,
    ]
  );

  // The export, the same export as this app can draw it, and an image on the theme's background.
  const [exportCode, previewCode, themedImageCode] = useMemo(() => {
    const themed = (changes: Partial<ExportOptions>) =>
      activeDiagramCode.trim()
        ? generateThemedCode(activeDiagramCode, { ...exportOptions, ...changes })
        : "";
    return [
      themed({}),
      themed({ forPreview: true, includeBadge: false }),
      themed({ configTarget: "mermaid-13", includeBadge: false }),
    ];
  }, [activeDiagramCode, exportOptions]);

  const { codeEditorOverride, setCodeEditorOverride, effectiveExportCode } = useCodeEditorOverride(
    exportCode,
    safeDiagramIdx
  );
  const imageCode = useMemo(
    () =>
      codeEditorOverride === null
        ? themedImageCode
        : editedImageCode(codeEditorOverride, exportCode, exportOptions),
    [codeEditorOverride, themedImageCode, exportCode, exportOptions]
  );

  const warnings = useMemo(() => {
    const w: string[] = [];
    // Input-level warnings from the detector (unknown family, existing init,
    // non-printable chars, long labels, and diagram breaker checks).
    w.push(...detection.warnings);
    const cap = effectiveDetection.capability;
    if (effectiveDetection.family !== "unknown" && cap?.warning) w.push(cap.warning);
    if (familyOverride && detection.family !== "unknown" && detection.family !== familyOverride) {
      w.push(
        `Manual family override active — auto-detect saw "${detection.label}", you selected "${effectiveDetection.label}". Clear the override from the family chip to restore auto-detect.`
      );
    }
    return w;
  }, [effectiveDetection, detection, familyOverride]);

  // Everything takes the theme unless the note says otherwise.
  const showCapabilityNote =
    effectiveDetection.capability !== null &&
    (effectiveDetection.capability.themeConfidence !== "high" ||
      effectiveDetection.capability.stability === "beta");

  const promptIsThemeOnly =
    effectiveDetection.family !== "unknown" &&
    !CLASSDEF_CAPABLE_FAMILIES.includes(effectiveDetection.family);

  const handleScaffoldCopy = useCallback(
    async (format: ScaffoldFormat) => {
      const text = generatePromptScaffoldWithFormat(selectedPalette, exportOptions, format);
      return writeToClipboard(text);
    },
    [selectedPalette, exportOptions]
  );

  const handleScaffoldPreview = useCallback(
    (format: ScaffoldFormat) =>
      generatePromptScaffoldWithFormat(selectedPalette, exportOptions, format),
    [selectedPalette, exportOptions]
  );

  const compatibilityReport = buildPreflightReport({
    family: effectiveDetection.family,
    capability: effectiveDetection.capability,
    rendererProfile,
    look,
    selectedPalette,
    outputFormat,
    exportCode: effectiveExportCode,
  });
  const longLine = findLongLine(rendererProfile, effectiveExportCode);
  const codeProblem = rendererProfile && longLine && describeLongLine(rendererProfile, longLine);
  const needsReview =
    warnings.length > 0 ||
    exportAdvisories.length > 0 ||
    !!rendererLookWarning ||
    compatibilityReport.hasIssues;
  const guidanceTitle = !inputCode.trim()
    ? "Add a diagram to preview"
    : needsReview
      ? "Review compatibility guidance"
      : "External renderer not validated";

  const showSourceLine = (line: number) => {
    setWorkspaceFocus("code");
    requestAnimationFrame(() => {
      const input = sourceInputRef.current;
      if (!input) return;
      const diagramStart = Math.max(0, input.value.indexOf(activeDiagramCode));
      const lines = activeDiagramCode.split("\n");
      const start = diagramStart + lines.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
      input.focus();
      input.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    });
  };

  const reviewGuidance = () => {
    setWorkspaceFocus("code");
    setAdvisoryDismissed(false);
    requestAnimationFrame(() => guidanceRef.current?.focus());
  };

  return (
    <div className="theme-workbench" data-workspace-focus={workspaceFocus}>
      {showDocument && (
        <DocumentThemes
          input={inputCode}
          options={exportOptions}
          hostVersions={hostVersions}
          onHostVersionChange={onHostVersionChange}
          onClose={() => setShowDocument(false)}
        />
      )}
      <header className="workspace-header">
        <div className="workspace-identity">
          <span className="workspace-eyebrow">Use your theme</span>
          <h2>{effectiveThemeName || selectedPalette.name}</h2>
          <p>One visual style. Every diagram you bring.</p>
        </div>
        <div className="workspace-actions">
          <button
            type="button"
            className="workspace-button"
            onClick={() => {
              setWorkspaceFocus("code");
              requestAnimationFrame(() => {
                sourceInputRef.current?.focus();
                sourceInputRef.current?.select();
              });
              onShowToast(
                "Paste your next diagram. Your theme stays selected; existing code is kept until you replace it."
              );
            }}
          >
            Paste next diagram
          </button>
          <button
            type="button"
            className="workspace-button"
            aria-haspopup="dialog"
            onClick={() => setShowDocument(true)}
          >
            Theme a document
          </button>
          <button type="button" className="workspace-button" onClick={() => onSwitchTab("compose")}>
            Edit theme
          </button>
          <button
            type="button"
            className="workspace-button workspace-button-primary"
            disabled={!inputCode.trim()}
            onClick={async () => {
              const copied = await writeToClipboard(effectiveExportCode);
              if (!copied) {
                onShowToast("Copy failed. Use Download to save the styled code.");
                return;
              }
              onShowToast(codeProblem ? `Copied, but ${codeProblem}` : "Styled code copied.");
            }}
          >
            Copy code
          </button>
        </div>
      </header>
      <div className="workspace-focus" role="group" aria-label="Workspace focus">
        {(["theme", "preview", "code"] as const).map((view) => (
          <button
            key={view}
            type="button"
            aria-pressed={workspaceFocus === view}
            aria-label={
              view === "theme"
                ? "Choose theme"
                : view === "preview"
                  ? "Show diagram preview"
                  : "Edit diagram code"
            }
            onClick={() => setWorkspaceFocus(view)}
          >
            {view === "theme" ? "Theme" : view === "preview" ? "Preview" : "Code"}
          </button>
        ))}
      </div>
      <div className="workspace-library">
        <PaletteSelectorBar
          allPalettes={allPalettes}
          selectedPaletteId={selectedPaletteId}
          customColors={customColors}
          onSelectPalette={onSelectPalette}
          tileIdPrefix="apply-palette-tile"
          myThemeSlots={myThemeSlots}
          activeMyThemeSlotId={activeMyThemeSlotId}
          onSelectMyThemeSlot={onSelectMyThemeSlot}
          onAddMyThemeSlot={onAddMyThemeSlot}
          onDeleteMyThemeSlot={onDeleteMyThemeSlot}
          onExportMyThemeSlot={onExportMyThemeSlot}
          onDuplicateMyThemeSlot={onDuplicateMyThemeSlot}
          onRenameMyThemeSlot={onRenameMyThemeSlot}
          onMoveMyThemeSlotUp={onMoveMyThemeSlotUp}
          onMoveMyThemeSlotDown={onMoveMyThemeSlotDown}
          onImportAsNewSlot={onImportAsNewSlot}
          onImportThemeFile={onImportThemeFile}
          onShowToast={onShowToast}
          onShowProfileDetails={onShowProfileDetails}
        />
      </div>
      <div className="theme-workbench-content">
        <aside className="workspace-source" aria-label="Diagram source and compatibility">
          <div className="theme-workbench-code-row">
            <div className="theme-workbench-code-heading">
              <label htmlFor="apply-diagram-source">Diagram code</label>
              <button
                type="button"
                onClick={() => setTextareaExpanded((v) => !v)}
                className="workspace-text-button"
                aria-label={textareaExpanded ? "Collapse code editor" : "Expand code editor"}
                aria-expanded={textareaExpanded}
              >
                {textareaExpanded ? "Collapse" : "Expand"}
              </button>
            </div>
            {isExtracted && /^\s*classDef\s+/m.test(inputCode) && (
              <p className="workspace-note">
                Extracted classDef overrides remain in your source. Edit them here or extract again.
              </p>
            )}
            <textarea
              ref={sourceInputRef}
              id="apply-diagram-source"
              value={inputCode}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Paste your Mermaid diagram here..."
              aria-label="Mermaid diagram code input"
              className={`forge-code-panel theme-workbench-textarea w-full p-3 text-sm font-mono resize-y ${textareaExpanded ? "min-h-[60vh]" : "min-h-[160px]"}`}
              spellCheck={false}
            />
          </div>
          <div ref={guidanceRef} tabIndex={-1} className="workspace-guidance">
            <h3 className="workspace-section-title">Destination & guidance</h3>
            <DiagramDetectHeader
              detection={detection}
              effectiveDetection={effectiveDetection}
              familyOverride={familyOverride}
              onFamilyOverrideChange={setFamilyOverride}
              look={look}
              onLookChange={onLookChange}
              rendererTarget={rendererTarget}
              onRendererTargetChange={onRendererTargetChange}
              hostVersion={hostVersion}
              onHostVersionChange={onHostVersionChange}
              onNavigateToRendererExport={onNavigateToRendererExport}
              rendererProfile={rendererProfile}
              rendererLookWarning={rendererLookWarning}
              showSyntaxTipButton={
                familyHintDismissed && !!getFamilySyntaxHint(effectiveDetection.family)
              }
              onResetSyntaxHints={onResetSyntaxHints}
            />
            <ProcessMapHeader
              code={activeDiagramCode}
              options={exportOptions}
              onShowToast={onShowToast}
            />
            <PreflightPanel
              inputWarnings={warnings}
              exportAdvisories={exportAdvisories}
              advisoryDismissed={advisoryDismissed}
              onDismissAdvisory={() => setAdvisoryDismissed(true)}
              capability={effectiveDetection.capability}
              family={effectiveDetection.family}
              hintResetToken={hintResetToken}
              onFamilyHintDismiss={() => setFamilyHintDismissed(true)}
              rendererProfile={rendererProfile}
              exportCode={effectiveExportCode}
              rendererLookWarning={rendererLookWarning}
              look={look}
              selectedPalette={selectedPalette}
              outputFormat={outputFormat}
              onOutputFormatChange={onOutputFormatChange}
              inputCode={inputCode}
              onEditTheme={() => onSwitchTab("compose")}
            />
            <p className="workspace-note">
              Preview uses Mermaid locally. Check the exported result in your destination before
              publishing.
            </p>
          </div>
        </aside>
        <section className="theme-workbench-canvas" aria-label="Diagram preview">
          <div className="workspace-preview-caption">
            <span className="workspace-eyebrow">Preview</span>
            <span>
              {effectiveDetection.label} / {rendererProfile?.shortName || "Generic destination"}
            </span>
          </div>
          <div className="theme-workbench-preview">
            <DiagramPreviewPanel
              previewMode={previewMode}
              onPreviewModeChange={onPreviewModeChange}
              codeEditorOverride={codeEditorOverride}
              onCodeEditorOverrideChange={setCodeEditorOverride}
              effectiveExportCode={effectiveExportCode}
              activeDiagramCode={activeDiagramCode}
              themedCode={previewCode}
              typography={typography}
              target={resolveMermaidConfigTarget(exportOptions)}
              background={declaredCanvas(selectedPalette.colors)}
              onShowLine={showSourceLine}
              isMultiDiagram={isMultiDiagram}
              diagrams={diagrams}
              safeDiagramIdx={safeDiagramIdx}
              onActiveDiagramIdxChange={setActiveDiagramIdx}
            />
          </div>
        </section>
      </div>
      <div className="workspace-status">
        <span>
          <strong>{guidanceTitle}</strong>
          {inputCode.trim() && <small>Local preview is not external validation.</small>}
        </span>
        <button type="button" className="workspace-text-button" onClick={reviewGuidance}>
          Review guidance
        </button>
      </div>
      <div className="theme-workbench-export">
        <ExportToolbar
          completeTheme={completeTheme}
          warnings={warnings}
          showCapabilityNote={!!showCapabilityNote}
          capability={effectiveDetection.capability}
          hasCustomizations={hasCustomizations}
          onOpenColorEditor={() => setShowColorEditor(true)}
          inputCode={inputCode}
          effectiveExportCode={effectiveExportCode}
          selectedPalette={selectedPalette}
          exportOptions={exportOptions}
          effectiveThemeName={effectiveThemeName}
          imageCode={imageCode}
          diagramSource={activeDiagramCode}
          typography={typography}
          allPalettes={allPalettes}
          codeProblem={codeProblem}
          rendererProfile={rendererProfile}
          promptIsThemeOnly={promptIsThemeOnly}
          onShowScaffoldModal={() => setShowScaffoldModal(true)}
          onShowToast={onShowToast}
          outputFormat={outputFormat}
          onOutputFormatChange={onOutputFormatChange}
          outputFormatOverridden={outputFormatOverridden}
          onResetOutputFormat={onResetOutputFormat}
          resetToken={settingsResetToken}
        />
      </div>

      {showColorEditor && (
        <ColorEditorPanel
          selectedPalette={selectedPalette}
          baseColors={baseColors}
          hasCustomizations={hasCustomizations}
          onColorChange={onColorChange}
          onResetPalette={onResetPalette}
          family={effectiveDetection.family}
          onClose={() => setShowColorEditor(false)}
          onSwitchToCompose={() => {
            setShowColorEditor(false);
            onSwitchTab("compose");
          }}
        />
      )}

      <PromptScaffoldModal
        open={showScaffoldModal}
        onClose={() => setShowScaffoldModal(false)}
        onCopy={handleScaffoldCopy}
        generatePreview={handleScaffoldPreview}
        rendererTarget={rendererTarget}
        hostVersion={hostVersion}
        onRendererTargetChange={onRendererTargetChange}
      />
    </div>
  );
}
