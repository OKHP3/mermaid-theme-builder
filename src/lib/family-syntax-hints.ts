import {
  DIAGRAM_CAPABILITIES,
  type ClassDefSupport,
  type DiagramFamily,
} from "@/data/mermaid-capabilities";
import { SYNTAX_GUIDES, type SyntaxGuide } from "@/data/syntax-guides";

export interface FamilySyntaxHint {
  name: string;
  sample: string;
  classDef: ClassDefSupport;
  notes: string;
}

export function getFamilySyntaxHint(family: DiagramFamily): FamilySyntaxHint | null {
  const capability = DIAGRAM_CAPABILITIES.find((entry) => entry.id === family);
  const guides: Partial<Record<DiagramFamily, SyntaxGuide>> = SYNTAX_GUIDES;
  const guide = guides[family];
  if (!capability || !guide) return null;
  const { displayName: name, classDef, notes } = capability;
  return { name, sample: guide.sample, classDef, notes };
}

const STORAGE_PREFIX = "mtb.hint-dismissed.";

function storageKey(family: DiagramFamily): string {
  return `${STORAGE_PREFIX}${family}`;
}

export function isHintDismissed(family: DiagramFamily): boolean {
  try {
    return window.localStorage.getItem(storageKey(family)) === "1";
  } catch {
    return false;
  }
}

export function dismissHint(family: DiagramFamily): void {
  try {
    window.localStorage.setItem(storageKey(family), "1");
  } catch {
    // Storage unavailable — dismissal is session-only
  }
}

export function clearAllDismissals(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage unavailable — nothing to clear
  }
}
