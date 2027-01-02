import { describeLongLine, findLongLine, getRendererById } from "@/data/renderer-parity";
import { useState, useCallback, useMemo, useRef, useEffect, type ReactNode } from "react";
import type { Palette, ThemeColor } from "@/lib/palettes";
import { BRAND_PALETTES, UTILITY_PALETTES, paletteColor } from "@/lib/palettes";
import { PaletteSelectorBar } from "@/components/PaletteSelectorBar";
import {
  generateThemedCode,
  generateMarkdownExport,
  resolveMermaidConfigTarget,
  type ExportOptions,
  type MermaidLook,
} from "@/lib/theme-engine";
import { generatePromptScaffoldWithFormat, type ScaffoldFormat } from "@/lib/prompt-scaffold";
import { MermaidPreview } from "@/components/MermaidPreview";
import { declaredCanvas } from "@/lib/legibility";
import { ContrastGridPanel, countDeclaredIssues } from "@/components/ContrastGridPanel";
import { PageThemePanel } from "@/components/PageThemePanel";
import { ThemeSheet } from "@/components/ThemeSheet";
import { ColorSwatch } from "@/components/ColorSwatch";
import { unusedNote } from "@/lib/color-coverage";
import { PromptScaffoldModal } from "@/components/PromptScaffoldModal";
import { GENERIC_EXAMPLE } from "@/data/examples";
import { EXAMPLE_CATALOG, EXAMPLE_GROUPS } from "@/data/example-library";
import { detectDiagram } from "@/lib/detector";
import { scanMarkdownDiagrams } from "@/lib/markdown-diagrams";
import { ExtractTab } from "@/pages/tabs/ExtractTab";
import type { AppTab } from "@/App";
import {
  paletteToPortableJson,
  palettesToBundleJson,
  parsePortablePalette,
  parsePaletteBundle,
  downloadTextFile,
  makeFilename,
} from "@/lib/exporters";
import {
  parseGovernanceProfile,
  GOVERNANCE_PROFILE_TYPE,
  profileToPortableJson,
  type GovernanceProfile,
} from "@/lib/governance-profile";
import { buildProfileShareUrl } from "@/lib/profile-share";
import { encodeShareableTheme, paletteToShareablePayload } from "@/lib/persistence";
import { formatImportError } from "@/lib/importErrorFormat";
import {
  type TypographySettings,
  type TypographyTierKey,
  TIER_ORDER,
  TIER_META,
  DEFAULT_TYPOGRAPHY,
  enforceHierarchy,
  isDefaultTypography,
  hasFontFamilyInjectionChars,
  sanitizeFontFamily,
} from "@/lib/typography";
import { loadWebFont } from "@/lib/web-fonts";
import type { MyThemeSlot } from "@/lib/my-theme-slots";
import { writeToClipboard } from "@/lib/clipboard";

const FONT_FAMILY_OPTIONS = [
  { label: "DM Sans (default)", value: "DM Sans, system-ui, sans-serif" },
  { label: "Alfa Slab One (display)", value: "Alfa Slab One, Georgia, serif" },
  { label: "JetBrains Mono (code)", value: "JetBrains Mono, Courier New, monospace" },
  { label: "Inter", value: "Inter, system-ui, sans-serif" },
  { label: "Georgia", value: "Georgia, Cambria, serif" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Trebuchet MS", value: "Trebuchet MS, Calibri, sans-serif" },
  { label: "Calibri", value: "Calibri, sans-serif" },
  { label: "Courier New", value: "Courier New, monospace" },
  { label: "system-ui", value: "system-ui, -apple-system, sans-serif" },
];

function FontFamilySelect({
  value,
  onChange,
  tierLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  /** Human-readable tier name used to build per-tier aria-labels (e.g. "Node Label"). */
  tierLabel?: string;
}) {
  const isPreset = FONT_FAMILY_OPTIONS.some((o) => o.value === value);
  const selectValue = isPreset ? value : "__custom__";
  const presetLabel = tierLabel ? `${tierLabel} font family preset` : "Font family preset";
  const customLabel = tierLabel ? `${tierLabel} font family override` : "Custom font family value";

  // Restored typography settings should load their selected font just as a
  // newly chosen preset does, without requesting unused fonts on page load.
  useEffect(() => {
    void loadWebFont(value);
  }, [value]);

  return (
    <div className="space-y-1">
      <select
        value={selectValue}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "__custom__") return; // keep current custom value
          void loadWebFont(v);
          onChange(v);
        }}
        className="w-full text-xs bg-background border border-border rounded-md px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
        aria-label={presetLabel}
      >
        {FONT_FAMILY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        <option value="__custom__">Custom…</option>
      </select>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="(inherit palette font)"
        className="w-full text-[10px] font-mono bg-background border border-border/60 rounded px-1.5 py-0.5 text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
        aria-label={customLabel}
      />
    </div>
  );
}

interface ComposeTabProps {
  workingSource?: string;
  onStartFresh?: () => void;
  selectedPalette: Palette;
  selectedPaletteId: string;
  onSelectPalette: (id: string) => void;
  customColors: Record<string, ThemeColor[]>;
  /** The colors that Reset goes back to. */
  baseColors?: ThemeColor[];
  onColorChange: (key: string, value: string) => void;
  onResetPalette: () => void;
  hasCustomizations: boolean;
  includeMetaComments: boolean;
  onIncludeMetaCommentsChange: (v: boolean) => void;
  includeBadge: boolean;
  onIncludeBadgeChange: (v: boolean) => void;
  customThemeName: string;
  onCustomThemeNameChange: (v: string) => void;
  effectiveThemeName: string;
  userPalettes: Palette[];
  onSavePalette: (name: string) => void | Promise<boolean>;
  completeTheme?: GovernanceProfile;
  onExportLibrary?: () => void;
  savedThemeCount?: number;
  onImportPalette: (palette: Palette, options?: { suppressToast?: boolean }) => void;
  onDeleteUserPalette: (id: string) => void;
  onShowToast: (msg: ReactNode) => void;
  look: MermaidLook;
  onLookChange: (v: MermaidLook) => void;
  fontSize: string;
  onFontSizeChange: (v: string) => void;
  typography: TypographySettings;
  onTypographyChange: (t: TypographySettings) => void;
  rendererTarget: string;
  hostVersion?: string;
  onRendererTargetChange: (v: string) => void;
  strokeWidth?: number;
  onStrokeWidthChange?: (v: number | undefined) => void;
  onUseExtractedTheme: (palette: Palette, codeWithClassDefs?: string) => void;
  onSwitchTab: (tab: AppTab) => void;
  onNavigateToParityMatrix: () => void;
  importDiagnostics: {
    missingKeys: string[];
    unknownKeys: string[];
    invalidValues: Array<{ key: string; value: string }>;
    warnValues: Array<{ key: string; value: string }>;
  } | null;
  onImportDiagnosticsChange: (
    d: {
      missingKeys: string[];
      unknownKeys: string[];
      invalidValues: Array<{ key: string; value: string }>;
      warnValues: Array<{ key: string; value: string }>;
    } | null
  ) => void;
  myThemeSlots?: MyThemeSlot[];
  activeMyThemeSlotId?: string | null;
  onSelectMyThemeSlot?: (id: string) => void;
  onAddMyThemeSlot?: () => void;
  onDeleteMyThemeSlot?: (id: string) => void;
  onExportMyThemeSlot?: (id: string) => void;
  onImportThemeFile?: (json: string) => void;
  onImportAsNewSlot?: (
    palette: Palette,
    warnings: {
      invalidValues: Array<{ key: string; value: string }>;
      warnValues: Array<{ key: string; value: string }>;
    }
  ) => void;
  onImportMyThemeSlot?: (
    palette: Palette,
    warnings: {
      invalidValues: Array<{ key: string; value: string }>;
      warnValues: Array<{ key: string; value: string }>;
    }
  ) => void;
  onImportGovernanceProfile?: (
    profile: import("@/lib/governance-profile").GovernanceProfile,
    warnings: string[]
  ) => void;
  onDuplicateMyThemeSlot?: (id: string) => string | null | void;
  onRenameMyThemeSlot?: (id: string, newName: string) => void;
  onMoveMyThemeSlotUp?: (id: string) => void;
  onMoveMyThemeSlotDown?: (id: string) => void;
  onShowProfileDetails?: (id: string) => void;
  onCopyProfileShareLink?: (id: string) => void;
  customThemeNamePlaceholder?: string;
  advancedMermaidConfig?: import("@/lib/theme-engine").AdvancedMermaidConfig;
  onAdvancedMermaidConfigChange?: (v: import("@/lib/theme-engine").AdvancedMermaidConfig) => void;
}

