import coverage from "@/data/color-coverage.json" with { type: "json" };
import { getCapabilityById, type DiagramFamily } from "@/data/mermaid-capabilities";
import { KNOWN_COLOR_KEYS, type Palette } from "./palettes";

/** `all` was measured with a theme that sets every color, `core` with one that sets no text color. */
type Coverage = { all: string[]; core: string[] };

const families: Partial<Record<DiagramFamily, Coverage>> = coverage.families;

export const MEASURED_MERMAID_VERSION: string = coverage.mermaid;
export const COLOR_KEYS: readonly string[] = [...KNOWN_COLOR_KEYS].filter(
  (key) => key !== "fontFamily"
);
export const MEASURED_FAMILIES = Object.keys(families) as DiagramFamily[];

export function familiesUsing(key: string): DiagramFamily[] {
  return MEASURED_FAMILIES.filter((family) => familyUses(family, key));
}

/**
 * Null when the family or the key was not measured. Pass the theme for an exact answer: one that
 * sets `textColor` takes over text that `primaryTextColor` colors otherwise.
 */
export function familyUses(family: DiagramFamily, key: string, palette?: Palette): boolean | null {
  const measured = families[family];
  if (!measured || !COLOR_KEYS.includes(key)) return null;
  if (!palette) return measured.all.includes(key) || measured.core.includes(key);
  const setsText = palette.colors.some((color) => color.key === "textColor");
  return measured[setsText ? "all" : "core"].includes(key);
}

/** What to say next to a color that does nothing for the type on screen, or for any type. */
export function unusedNote(
  palette: Palette,
  key: string,
  family?: DiagramFamily
): string | undefined {
  if (COLOR_KEYS.includes(key) && familiesUsing(key).length === 0) {
    return "Not used by any diagram type";
  }
  if (!family || familyUses(family, key, palette) !== false) return undefined;
  return `Not used by ${getCapabilityById(family)?.displayName ?? family}`;
}
