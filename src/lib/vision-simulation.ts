/**
 * Color vision simulation for diagram previews.
 *
 * Each mode is an SVG color matrix applied to the preview as a CSS filter.
 * The matrices for protanopia, deuteranopia, and tritanopia are the full
 * severity matrices from Machado, Oliveira, and Fernandes (2009), "A
 * Physiologically-based Model for Simulation of Color Vision Deficiency."
 * They operate on linear RGB, which is the default color space for SVG
 * filter primitives.
 *
 * A simulation is an approximation for design review. It is not a diagnosis
 * and does not replace testing with people who have a color vision deficiency.
 *
 * The selected mode is shared by every preview on the page and lasts for the
 * session only. It is never stored, exported, or applied to downloads.
 */

import { useSyncExternalStore } from "react";

export type VisionMode = "normal" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

export interface VisionModeInfo {
  id: VisionMode;
  label: string;
  description: string;
  /** feColorMatrix values, 4 rows of 5. Absent for normal vision. */
  matrix?: string;
}

export const VISION_MODES: VisionModeInfo[] = [
  { id: "normal", label: "Typical vision", description: "No simulation." },
  {
    id: "protanopia",
    label: "Protanopia",
    description: "Red-blind. Reds darken and blend with greens.",
    matrix:
      "0.152286 1.052583 -0.204868 0 0 " +
      "0.114503 0.786281 0.099216 0 0 " +
      "-0.003882 -0.048116 1.051998 0 0 " +
      "0 0 0 1 0",
  },
  {
    id: "deuteranopia",
    label: "Deuteranopia",
    description: "Green-blind. The most common form. Reds and greens blend.",
    matrix:
      "0.367322 0.860646 -0.227968 0 0 " +
      "0.280085 0.672501 0.047413 0 0 " +
      "-0.011820 0.042940 0.968881 0 0 " +
      "0 0 0 1 0",
  },
  {
    id: "tritanopia",
    label: "Tritanopia",
    description: "Blue-blind. Blues and greens blend, yellows fade.",
    matrix:
      "1.255528 -0.076749 -0.178779 0 0 " +
      "-0.078411 0.930809 0.147602 0 0 " +
      "0.004733 0.691367 0.303900 0 0 " +
      "0 0 0 1 0",
  },
  {
    id: "achromatopsia",
    label: "No color",
    description: "Luminance only. Shows whether meaning survives without hue.",
    matrix:
      "0.2126 0.7152 0.0722 0 0 " +
      "0.2126 0.7152 0.0722 0 0 " +
      "0.2126 0.7152 0.0722 0 0 " +
      "0 0 0 1 0",
  },
];

export function visionModeInfo(mode: VisionMode): VisionModeInfo {
  return VISION_MODES.find((entry) => entry.id === mode) ?? VISION_MODES[0];
}

/** DOM id of the shared filter element for a mode. */
export function visionFilterId(mode: VisionMode): string {
  return `mtb-vision-${mode}`;
}

let current: VisionMode = "normal";
const listeners = new Set<() => void>();

export function getVisionMode(): VisionMode {
  return current;
}

export function setVisionMode(mode: VisionMode): void {
  if (mode === current) return;
  current = mode;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Session-wide vision mode shared by every preview. */
export function useVisionMode(): VisionMode {
  return useSyncExternalStore(subscribe, getVisionMode, getVisionMode);
}

/** Test helper: return to typical vision. */
export function resetVisionMode(): void {
  setVisionMode("normal");
}