/** Say that a type is in beta before someone picks it. */
function previewOptionLabel(entry: { label: string; badge?: string }): string {
  return entry.badge === "Beta" ? `${entry.label} · Beta` : entry.label;
}

const CURRENT_APPLY_DIAGRAM = "current-apply-diagram";

function getWorkingPreview(source: string) {
  const [first, second] = scanMarkdownDiagrams(source);
  if (second) return { code: "", unavailable: "more than one Mermaid block" };
  if (first && !first.closed) return { code: "", unavailable: "close the Mermaid block in Apply" };
  const code = first?.code ?? source;
  return code.trim()
    ? { code, unavailable: "" }
    : { code: "", unavailable: "paste a diagram in Apply" };
}

export function ComposeTab({
  workingSource,
  onStartFresh,
  selectedPalette,
  selectedPaletteId,
  onSelectPalette,
  customColors,
  onColorChange,
  baseColors = [],
  onResetPalette,
  hasCustomizations,
  includeMetaComments,
  onIncludeMetaCommentsChange,
  includeBadge,
  onIncludeBadgeChange,
  customThemeName,
  onCustomThemeNameChange,
  effectiveThemeName,
  userPalettes,
  onSavePalette,
  completeTheme,
  onExportLibrary,
  savedThemeCount = 0,
  onImportPalette,
  onDeleteUserPalette,
  onShowToast,
  look,
  onLookChange,
  fontSize,
  onFontSizeChange,
  typography,
  onTypographyChange,
  rendererTarget,
  hostVersion,
  onRendererTargetChange,
  strokeWidth,
  onStrokeWidthChange,
  onUseExtractedTheme,
  onSwitchTab,
  onNavigateToParityMatrix,
  importDiagnostics,
  onImportDiagnosticsChange,
  myThemeSlots = [],
  activeMyThemeSlotId = null,
  onSelectMyThemeSlot = () => {},
  onAddMyThemeSlot = () => {},
  onDeleteMyThemeSlot = () => {},
  onExportMyThemeSlot = () => {},
  onImportAsNewSlot,
  onImportThemeFile,
  onImportMyThemeSlot,
  onImportGovernanceProfile,
  onDuplicateMyThemeSlot,
  onRenameMyThemeSlot,
  onMoveMyThemeSlotUp,
  onMoveMyThemeSlotDown,
  onShowProfileDetails,
  onCopyProfileShareLink,
  customThemeNamePlaceholder,
  advancedMermaidConfig = {},
  onAdvancedMermaidConfigChange,
}: ComposeTabProps) {
  const [copiedBootstrap, setCopiedBootstrap] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [showScaffoldModal, setShowScaffoldModal] = useState(false);
  const [savePaletteName, setSavePaletteName] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [workspaceFocus, setWorkspaceFocus] = useState<"theme" | "preview">("preview");
  const saveReturnFocusRef = useRef<HTMLElement | null>(null);
  const openSaveDialog = () => {
    saveReturnFocusRef.current = document.activeElement as HTMLElement | null;
    setShowSaveDialog(true);
  };
  useEffect(() => {
    if (!showSaveDialog) return;
    return () => {
      const trigger = saveReturnFocusRef.current;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [showSaveDialog]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tierDraftSizes, setTierDraftSizes] = useState<Partial<Record<TypographyTierKey, string>>>(
    {}
  );
  const [clampedTiers, setClampedTiers] = useState<Set<TypographyTierKey>>(new Set());
  const clampTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [openSection, setOpenSection] = useState<string | null>(null);
  const colorsOpen = openSection === "colors";
  const lookOpen = openSection === "look";
  const legibilityOpen = openSection === "legibility";
  const declaredIssueCount = useMemo(
    () => countDeclaredIssues(selectedPalette.colors),
    [selectedPalette.colors]
  );
  const typographyOpen = openSection === "typography";
  const advancedOpen = openSection === "advanced";
  const myPalettesOpen = openSection === "export";
  const extractOpen = openSection === "extract";
  const toggleSection = useCallback(
    (name: string) => setOpenSection((prev) => (prev === name ? null : name)),
    []
  );

  const handleTypographyChangeWithClamp = useCallback(
    (proposed: TypographySettings) => {
      const enforced = enforceHierarchy(proposed);
      onTypographyChange(enforced);
      const newlyClamped = (TIER_ORDER as TypographyTierKey[]).filter(
        (k) => enforced[k].fontSize < proposed[k].fontSize
      );
      if (newlyClamped.length > 0) {
        setClampedTiers((prev) => new Set([...prev, ...newlyClamped]));
        for (const k of newlyClamped) {
          if (clampTimers.current[k]) clearTimeout(clampTimers.current[k]);
          clampTimers.current[k] = setTimeout(() => {
            setClampedTiers((prev) => {
              const next = new Set(prev);
              next.delete(k);
              return next;
            });
          }, 2000);
        }
      }
    },
    [onTypographyChange]
  );

  const handleTierSizeBlur = useCallback(
    (key: TypographyTierKey, rawValue: string, _maxSize: number) => {
      setTierDraftSizes((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      const parsed = parseInt(rawValue, 10);
      if (isNaN(parsed) || parsed < 8) return;
      handleTypographyChangeWithClamp({
        ...typography,
        [key]: { ...typography[key], fontSize: parsed },
      });
    },
    [typography, handleTypographyChangeWithClamp]
  );

  const exportOptions = useMemo(
    (): ExportOptions => ({
      palette: selectedPalette,
      diagramFamily: "flowchart",
      includeMetaComments,
      includeBadge: false,
      customThemeName: customThemeName.trim() ? effectiveThemeName : undefined,
      look,
      fontSize: fontSize || undefined,
      typography,
      rendererTarget,
      hostVersion,
      outputFormat: completeTheme?.outputFormat,
      strokeWidth,
      advancedMermaidConfig:
        Object.keys(advancedMermaidConfig).length > 0 ? advancedMermaidConfig : undefined,
    }),
    [
      selectedPalette,
      includeMetaComments,
      customThemeName,
      effectiveThemeName,
      look,
      fontSize,
      typography,
      rendererTarget,
      hostVersion,
      strokeWidth,
      advancedMermaidConfig,
      completeTheme?.outputFormat,
    ]
  );

  const defaultSample =
    EXAMPLE_CATALOG.find((entry) => entry.id === "flowchart-basic") ?? EXAMPLE_CATALOG[0];
  const [selectedSampleId, setSelectedSampleId] = useState<string>(() => {
    try {
      const storedId = localStorage.getItem("mtb.compose.previewSampleId");
      return (
        (storedId && EXAMPLE_CATALOG.some((entry) => entry.id === storedId) ? storedId : null) ??
        defaultSample.id
      );
    } catch {
      return defaultSample.id;
    }
  });
  const [showWorkingSource, setShowWorkingSource] = useState(false);

  const handleSampleIdChange = useCallback((id: string) => {
    setSelectedSampleId(id);
    try {
      localStorage.setItem("mtb.compose.previewSampleId", id);
    } catch {
      /* ignore */
    }
  }, []);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const samplePickerRef = useRef<HTMLSelectElement>(null);
  const sampleEntry = useMemo(
    () => EXAMPLE_CATALOG.find((entry) => entry.id === selectedSampleId) ?? defaultSample,
    [selectedSampleId, defaultSample]
  );
  const openSample = useCallback(
    (id: string) => {
      setShowWorkingSource(false);
      handleSampleIdChange(id);
      setGalleryOpen(false);
      // The card that had focus is gone. The picker now names the open sample.
      requestAnimationFrame(() => samplePickerRef.current?.focus());
    },
    [handleSampleIdChange]
  );

  const workingPreview = useMemo(() => getWorkingPreview(workingSource ?? ""), [workingSource]);
  const isWorkingPreview = showWorkingSource && Boolean(workingPreview.code);
  const previewSource = isWorkingPreview ? workingPreview.code : sampleEntry.content;
  const { family: previewFamily, capability: previewCapability } = useMemo(
    () => detectDiagram(previewSource),
    [previewSource]
  );

  const isBetaPreview = isWorkingPreview
    ? previewCapability?.stability === "beta"
    : sampleEntry.badge === "Beta";

  const previewThemedCode = useMemo(
    () =>
      generateThemedCode(previewSource, {
        ...exportOptions,
        configTarget: "mermaid-13",
        diagramFamily: previewFamily,
      }),
    [previewSource, previewFamily, exportOptions]
  );

  const handleCopyBootstrap = useCallback(async () => {
    const portableCode = generateThemedCode(sampleEntry.content, {
      ...exportOptions,
      diagramFamily: detectDiagram(sampleEntry.content).family,
    });
    const text = generateMarkdownExport(portableCode, selectedPalette, exportOptions);
    setCopiedBootstrap(false);
    if (!(await writeToClipboard(text))) {
      onShowToast("Copy failed. Allow clipboard access for this site, then try again.");
      return;
    }
    const host = getRendererById(rendererTarget);
    const longLine = findLongLine(host, portableCode);
    if (host && longLine) onShowToast(`Copied, but ${describeLongLine(host, longLine)}`);
    setCopiedBootstrap(true);
    setTimeout(() => setCopiedBootstrap(false), 2000);
  }, [sampleEntry, selectedPalette, exportOptions, rendererTarget, onShowToast]);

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

  const handleCopyShareLink = useCallback(async () => {
    setCopiedShare(false);
    if (completeTheme) {
      try {
        if (!(await writeToClipboard(buildProfileShareUrl(completeTheme)))) {
          onShowToast("Copy failed. Download the theme JSON instead.");
          return;
        }
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
        onShowToast("The complete theme is embedded in the link and visible to recipients.");
      } catch (error) {
        onShowToast(
          error instanceof Error
            ? error.message
            : "Could not copy the link. Download theme JSON instead."
        );
      }
      return;
    }
    const payload = paletteToShareablePayload(selectedPalette, customThemeName, {
      look: look !== "classic" ? look : undefined,
      rendererTarget: rendererTarget || undefined,
    });
    const token = encodeShareableTheme(payload);
    const url = new URL(window.location.href);
    url.searchParams.set("theme", token);
    if (!(await writeToClipboard(url.toString()))) {
      onShowToast("Copy failed. Download the theme JSON instead.");
      return;
    }
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  }, [selectedPalette, customThemeName, look, rendererTarget, completeTheme, onShowToast]);

  const handleExportJson = useCallback(() => {
    downloadTextFile(
      makeFilename(effectiveThemeName, "theme", "json"),
      completeTheme ? profileToPortableJson(completeTheme) : paletteToPortableJson(selectedPalette),
      "application/json;charset=utf-8"
    );
    onShowToast("Downloaded .theme.json file.");
  }, [selectedPalette, effectiveThemeName, onShowToast, completeTheme]);

  const handleExportBundle = useCallback(() => {
    if (onExportLibrary) {
      onExportLibrary();
      return;
    }
    downloadTextFile(
      `my-palettes.palette-bundle.json`,
      palettesToBundleJson(userPalettes),
      "application/json;charset=utf-8"
    );
    onShowToast(
      `Downloaded bundle with ${userPalettes.length} palette${userPalettes.length === 1 ? "" : "s"}.`
    );
  }, [userPalettes, onShowToast, onExportLibrary]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChosen = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > 5_000_000) {
        onShowToast("The theme file is too large. Keep the original for recovery.");
        return;
      }
      onImportDiagnosticsChange(null);
      try {
        const text = await file.text();
        if (onImportThemeFile) {
          onImportThemeFile(text);
          return;
        }

        // Peek at the top-level `type` field to route single vs bundle.
        let topLevelType: string | undefined;
        try {
          const peek = JSON.parse(text) as unknown;
          if (typeof peek === "object" && peek !== null && "type" in peek) {
            const t = (peek as Record<string, unknown>).type;
            if (typeof t === "string") topLevelType = t;
          }
        } catch {
          // parsePortablePalette will surface the JSON error below
        }

        // Route governance profile imports through their own callback
        if (topLevelType === GOVERNANCE_PROFILE_TYPE) {
          if (onImportGovernanceProfile) {
            const result = parseGovernanceProfile(text);
            if (!result.ok) {
              onShowToast(formatImportError(`Profile import failed: ${result.error}`));
              return;
            }
            onImportGovernanceProfile(result.profile, result.warnings);
          } else {
            // onImportGovernanceProfile not wired — parse colors only as palette
            const result = parseGovernanceProfile(text);
            if (!result.ok) {
              onShowToast(formatImportError(`Profile import failed: ${result.error}`));
              return;
            }
            const paletteResult = parsePortablePalette(
              JSON.stringify({
                type: "mtb-palette",
                version: "0.0.0",
                id: result.profile.id,
                name: result.profile.name,
                themeVariables: Object.fromEntries(
                  result.profile.colors.map((c) => [c.key, c.value])
                ),
              })
            );
            if (paletteResult.ok) onImportPalette(paletteResult.palette);
          }
          return;
        }

        if (topLevelType === "mtb-palette-bundle") {
          const result = parsePaletteBundle(text);
          if (!result.ok) {
            onShowToast(formatImportError(`Bundle import failed: ${result.error}`));
            return;
          }
          const combinedMissing: string[] = [];
          const combinedUnknown: string[] = [];
          const combinedInvalid: Array<{ key: string; value: string }> = [];
          const combinedWarn: Array<{ key: string; value: string }> = [];
          for (const imp of result.palettes) {
            onImportPalette(imp.palette, { suppressToast: true });
            for (const k of imp.missingKeys)
              if (!combinedMissing.includes(k)) combinedMissing.push(k);
            for (const k of imp.unknownKeys)
              if (!combinedUnknown.includes(k)) combinedUnknown.push(k);
            for (const iv of imp.invalidValues)
              if (!combinedInvalid.some((e) => e.key === iv.key)) combinedInvalid.push(iv);
            for (const wv of imp.warnValues)
              if (!combinedWarn.some((e) => e.key === wv.key)) combinedWarn.push(wv);
          }
          onShowToast(
            `Imported ${result.palettes.length} palette${result.palettes.length === 1 ? "" : "s"} from bundle.`
          );
          if (
            combinedMissing.length > 0 ||
            combinedUnknown.length > 0 ||
            combinedInvalid.length > 0 ||
            combinedWarn.length > 0
          ) {
            onImportDiagnosticsChange({
              missingKeys: combinedMissing,
              unknownKeys: combinedUnknown,
              invalidValues: combinedInvalid,
              warnValues: combinedWarn,
            });
          }
        } else {
          const result = parsePortablePalette(text);
          if (!result.ok) {
            onShowToast(formatImportError(`Import failed: ${result.error}`));
            return;
          }
          if (activeMyThemeSlotId && onImportMyThemeSlot) {
            onImportMyThemeSlot(result.palette, {
              invalidValues: result.invalidValues,
              warnValues: result.warnValues,
            });
          } else {
            onImportPalette(result.palette);
            if (
              result.missingKeys.length > 0 ||
              result.unknownKeys.length > 0 ||
              result.invalidValues.length > 0 ||
              result.warnValues.length > 0
            ) {
              onImportDiagnosticsChange({
                missingKeys: result.missingKeys,
                unknownKeys: result.unknownKeys,
                invalidValues: result.invalidValues,
                warnValues: result.warnValues,
              });
            }
          }
        }
      } catch (err) {
        onShowToast(
          formatImportError(`Import failed: ${err instanceof Error ? err.message : String(err)}`)
        );
      }
    },
    [
      onImportPalette,
      onImportDiagnosticsChange,
      onShowToast,
      activeMyThemeSlotId,
      onImportMyThemeSlot,
      onImportGovernanceProfile,
    ]
  );

  const handleConfirmSave = useCallback(async () => {
    const trimmed = savePaletteName.trim();
    if (!trimmed) return;
    if ((await onSavePalette(trimmed)) === false) return;
    setSavePaletteName("");
    setShowSaveDialog(false);
  }, [savePaletteName, onSavePalette]);

  const allPalettes = useMemo(
    () => [...BRAND_PALETTES, ...UTILITY_PALETTES, ...userPalettes],
    [userPalettes]
  );
  const isCurrentUserPalette = userPalettes.some((p) => p.id === selectedPaletteId);

  return (
    <div
      className="theme-studio flex flex-col h-full overflow-hidden"
      data-workspace-focus={workspaceFocus}
      data-gallery-open={galleryOpen}
    >
      <header className="workspace-header">
        <div className="workspace-identity">
          <span className="workspace-eyebrow">Theme studio</span>
          <h2>{effectiveThemeName || selectedPalette.name}</h2>
          <p>Build a style once. Reuse it across your diagrams.</p>
        </div>
        <div className="workspace-actions">
          <button type="button" className="workspace-button" onClick={openSaveDialog}>
            Save a copy
          </button>
          <button type="button" className="workspace-button" onClick={handleExportJson}>
            Export JSON
          </button>
          <button
            type="button"
            className="workspace-button workspace-button-primary"
            onClick={() => onSwitchTab("apply")}
          >
            Use theme
          </button>
        </div>
      </header>
      <div className="workspace-focus" role="group" aria-label="Studio focus">
        {(["theme", "preview"] as const).map((view) => (
          <button
            key={view}
            type="button"
            aria-pressed={workspaceFocus === view}
            aria-label={
              view === "theme"
                ? "Edit theme settings"
                : isWorkingPreview
                  ? "Preview current Apply diagram"
                  : "Preview sample diagram"
            }
            onClick={() => {
              setWorkspaceFocus(view);
              if (view === "theme") setGalleryOpen(false);
            }}
          >
            {view === "theme" ? "Theme" : "Preview"}
          </button>
        ))}
      </div>
      <div className="workspace-library">
        <PaletteSelectorBar
          allPalettes={allPalettes}
          selectedPaletteId={selectedPaletteId}
          customColors={customColors}
          onSelectPalette={onSelectPalette}
          tileIdPrefix="compose-palette-tile"
          myThemeSlots={myThemeSlots}
          activeMyThemeSlotId={activeMyThemeSlotId}
          onSelectMyThemeSlot={onSelectMyThemeSlot}
          onAddMyThemeSlot={onAddMyThemeSlot}
          onDeleteMyThemeSlot={onDeleteMyThemeSlot}
          onExportMyThemeSlot={onExportMyThemeSlot}
          onImportAsNewSlot={onImportAsNewSlot}
          onImportThemeFile={onImportThemeFile}
          onShowToast={onShowToast}
          onDuplicateMyThemeSlot={onDuplicateMyThemeSlot}
          onRenameMyThemeSlot={onRenameMyThemeSlot}
          onMoveMyThemeSlotUp={onMoveMyThemeSlotUp}
          onMoveMyThemeSlotDown={onMoveMyThemeSlotDown}
          onShowProfileDetails={onShowProfileDetails}
        />
      </div>

      <div className="studio-content flex flex-col md:flex-row flex-1 overflow-hidden min-h-0">
        <div className="studio-inspector flex flex-col w-full border-b md:border-b-0 md:border-r border-border overflow-y-auto shrink-0">
          <h3 className="workspace-section-title">Edit your theme</h3>
          {onStartFresh && (
            <button
              type="button"
              className="w-full text-left px-4 py-2.5 border-b border-border text-xs font-semibold hover:bg-muted/40"
              onClick={onStartFresh}
            >
              Start from scratch
              <span className="block text-muted-foreground font-normal mt-1">
                Neutral colors and default settings
              </span>
            </button>
          )}
          {/* ── Import Theme ── */}
          <div className="border-b border-border">
            <button
              type="button"
              onClick={() => toggleSection("extract")}
              className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-muted/40 transition-colors select-none"
              aria-expanded={extractOpen}
            >
              <span className="text-xs font-medium text-foreground">Import Theme</span>
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${extractOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <div className={extractOpen ? "border-t border-border" : "hidden"}>
              <div className="p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-muted-foreground mb-1">
                  Existing Theme
                </p>
                <p className="text-[10px] text-muted-foreground leading-relaxed mb-2">
                  Have a theme you&apos;ve already saved, or a palette you&apos;ve built before and
                  want to revisit? Load the JSON here and carry on from where you left off.
                </p>
                <button
                  onClick={handleImportClick}
                  className="w-full text-xs px-2 py-1.5 rounded-md border border-border bg-background hover:bg-muted hover:border-primary/40 font-medium transition-all mb-3"
                >
                  Import from JSON
                </button>
                <hr className="border-border/40 mb-2" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-muted-foreground mb-1">
                  Extract Theme
                </p>
                <p className="text-[10px] text-muted-foreground leading-relaxed mb-3">
                  Already have a styled Mermaid diagram you love — hand-crafted or AI-generated?
                  Paste it below and this tool will extract the color theme automatically,
                  presetting your palette so you can keep refining from there.
                </p>
                <ExtractTab
                  embedded
                  onUseExtractedTheme={onUseExtractedTheme}
                  onSwitchTab={onSwitchTab}
                  onShowToast={onShowToast}
                />
              </div>
            </div>
          </div>

          {/* ── Look ── */}
          <div className="border-b border-border">
            <button
              type="button"
              onClick={() => toggleSection("look")}
              className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-muted/40 transition-colors select-none"
              aria-expanded={lookOpen}
            >
              <span className="text-xs font-medium text-foreground">Look</span>
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${lookOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <div className={lookOpen ? "border-t border-border" : "hidden"}>
              <div className="p-3">
                <div className="space-y-3 mb-1">
                  <div>
                    <p className="text-[10px] text-muted-foreground mb-1.5 leading-relaxed">
                      Controls the overall visual style applied to all shapes, connectors, and
                      labels in your diagram. Choose a rendering mode that fits your content&apos;s
                      tone.
                    </p>
                    <div className="flex gap-1" role="group" aria-label="Look style">
                      {(
                        [
                          {
                            value: "classic" as MermaidLook,
                            label: "Classic",
                            desc: "The original Mermaid style — crisp angles and familiar shapes",
                          },
                          {
                            value: "neo" as MermaidLook,
                            label: "Neo",
                            desc: "A modern refresh for Mermaid v11+ — rounder nodes and cleaner connectors",
                          },
                          {
                            value: "handDrawn" as MermaidLook,
                            label: "Hand Drawn",
                            desc: "Sketch-like rendering via Rough.js — organic edges for an informal, whiteboard feel",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onLookChange(opt.value)}
                          title={opt.desc}
                          aria-pressed={look === opt.value}
                          className={`flex-1 text-[11px] px-1 py-1.5 rounded-md border font-medium transition-all ${
                            look === opt.value
                              ? "border-primary bg-primary/10 text-accent-foreground"
                              : "border-border bg-background hover:bg-muted text-muted-foreground"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                      {look === "neo"
                        ? "A modern refresh introduced in Mermaid v11 — rounder nodes, cleaner connectors, polished presentation style."
                        : look === "handDrawn"
                          ? "Rough.js-powered sketch style — organic, imperfect edges perfect for wireframes and informal diagrams."
                          : "The original Mermaid rendering — crisp angles, familiar shapes, consistent across all diagram types."}
                    </p>
                  </div>

                  {/* Node border width */}
                  {onStrokeWidthChange && (
                    <div>
                      <p className="text-[10px] text-muted-foreground mb-1.5 leading-relaxed">
                        Global{" "}
                        <code className="font-mono bg-muted rounded px-0.5">stroke-width</code>{" "}
                        applied to all exported{" "}
                        <code className="font-mono bg-muted rounded px-0.5">classDef</code> lines.
                        Default preserves individual classDef settings.
                      </p>
                      <div className="flex gap-1" role="group" aria-label="Node border width">
                        {(
                          [
                            { label: "Default", value: undefined },
                            { label: "1px", value: 1 },
                            { label: "2px", value: 2 },
                            { label: "3px", value: 3 },
                            { label: "4px", value: 4 },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => onStrokeWidthChange(opt.value)}
                            aria-pressed={strokeWidth === opt.value}
                            className={`flex-1 text-[11px] px-1 py-1.5 rounded-md border font-medium transition-all ${
                              strokeWidth === opt.value
                                ? "border-primary bg-primary/10 text-accent-foreground"
                                : "border-border bg-background hover:bg-muted text-muted-foreground"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Colors ── */}
          <div className="border-b border-border">
            <div className="flex items-center gap-2 px-4 py-2.5 hover:bg-muted/40 transition-colors select-none">
              <button
                type="button"
                onClick={() => toggleSection("colors")}
                className="flex flex-1 items-center justify-between text-left"
                aria-expanded={colorsOpen}
              >
                <span className="text-xs font-medium text-foreground">Colors</span>
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${colorsOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
              {hasCustomizations && (
                <button
                  type="button"
                  onClick={onResetPalette}
                  aria-label={`Reset ${selectedPalette.name} colors to defaults`}
                  className="text-[10px] text-muted-foreground hover:text-destructive transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
            <div className={colorsOpen ? "border-t border-border" : "hidden"}>
              <div className="p-3">
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  {selectedPalette.description}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-1 gap-x-1">
                  {selectedPalette.colors
                    .filter((c) => c.key !== "fontFamily")
                    .map((color) => (
                      <ColorSwatch
                        key={color.key}
                        color={color}
                        onChange={onColorChange}
                        baseValue={baseColors.find(({ key }) => key === color.key)?.value}
                        note={unusedNote(
                          selectedPalette,
                          color.key,
                          galleryOpen ? undefined : previewCapability?.id
                        )}
                      />
                    ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Legibility ── */}
          <div className="border-b border-border">
            <button
              type="button"
              onClick={() => toggleSection("legibility")}
              className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-muted/40 transition-colors select-none"
              aria-expanded={legibilityOpen}
            >
              <span className="text-xs font-medium text-foreground">Legibility</span>
              <span className="flex items-center gap-2">
                <span
                  className={`text-[10px] ${
                    declaredIssueCount > 0
                      ? "font-semibold text-destructive"
                      : "text-muted-foreground"
                  }`}
                >
                  {declaredIssueCount > 0 ? `${declaredIssueCount} below AA` : "AA"}
                </span>
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${legibilityOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </button>
            {legibilityOpen && (
              <div className="border-t border-border">
                <ContrastGridPanel colors={selectedPalette.colors} onColorChange={onColorChange} />
              </div>
            )}
          </div>

          {/* ── Typography ── */}
          <div className="border-b border-border">
            <div
              role="button"
              tabIndex={0}
              onClick={() => toggleSection("typography")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleSection("typography");
                }
              }}
              className="flex items-center justify-between px-4 py-2.5 cursor-pointer hover:bg-muted/40 transition-colors select-none"
              aria-expanded={typographyOpen}
            >
              <span className="text-xs font-medium text-foreground">Typography</span>
              <div className="flex items-center gap-2">
                {!isDefaultTypography(typography) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTypographyChange(DEFAULT_TYPOGRAPHY);
                    }}
                    aria-label="Reset typography to defaults"
                    className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Reset
                  </button>
                )}
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${typographyOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
            <div className={typographyOpen ? "border-t border-border" : "hidden"}>
              <div className="p-3">
                <div className="mb-3">
                  <label className="text-xs font-medium text-foreground block mb-1">
                    Diagram body font
                  </label>
                  <FontFamilySelect
                    value={
                      customColors[selectedPaletteId]?.find((c) => c.key === "fontFamily")?.value ??
                      selectedPalette.colors.find((c) => c.key === "fontFamily")?.value ??
                      "DM Sans, system-ui, sans-serif"
                    }
                    onChange={(v) => onColorChange("fontFamily", v)}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    Sets the <code className="font-mono bg-muted rounded px-0.5">fontFamily</code>{" "}
                    themeVariable in the init directive. Per-tier overrides below.
                  </p>
                </div>

                <div className="mb-3">
                  <label className="text-xs font-medium text-foreground block mb-1.5">
                    Global base size
                    <span className="text-[10px] text-muted-foreground font-normal ml-1">
                      (Mermaid <code className="font-mono bg-muted rounded px-0.5">fontSize</code>)
                    </span>
                  </label>
                  <div
                    className="flex gap-1 mb-1.5"
                    role="group"
                    aria-label="Global base font size preset"
                  >
                    {(
                      [
                        { label: "XS", value: "12px", desc: "Extra small — 12px" },
                        { label: "S", value: "14px", desc: "Small — 14px" },
                        { label: "M", value: "16px", desc: "Medium — 16px (default)" },
                        { label: "L", value: "18px", desc: "Large — 18px" },
                        { label: "XL", value: "20px", desc: "Extra large — 20px" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onFontSizeChange(fontSize === opt.value ? "" : opt.value)}
                        aria-pressed={(fontSize || "16px") === opt.value}
                        title={opt.desc}
                        className={`flex-1 text-xs py-1 rounded-md border font-medium transition-all ${
                          (fontSize || "16px") === opt.value
                            ? "border-primary bg-primary/10 text-accent-foreground"
                            : "border-border bg-background hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={fontSize}
                    onChange={(e) => onFontSizeChange(e.target.value)}
                    placeholder="16px (Mermaid default)"
                    className="w-full text-[11px] font-mono bg-background border border-border rounded-md px-2 py-1 text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                    aria-label="Custom font size"
                  />
                </div>

                <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-muted-foreground mb-2">
                  Tier hierarchy
                </p>
                <div className="space-y-2">
                  {(TIER_ORDER as TypographyTierKey[]).map((key, idx) => {
                    const tier = typography[key];
                    const meta = TIER_META[key];
                    const parentKey = idx > 0 ? (TIER_ORDER as TypographyTierKey[])[idx - 1] : null;
                    const maxSize = parentKey ? typography[parentKey].fontSize : 48;
                    const draftValue = tierDraftSizes[key];
                    const displayValue =
                      draftValue !== undefined ? draftValue : String(tier.fontSize);
                    const isClamped = clampedTiers.has(key);
                    return (
                      <div
                        key={key}
                        className={`rounded-md border px-2.5 py-2 space-y-1.5 transition-colors ${
                          isClamped
                            ? "border-amber-400/60 bg-amber-50/40 dark:bg-amber-900/10"
                            : "border-border/60 bg-muted/20"
                        }`}
                        style={{ marginLeft: `${idx * 4}px` }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="font-medium text-foreground leading-tight truncate"
                              style={{ fontSize: `${Math.min(tier.fontSize, 18)}px` }}
                            >
                              {meta.label}
                            </span>
                            {isClamped && (
                              <span
                                role="status"
                                aria-live="polite"
                                className="shrink-0 text-[9px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 rounded px-1 py-0.5 leading-tight"
                              >
                                clamped to max
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={tier.fontSize <= 8}
                              onClick={() => {
                                handleTypographyChangeWithClamp({
                                  ...typography,
                                  [key]: { ...tier, fontSize: tier.fontSize - 1 },
                                });
                              }}
                              className="w-5 h-5 flex items-center justify-center rounded border border-border bg-background hover:bg-muted disabled:opacity-30 text-xs font-bold leading-none"
                              aria-label={`Decrease ${meta.label} size`}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min={8}
                              max={maxSize}
                              value={displayValue}
                              onChange={(e) => {
                                setTierDraftSizes((prev) => ({ ...prev, [key]: e.target.value }));
                              }}
                              onBlur={(e) => handleTierSizeBlur(key, e.target.value, maxSize)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") e.currentTarget.blur();
                              }}
                              className="w-10 text-[10px] font-mono text-center bg-background border border-border rounded px-1 py-0.5 text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              aria-label={`${meta.label} font size in pixels`}
                            />
                            <span className="text-[9px] text-muted-foreground">px</span>
                            <button
                              type="button"
                              disabled={tier.fontSize >= maxSize}
                              onClick={() => {
                                handleTypographyChangeWithClamp({
                                  ...typography,
                                  [key]: { ...tier, fontSize: tier.fontSize + 1 },
                                });
                              }}
                              className="w-5 h-5 flex items-center justify-center rounded border border-border bg-background hover:bg-muted disabled:opacity-30 text-xs font-bold leading-none"
                              aria-label={`Increase ${meta.label} size`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-[3px] bg-border/40 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary/50 rounded-full transition-all duration-150"
                              style={{
                                width: `${(tier.fontSize / Math.max(typography.diagramTitle.fontSize, 1)) * 100}%`,
                              }}
                            />
                          </div>
                          <div
                            className="h-7 w-9 overflow-hidden flex items-end shrink-0"
                            aria-hidden="true"
                            title={`${tier.fontSize}px sample`}
                          >
                            <span
                              className="text-muted-foreground font-semibold leading-none"
                              style={{ fontSize: `${tier.fontSize}px` }}
                            >
                              Aa
                            </span>
                          </div>
                        </div>
                        <p className="text-[9px] text-muted-foreground leading-snug">
                          {meta.description}
                        </p>
                        <FontFamilySelect
                          value={tier.fontFamily}
                          onChange={(v) =>
                            handleTypographyChangeWithClamp({
                              ...typography,
                              [key]: { ...tier, fontFamily: v },
                            })
                          }
                          tierLabel={meta.label}
                        />
                        {tier.fontFamily && (
                          <span
                            aria-label={`${meta.label} font family preview`}
                            style={{ fontFamily: sanitizeFontFamily(tier.fontFamily) }}
                            className="block mt-1 text-sm text-foreground/70 leading-none select-none"
                          >
                            Aa
                          </span>
                        )}
                        {hasFontFamilyInjectionChars(tier.fontFamily) && (
                          <p className="text-[9px] text-destructive leading-snug mt-0.5">
                            Characters such as ; &#123; or &lt; are stripped on export
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                  Hierarchy enforced: each tier cannot exceed the tier above. Node Body size maps to
                  the Mermaid <code className="font-mono bg-muted rounded px-0.5">fontSize</code>{" "}
                  themeVariable. Other tiers and per-tier font overrides are included in the Prompt
                  Scaffold export.
                </p>
              </div>
            </div>
          </div>

          {/* ── Advanced ── */}
          <div className="border-b border-border">
            <div
              role="button"
              tabIndex={0}
              onClick={() => toggleSection("advanced")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleSection("advanced");
                }
              }}
              className="flex items-center justify-between px-4 py-2.5 cursor-pointer hover:bg-muted/40 transition-colors select-none"
              aria-expanded={advancedOpen}
            >
              <span className="text-xs font-medium text-foreground">Advanced</span>
              <div className="flex items-center gap-2">
                {(advancedMermaidConfig.htmlLabels !== undefined ||
                  advancedMermaidConfig.deterministicIds !== undefined) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdvancedMermaidConfigChange?.({});
                    }}
                    aria-label="Reset advanced options to defaults"
                    className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Reset
                  </button>
                )}
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${advancedOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
            <div className={advancedOpen ? "border-t border-border" : "hidden"}>
              <div className="p-3 space-y-4">
                {/* htmlLabels */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="advanced-htmlLabels"
                      className="text-xs font-medium text-foreground leading-none"
                    >
                      HTML labels
                    </label>
                    <button
                      id="advanced-htmlLabels"
                      type="button"
                      role="switch"
                      aria-checked={advancedMermaidConfig.htmlLabels === true}
                      onClick={() =>
                        onAdvancedMermaidConfigChange?.({
                          ...advancedMermaidConfig,
                          htmlLabels: advancedMermaidConfig.htmlLabels === true ? undefined : true,
                        })
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                        advancedMermaidConfig.htmlLabels === true
                          ? "bg-primary"
                          : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          advancedMermaidConfig.htmlLabels === true
                            ? "translate-x-4"
                            : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    Applies to older export targets only. Mermaid 13 previews use SVG text. Full
                    HTML labels require a plugin enabled by the destination.
                  </p>
                </div>

                {/* deterministicIds */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="advanced-deterministicIds"
                      className="text-xs font-medium text-foreground leading-none"
                    >
                      Deterministic IDs
                    </label>
                    <button
                      id="advanced-deterministicIds"
                      type="button"
                      role="switch"
                      aria-checked={advancedMermaidConfig.deterministicIds === true}
                      onClick={() =>
                        onAdvancedMermaidConfigChange?.({
                          ...advancedMermaidConfig,
                          deterministicIds:
                            advancedMermaidConfig.deterministicIds === true ? undefined : true,
                          // Clear seed when disabling
                          deterministicIDSeed:
                            advancedMermaidConfig.deterministicIds === true
                              ? undefined
                              : advancedMermaidConfig.deterministicIDSeed,
                        })
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                        advancedMermaidConfig.deterministicIds === true
                          ? "bg-primary"
                          : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          advancedMermaidConfig.deterministicIds === true
                            ? "translate-x-4"
                            : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    Generates stable, predictable SVG node IDs — useful for diff-ing or embedding
                    Mermaid diagrams in reproducible pipelines.
                  </p>

                  {/* deterministicIDSeed — only enabled when deterministicIds is on */}
                  <div className="mt-2">
                    <label
                      htmlFor="advanced-deterministicIDSeed"
                      className={`text-[10px] font-medium block mb-1 transition-colors ${
                        advancedMermaidConfig.deterministicIds === true
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      ID seed <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <input
                      id="advanced-deterministicIDSeed"
                      type="text"
                      disabled={advancedMermaidConfig.deterministicIds !== true}
                      value={advancedMermaidConfig.deterministicIDSeed ?? ""}
                      onChange={(e) =>
                        onAdvancedMermaidConfigChange?.({
                          ...advancedMermaidConfig,
                          deterministicIDSeed: e.target.value || undefined,
                        })
                      }
                      placeholder="my-diagram-seed"
                      className="w-full text-[11px] font-mono bg-background border border-border rounded-md px-2 py-1 text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label="Deterministic ID seed"
                    />
                  </div>
                </div>

                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  These keys are emitted at root{" "}
                  <code className="font-mono bg-muted rounded px-0.5">config</code> level — never
                  under a family sub-key. Supported by Mermaid v10+.
                </p>
              </div>
            </div>
          </div>

          {/* ── Export Theme ── */}
          <div className="border-b border-border">
            <button
              type="button"
              onClick={() => toggleSection("export")}
              className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-muted/40 transition-colors select-none"
              aria-expanded={myPalettesOpen}
            >
              <span className="text-xs font-medium text-foreground">Export Theme</span>
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${myPalettesOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <div className={myPalettesOpen ? "border-t border-border" : "hidden"}>
              <div className="p-3">
                <div className="mb-3">
                  <label
                    htmlFor="compose-theme-name"
                    className="text-xs font-medium text-foreground block mb-1"
                  >
                    My Theme's Name
                  </label>
                  <input
                    id="compose-theme-name"
                    type="text"
                    value={customThemeName}
                    onChange={(e) => onCustomThemeNameChange(e.target.value)}
                    placeholder={customThemeNamePlaceholder ?? selectedPalette.name}
                    className="w-full text-xs bg-background border border-border rounded-md px-2.5 py-1.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                  {effectiveThemeName !== selectedPalette.name && customThemeName.trim() && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Output: {effectiveThemeName}
                    </p>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mb-3 leading-relaxed">
                  Save the currently selected fonts, colors, and overall look as a named
                  palette/theme JSON file, or share it via URL.
                </p>
                <div className="space-y-2 mb-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeMetaComments}
                      onChange={(e) => onIncludeMetaCommentsChange(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-border accent-primary"
                    />
                    <span className="text-xs text-foreground">Include metadata comments</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeBadge}
                      onChange={(e) => onIncludeBadgeChange(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-border accent-primary"
                    />
                    <span className="text-xs text-foreground">
                      Add an attribution badge to flowcharts
                    </span>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={openSaveDialog}
                    className="text-xs px-2 py-1.5 rounded-md border border-border bg-background hover:bg-muted hover:border-primary/40 font-medium transition-all"
                  >
                    Save Theme as
                  </button>
                  <button
                    onClick={handleCopyShareLink}
                    className={`text-xs px-2 py-1.5 rounded-md border font-medium transition-all ${
                      copiedShare
                        ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-border bg-background hover:bg-muted hover:border-primary/40"
                    }`}
                  >
                    {copiedShare ? "Link copied!" : "Share Via URL"}
                  </button>
                  <button
                    onClick={handleExportJson}
                    className="col-span-2 text-xs px-2 py-1.5 rounded-md border border-border bg-background hover:bg-muted hover:border-primary/40 font-medium transition-all"
                  >
                    Export to JSON
                  </button>
                  {activeMyThemeSlotId && onCopyProfileShareLink && (
                    <button
                      onClick={() => onCopyProfileShareLink(activeMyThemeSlotId)}
                      className="col-span-2 text-xs px-2 py-1.5 rounded-md border border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 text-accent-foreground font-medium transition-all"
                    >
                      Copy Profile Share Link
                    </button>
                  )}
                </div>
                {userPalettes.length > 0 && (
                  <div className="mt-2 flex flex-col gap-0.5">
                    <p className="forge-eyebrow text-muted-foreground mb-0.5">Saved palettes</p>
                    {userPalettes.map((p) => (
                      <PaletteRow
                        key={p.id}
                        palette={p}
                        selected={p.id === selectedPaletteId}
                        customized={Boolean(customColors[p.id]?.length)}
                        onSelect={() => onSelectPalette(p.id)}
                        swatchIndices={[0, 1, 2]}
                        onDelete={() => onDeleteUserPalette(p.id)}
                      />
                    ))}
                  </div>
                )}
                {(userPalettes.length > 0 || savedThemeCount > 0) && (
                  <button
                    onClick={handleExportBundle}
                    className="w-full mt-2 text-xs px-2 py-1.5 rounded-md border border-border bg-background hover:bg-muted hover:border-primary/40 font-medium transition-all"
                    title={`Export all ${userPalettes.length} saved palette${userPalettes.length === 1 ? "" : "s"} as a single bundle file`}
                  >
                    Download theme library
                  </button>
                )}
                <button
                  className="mt-2 w-full rounded-md border border-border px-2 py-1.5 text-xs"
                  title="Colors and palette metadata only. Omits typography, destination, and output preferences."
                  onClick={() =>
                    downloadTextFile(
                      makeFilename(effectiveThemeName, "legacy-palette", "json"),
                      paletteToPortableJson(selectedPalette),
                      "application/json"
                    )
                  }
                >
                  Export legacy palette (colors only)
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  aria-label="Import palette JSON file"
                  onChange={handleFileChosen}
                />
                {importDiagnostics &&
                  (importDiagnostics.missingKeys.length > 0 ||
                    importDiagnostics.unknownKeys.length > 0 ||
                    importDiagnostics.invalidValues.length > 0 ||
                    importDiagnostics.warnValues.length > 0) && (
                    <div className="mt-2 rounded-md border border-amber-400/40 bg-amber-50/60 dark:bg-amber-950/20 dark:border-amber-500/30 p-2.5 text-xs space-y-1.5">
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          Palette import warnings
                        </span>
                        <button
                          type="button"
                          onClick={() => onImportDiagnosticsChange(null)}
                          className="text-amber-600/70 dark:text-amber-400/60 hover:text-amber-800 dark:hover:text-amber-300 leading-none mt-px"
                          aria-label="Dismiss import warnings"
                        >
                          ✕
                        </button>
                      </div>
                      {importDiagnostics.missingKeys.length > 0 && (
                        <div>
                          <p className="text-amber-700 dark:text-amber-400 font-medium mb-0.5">
                            Missing required{" "}
                            {importDiagnostics.missingKeys.length === 1 ? "key" : "keys"} — diagram
                            may render with Mermaid defaults:
                          </p>
                          <ul className="list-none space-y-0.5 pl-0">
                            {importDiagnostics.missingKeys.map((k) => (
                              <li
                                key={k}
                                className="font-mono text-amber-800 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-900/30 rounded px-1.5 py-0.5 inline-block mr-1"
                              >
                                {k}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {importDiagnostics.unknownKeys.length > 0 && (
                        <div>
                          <p className="text-amber-600 dark:text-amber-500 mb-0.5">
                            Unrecognized{" "}
                            {importDiagnostics.unknownKeys.length === 1 ? "key" : "keys"} — will be
                            passed through but may have no effect:
                          </p>
                          <ul className="list-none space-y-0.5 pl-0">
                            {importDiagnostics.unknownKeys.map((k) => (
                              <li
                                key={k}
                                className="font-mono text-amber-700 dark:text-amber-400 bg-amber-100/40 dark:bg-amber-900/20 rounded px-1.5 py-0.5 inline-block mr-1"
                              >
                                {k}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {importDiagnostics.invalidValues.length > 0 && (
                        <div>
                          <p className="text-amber-700 dark:text-amber-400 font-medium mb-0.5">
                            Invalid color{" "}
                            {importDiagnostics.invalidValues.length === 1 ? "value" : "values"} —
                            diagram may render incorrectly:
                          </p>
                          <ul className="list-none space-y-0.5 pl-0">
                            {importDiagnostics.invalidValues.map(({ key, value }) => (
                              <li
                                key={key}
                                className="font-mono text-amber-800 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-900/30 rounded px-1.5 py-0.5 inline-block mr-1"
                              >
                                {key}
                                {value === "" ? (
                                  <span className="text-amber-600 dark:text-amber-500 not-italic">
                                    {" "}
                                    (empty)
                                  </span>
                                ) : (
                                  <span className="text-amber-600 dark:text-amber-500 not-italic">
                                    : "{value}"
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {importDiagnostics.warnValues.length > 0 &&
                        (() => {
                          const CSS_FUNC_RE = /^(rgba?|hsla?)\s*\(/i;
                          const namedWarn = importDiagnostics.warnValues.filter(
                            ({ value }) => !CSS_FUNC_RE.test(value)
                          );
                          const funcWarn = importDiagnostics.warnValues.filter(({ value }) =>
                            CSS_FUNC_RE.test(value)
                          );
                          return (
                            <>
                              {namedWarn.length > 0 && (
                                <div>
                                  <p className="text-amber-600 dark:text-amber-500 mb-0.5">
                                    Named CSS {namedWarn.length === 1 ? "color" : "colors"} — may
                                    not render correctly across all diagram types:
                                  </p>
                                  <ul className="list-none space-y-0.5 pl-0">
                                    {namedWarn.map(({ key, value }) => (
                                      <li
                                        key={key}
                                        className="font-mono text-amber-700 dark:text-amber-400 bg-amber-100/40 dark:bg-amber-900/20 rounded px-1.5 py-0.5 inline-block mr-1"
                                      >
                                        {key}
                                        <span className="text-amber-600 dark:text-amber-500 not-italic">
                                          : "{value}"
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {funcWarn.length > 0 && (
                                <div>
                                  <p className="text-amber-600 dark:text-amber-500 mb-0.5">
                                    CSS color {funcWarn.length === 1 ? "function" : "functions"} —
                                    may not render correctly across all diagram types:
                                  </p>
                                  <ul className="list-none space-y-0.5 pl-0">
                                    {funcWarn.map(({ key, value }) => (
                                      <li
                                        key={key}
                                        className="font-mono text-amber-700 dark:text-amber-400 bg-amber-100/40 dark:bg-amber-900/20 rounded px-1.5 py-0.5 inline-block mr-1"
                                      >
                                        {key}
                                        <span className="text-amber-600 dark:text-amber-500 not-italic">
                                          : "{value}"
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </>
                          );
                        })()}
                    </div>
                  )}
                <div className="mt-4 pt-3 border-t border-border">
                  <p className="forge-eyebrow mb-2">Bootstrap Export</p>
                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    Pre‑load your custom theme into your AI before generating diagrams to increase
                    the likelihood that the results match what you expect.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleCopyBootstrap}
                      className={`text-xs px-2 py-1.5 rounded-md border font-medium transition-all ${
                        copiedBootstrap
                          ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-border bg-background hover:bg-muted hover:border-primary/40"
                      }`}
                    >
                      {copiedBootstrap ? "Copied!" : "Export as Markdown"}
                    </button>
                    <button
                      onClick={() => setShowScaffoldModal(true)}
                      className="text-xs px-2 py-1.5 rounded-md border border-border bg-background hover:bg-muted hover:border-primary/40 font-medium transition-all"
                    >
                      Generate Prompt Pattern
                    </button>
                  </div>
                </div>
                {myPalettesOpen && (
                  <PageThemePanel
                    palette={selectedPalette}
                    themeName={effectiveThemeName}
                    themes={allPalettes}
                    savedThemes={myThemeSlots}
                    customColors={customColors}
                    onShowToast={onShowToast}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          className="studio-preview flex-1 flex flex-col overflow-hidden min-h-[280px] md:min-h-0"
          data-gallery-open={galleryOpen}
        >
          <div className="flex items-center px-4 py-2 border-b border-border bg-card/20 flex-none gap-[5px] min-w-0">
            <span className="text-xs font-medium text-muted-foreground shrink-0">
              {galleryOpen ? "Compare theme" : "Theme Preview"}
            </span>
            <select
              ref={samplePickerRef}
              hidden={galleryOpen}
              value={isWorkingPreview ? CURRENT_APPLY_DIAGRAM : selectedSampleId}
              onChange={(e) => {
                setGalleryOpen(false);
                const id = e.target.value;
                const selectWorkingSource = id === CURRENT_APPLY_DIAGRAM;
                setShowWorkingSource(selectWorkingSource);
                if (!selectWorkingSource) handleSampleIdChange(id);
              }}
              className="text-xs text-muted-foreground bg-transparent border-0 cursor-pointer min-w-0 truncate flex-1"
              aria-label="Preview diagram"
            >
              {workingSource !== undefined && (
                <option
                  value={CURRENT_APPLY_DIAGRAM}
                  disabled={Boolean(workingPreview.unavailable)}
                >
                  Current Apply diagram
                  {workingPreview.unavailable && ` (${workingPreview.unavailable})`}
                </option>
              )}
              {EXAMPLE_GROUPS.map((group) => (
                <optgroup key={group.category} label={group.label}>
                  {group.entries.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {previewOptionLabel(entry)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button
              type="button"
              className="workspace-button"
              aria-expanded={galleryOpen}
              aria-controls={galleryOpen ? "compose-cross-diagram-gallery" : undefined}
              onClick={() => setGalleryOpen((open) => !open)}
            >
              {galleryOpen ? "Close comparison" : "Compare samples"}
            </button>
            <span className="ml-auto text-xs font-medium text-foreground shrink-0">
              {effectiveThemeName}
            </span>
          </div>
          {galleryOpen && (
            <div id="compose-cross-diagram-gallery" className="flex-1 min-h-0 overflow-y-auto">
              <ThemeSheet
                options={exportOptions}
                background={paletteColor(selectedPalette, "background")}
                onOpenSample={openSample}
                onUseTheme={() => onSwitchTab("apply")}
              />
            </div>
          )}
          {!galleryOpen && isBetaPreview && (
            <div
              role="note"
              className="flex-none flex items-start gap-2 px-4 py-2 border-b border-amber-500/20 bg-amber-500/5 text-[11px] text-amber-700 dark:text-amber-400"
            >
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-80"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="flex-1">
                <span className="font-semibold">Beta diagram type.</span> Mermaid may still change
                its syntax. Check the result in your destination before you publish.
              </span>
              <button
                type="button"
                onClick={onNavigateToParityMatrix}
                className="shrink-0 text-[10px] font-medium text-amber-600 dark:text-amber-400 underline underline-offset-2 hover:text-amber-800 dark:hover:text-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-500/60 rounded whitespace-nowrap"
              >
                See support details →
              </button>
            </div>
          )}
          <div className="studio-canvas flex-1 overflow-auto p-4" hidden={galleryOpen}>
            <MermaidPreview
              code={previewThemedCode}
              source={previewSource}
              className="w-full h-full"
              typography={typography}
              target={resolveMermaidConfigTarget(exportOptions)}
              background={declaredCanvas(selectedPalette.colors)}
            />
          </div>
          {!galleryOpen && previewCapability && (
            <div className="studio-caption flex-none border-t border-border px-4 py-2 bg-amber-50/60 dark:bg-amber-950/20">
              <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
                <span className="font-semibold">{previewCapability.displayName}:</span>{" "}
                {previewCapability.description}
                {previewCapability.bestUsedFor && (
                  <span className="block mt-0.5 text-amber-800 dark:text-amber-300">
                    <span className="font-medium">Use for:</span> {previewCapability.bestUsedFor}
                  </span>
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      <PromptScaffoldModal
        open={showScaffoldModal}
        onClose={() => setShowScaffoldModal(false)}
        onCopy={handleScaffoldCopy}
        generatePreview={handleScaffoldPreview}
        rendererTarget={rendererTarget}
        hostVersion={hostVersion}
        onRendererTargetChange={onRendererTargetChange}
      />

      {showSaveDialog && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowSaveDialog(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-palette-dialog-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                setShowSaveDialog(false);
              }
              if (event.key !== "Tab") return;
              const controls = Array.from(
                event.currentTarget.querySelectorAll<HTMLElement>(
                  "input:not(:disabled), button:not(:disabled)"
                )
              );
              const first = controls[0];
              const last = controls[controls.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
              }
            }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-sm bg-card border border-border rounded-lg shadow-2xl p-5"
          >
            <p
              id="save-palette-dialog-title"
              className="text-sm font-semibold text-foreground mb-1"
            >
              Save a complete theme copy
            </p>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              Saves colors, typography, destination, and output preferences in this browser. Diagram
              text stays separate.
            </p>
            <input
              type="text"
              aria-label="New theme name"
              value={savePaletteName}
              onChange={(e) => setSavePaletteName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleConfirmSave();
                else if (e.key === "Escape") setShowSaveDialog(false);
              }}
              placeholder="My Custom Theme"
              autoFocus
              className="w-full text-sm bg-background border border-border rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 mb-4"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="text-xs px-3 py-1.5 rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSave}
                disabled={!savePaletteName.trim()}
                className="text-xs px-3 py-1.5 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save theme copy
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

interface PaletteRowProps {
  palette: Palette;
  selected: boolean;
  customized: boolean;
  onSelect: () => void;
  swatchIndices: number[];
  onDelete?: () => void;
  extraTag?: string;
}

function PaletteRow({
  palette,
  selected,
  customized,
  onSelect,
  swatchIndices,
  onDelete,
  extraTag,
}: PaletteRowProps) {
  return (
    <div
      className={`group relative flex items-stretch rounded-md transition-all border ${
        selected ? "border-primary/60 bg-primary/8" : "border-transparent hover:bg-muted"
      }`}
    >
      <button
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`Select ${palette.name} palette${customized ? " (customized)" : ""}`}
        className={`flex-1 text-left px-2.5 py-2 text-xs font-medium ${
          selected ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5">
            {swatchIndices.map((i) => (
              <span
                key={i}
                className="w-3.5 h-3.5 rounded-full border border-black/10"
                style={{ backgroundColor: palette.colors[i]?.value ?? "#888" }}
              />
            ))}
          </div>
          <span className="flex-1 truncate">{palette.name}</span>
          {extraTag && (
            <span className="text-[9px] px-1 py-0.5 rounded bg-muted-foreground/15 text-muted-foreground font-semibold uppercase tracking-wide">
              {extraTag}
            </span>
          )}
          {customized && (
            <span className="text-[9px] text-accent-foreground font-normal">customized</span>
          )}
        </div>
      </button>
      {onDelete && (
        <button
          onClick={onDelete}
          aria-label={`Delete ${palette.name}`}
          className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 px-2 text-muted-foreground hover:text-destructive transition-all focus:opacity-100"
          title="Delete palette"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path
              fillRule="evenodd"
              d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
