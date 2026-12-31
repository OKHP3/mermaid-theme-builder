import { readDiagramSource } from "./author-settings";
import { removeThemeSettings } from "./earlier-export";
import { generateThemedCode, type ExportOptions } from "./theme-engine";

function themeOf(code: string): string | null {
  const { config, replaced, unreadable } = readDiagramSource(code).settings;
  return unreadable ? null : JSON.stringify([config, replaced]);
}

/**
 * The code to draw when someone edited the export by hand.
 *
 * The export is written for its destination, but an image is drawn here by Mermaid 13. While the
 * theme settings are untouched, they are written again for that version and the badge is left out,
 * as for an unedited image. Edited settings are drawn as they were written.
 */
export function editedImageCode(edited: string, exported: string, options: ExportOptions): string {
  const theme = themeOf(edited);
  if (theme === null || theme !== themeOf(exported)) return edited;
  return generateThemedCode(removeThemeSettings(edited), {
    ...options,
    configTarget: "mermaid-13",
    includeBadge: false,
  });
}
