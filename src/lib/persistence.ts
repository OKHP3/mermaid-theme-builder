import type { Palette, ThemeColor } from "./palettes";
import type { TypographySettings } from "./typography";
import type { MyThemeSlot } from "./my-theme-slots";

export const PERSISTENCE_SCHEMA_VERSION = 1;
const STORAGE_KEY = "mtb.state.v1";

export type PersistedOutputFormat = "init-directive" | "frontmatter";

export function resolvePersistedOutputFormat(
  storedFormat: unknown,
  storedOverride: unknown,
  recommendedFormat: PersistedOutputFormat
): { outputFormat: PersistedOutputFormat; outputFormatOverridden: boolean } {
  const isValidFormat = storedFormat === "init-directive" || storedFormat === "frontmatter";
  const outputFormat = isValidFormat ? storedFormat : recommendedFormat;

  return {
    outputFormat,
    outputFormatOverridden:
      isValidFormat && storedOverride === true && outputFormat !== recommendedFormat,
  };
}

/**
 * Dedicated key that is written *immediately* (outside the save-effect cycle)
 * when the user completes or skips the first-use route selector.  Using a
 * separate key avoids a timing race where the save effect might write the main
 * state blob with `firstVisitComplete: true` before the hydration effect has
 * had a chance to flip the React state to `false`.
 */
const FIRST_VISIT_KEY = "mtb.firstVisit";

/**
 * Returns `true` when the user has already completed (or skipped) the
 * first-use route selector.  Treats storage errors as "returning user" so a
 * broken storage never traps a user on the splash screen forever.
 */
export function hasCompletedFirstVisit(): boolean {
  try {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(FIRST_VISIT_KEY) === "true";
  } catch {
    return true;
  }
}

/**
 * Writes the first-visit completion flag synchronously so it is available on
 * the *next* page load without waiting for the auto-save effect to flush the
 * full state blob.
 */
export function markFirstVisitComplete(): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(FIRST_VISIT_KEY, "true");
    }
  } catch {
    // Storage unavailable — ignore; the selector will simply re-appear.
  }
}

export interface PersistedState {
  schemaVersion: number;
  selectedPaletteId: string;
  customColors: Record<string, ThemeColor[]>;
  includeMetaComments: boolean;
  includeBadge: boolean;
  customThemeName: string;
  inputCode: string;
  userPalettes: Palette[];
  recentPaletteIds?: string[];
  look?: string;
  fontSize?: string;
  typography?: TypographySettings;
  rendererTarget?: string;
  /** True after renderer guidance is dismissed or a renderer is selected. */
  rendererTargetHintDismissed?: boolean;
  previewMode?: string;
  lastExampleType?: Record<string, "flowchart" | "sequence">;
  lastSelectedExampleId?: string;
  myThemeSlots?: MyThemeSlot[];
  activeMyThemeSlotId?: string | null;
  /** Persisted output format preference: "init-directive" or "frontmatter". */
  outputFormat?: string;
  /** True when the output format was explicitly chosen instead of recommended. */
  outputFormatOverridden?: boolean;
  /** Persisted global classDef stroke-width override in pixels. */
  strokeWidth?: number;
  /** Persisted advanced Mermaid config overrides (htmlLabels, deterministicIds, seed). */
  advancedMermaidConfig?: {
    htmlLabels?: boolean;
    deterministicIds?: boolean;
    deterministicIDSeed?: string;
  };
  /**
   * True once the user has dismissed the first-use route selector.
   * Absent → treat as a new user (show the selector).
   * Written as `true` on first route selection; never written as `false`.
   */
  firstVisitComplete?: boolean;
  /** The last active tab; restored on returning visits. */
  activeTab?: string;
}

export const DEFAULT_PERSISTED_STATE: Omit<PersistedState, "selectedPaletteId" | "inputCode"> = {
  schemaVersion: PERSISTENCE_SCHEMA_VERSION,
  customColors: {},
  includeMetaComments: true,
  includeBadge: false,
  customThemeName: "",
  userPalettes: [],
  recentPaletteIds: [],
};

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    if (!window.localStorage) return null;
    // Probe access (private mode can throw).
    const k = "__mtb_probe__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadPersistedState(): Partial<PersistedState> | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    if (typeof parsed.schemaVersion !== "number") return null;
    if (parsed.schemaVersion > PERSISTENCE_SCHEMA_VERSION) {
      // Newer schema we don't understand — bail out gracefully.
      console.warn("[mtb] persisted state has newer schema; ignoring");
      return null;
    }
    return parsed as Partial<PersistedState>;
  } catch (err) {
    console.warn("[mtb] failed to load persisted state", err);
    return null;
  }
}

export function savePersistedState(state: PersistedState): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("[mtb] failed to persist state", err);
  }
}

export function clearPersistedState(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(PREVIEW_MODE_KEY);
    storage.removeItem(EXPORT_PREVIEW_OPEN_KEY);
    // Also clear the first-visit flag so the route selector re-appears on the
    // next page load — "clear all settings" means a full factory reset.
    storage.removeItem(FIRST_VISIT_KEY);
  } catch (err) {
    console.warn("[mtb] failed to clear persisted state", err);
  }
}

// ───────────────────────── shareable URL ─────────────────────────

