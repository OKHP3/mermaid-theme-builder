import coverage from "@/data/color-coverage.json";
import type { DiagramFamily } from "@/data/mermaid-capabilities";
import { KNOWN_COLOR_KEYS } from "./palettes";

const families: Partial<Record<DiagramFamily, string[]>> = coverage.families;

export const MEASURED_MERMAID_VERSION: string = coverage.mermaid;
export const COLOR_KEYS: readonly string[] = [...KNOWN_COLOR_KEYS].filter(
  (key) => key !== "fontFamily"
);
export const MEASURED_FAMILIES = Object.keys(families) as DiagramFamily[];

export function familiesUsing(key: string): DiagramFamily[] {
  return MEASURED_FAMILIES.filter((family) => families[family]?.includes(key));
}

/** Null when the family or the key was not measured. */
export function familyUses(family: DiagramFamily, key: string): boolean | null {
  const used = families[family];
  return used && COLOR_KEYS.includes(key) ? used.includes(key) : null;
}