export const SHAREABLE_THEME_PARAM = "theme" as const;
/** Far above a full palette, which takes about 1,000 characters. */
const MAX_SHARE_TOKEN_LENGTH = 32_000;

export interface ShareablePayload {
  v: number;
  paletteName?: string;
  paletteId?: string;
  themeVariables: Record<string, string>;
  customThemeName?: string;
  /** v2+ only: Mermaid look variant. */
  look?: string;
  /** v2+ only: renderer target ID. */
  rendererTarget?: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const b64 =
    typeof btoa !== "undefined" ? btoa(binary) : Buffer.from(binary, "binary").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const binary =
    typeof atob !== "undefined" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function encodeShareableTheme(payload: ShareablePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeShareableTheme(token: string): ShareablePayload | null {
  if (token.length > MAX_SHARE_TOKEN_LENGTH) return null;
  try {
    const bytes = base64UrlToBytes(token);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null) return null;
    if (typeof parsed.v !== "number") return null;
    if (typeof parsed.themeVariables !== "object" || parsed.themeVariables === null) return null;
    // Sanitize themeVariables to a strict Record<string, string>
    const cleanVars: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.themeVariables as Record<string, unknown>)) {
      if (typeof k === "string" && typeof v === "string") cleanVars[k] = v;
    }
    const out: ShareablePayload = {
      v: parsed.v,
      themeVariables: cleanVars,
      paletteName: typeof parsed.paletteName === "string" ? parsed.paletteName : undefined,
      paletteId: typeof parsed.paletteId === "string" ? parsed.paletteId : undefined,
      customThemeName:
        typeof parsed.customThemeName === "string" ? parsed.customThemeName : undefined,
      // v2 fields — preserved as-is; the caller is responsible for applying them
      look: typeof parsed.look === "string" ? parsed.look : undefined,
      rendererTarget: typeof parsed.rendererTarget === "string" ? parsed.rendererTarget : undefined,
    };
    return out;
  } catch (err) {
    console.warn("[mtb] failed to decode share token", err);
    return null;
  }
}

/**
 * Read the palette share token from the current URL.
 * Returns null when the parameter is absent or cannot be decoded.
 */
export function readShareToken(): ShareablePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const url = new URL(window.location.href);
    const token = url.searchParams.get(SHAREABLE_THEME_PARAM);
    if (!token) return null;
    return decodeShareableTheme(token);
  } catch {
    return null;
  }
}

/** Return true when the palette share parameter is present, even if malformed. */
export function hasShareToken(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URL(window.location.href).searchParams.has(SHAREABLE_THEME_PARAM);
  } catch {
    return false;
  }
}

/**
 * Remove the palette share parameter from the URL using history.replaceState
 * so the link is not re-imported on page refresh.
 */
export function clearShareToken(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(SHAREABLE_THEME_PARAM)) return;
    url.searchParams.delete(SHAREABLE_THEME_PARAM);
    window.history.replaceState({}, "", url.toString());
  } catch {
    // ignore — replaceState is best-effort
  }
}

export function paletteToShareablePayload(
  palette: Palette,
  customThemeName: string,
  opts?: { look?: string; rendererTarget?: string }
): ShareablePayload {
  const themeVariables: Record<string, string> = {};
  for (const c of palette.colors) themeVariables[c.key] = c.value;
  const hasExtras = (opts?.look && opts.look !== "classic") || opts?.rendererTarget;
  return {
    v: hasExtras ? 2 : 1,
    paletteId: palette.id,
    paletteName: palette.name,
    themeVariables,
    customThemeName: customThemeName || undefined,
    look: hasExtras && opts?.look && opts.look !== "classic" ? opts.look : undefined,
    rendererTarget: opts?.rendererTarget || undefined,
  };
}

// ---------------------------------------------------------------------------
// ClassBrowser preview-mode persistence
// ---------------------------------------------------------------------------

export const PREVIEW_MODE_KEY = "mtb.classBrowser.previewMode";

// ---------------------------------------------------------------------------
// Export-preview panel open/closed persistence
// ---------------------------------------------------------------------------

/** localStorage key for the export preview panel's collapsed state. */
export const EXPORT_PREVIEW_OPEN_KEY = "mtb.exportPreview.open";

/**
 * Returns `true` when the user last left the export preview panel open.
 * Defaults to `false` so new users don't see it until they toggle it.
 */
export function loadExportPreviewOpen(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(EXPORT_PREVIEW_OPEN_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Persists whether the export preview panel is open.
 * Writes `"true"` when open; removes the key when closed (keeps storage clean).
 */
export function saveExportPreviewOpen(open: boolean): void {
  try {
    if (typeof window === "undefined") return;
    if (open) {
      window.localStorage.setItem(EXPORT_PREVIEW_OPEN_KEY, "true");
    } else {
      window.localStorage.removeItem(EXPORT_PREVIEW_OPEN_KEY);
    }
  } catch {
    // Storage unavailable — ignore.
  }
}

export function loadStoredPreviewMode(): "all" | "used" | null {
  try {
    if (typeof window === "undefined") return null;
    const v = window.localStorage.getItem(PREVIEW_MODE_KEY);
    if (v === "all" || v === "used") return v;
    return null;
  } catch {
    return null;
  }
}

export function saveStoredPreviewMode(mode: "all" | "used"): void {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(PREVIEW_MODE_KEY, mode);
  } catch {
    // storage unavailable — ignore
  }
}
