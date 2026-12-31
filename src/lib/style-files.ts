import {
  frontmatterEnd,
  isSettingMap,
  readDiagramSource,
  settingsToYaml,
  settingToJson,
} from "./author-settings";
import { styleStatements } from "./class-def-edits";
import { bpmnPluginNote, bpmnPluginWord } from "./bpmn-plugin";
import { detectDiagram } from "./detector";
import { readYamlEntry } from "./settings-reader";

type Kind = "config" | "init" | "classDef" | "style" | "linkStyle";
interface Section {
  kind: Kind;
  /** Position in the content file, in UTF-16 code units. */
  at: number;
  /** Length of non-style settings retained in the content file. */
  retained: number;
  text: string;
}
export interface StyleFile {
  format: "mermaid-style/1";
  contentId: string;
  sections: Section[];
}

interface Cut {
  start: number;
  end: number;
  kind: Kind;
  keep: string;
}
const MAX_SIZE = 500_000;
const invalid = () =>
  new Error("This style file is invalid or contains changes outside the supported style rules.");
// An accidental edit check, not an authentication mechanism.
function contentId(content: string) {
  let stamp = 0;
  for (let i = 0; i < content.length; i++)
    stamp = (Math.imul(stamp, 31) + content.charCodeAt(i)) >>> 0;
  return content.length + "-" + stamp.toString(16);
}

// Preserve the original spelling in the style file. Keep layout and behavior in the
// content file too, so opening the .mmd by itself still uses the author's settings.
function headerCuts(code: string): Cut[] {
  const cuts: Cut[] = [];
  const start = code.startsWith("\uFEFF") ? 1 : 0;
  let at = start;
  const frontEnd = start + frontmatterEnd(code.slice(start));
  if (frontEnd > start) {
    const lines = code.slice(start, frontEnd).split("\n");
    const row = lines.findIndex((line) => /^(["']?)config\1\s*:(?=\s|$)/.test(line));
    if (row >= 0) {
      const { end, value } = readYamlEntry(
        lines.map((line) => line.replace(/\r$/, "")),
        row
      );
      if (isSettingMap(value)) {
        const begin = start + lines.slice(0, row).join("\n").length + 1;
        const finish = start + lines.slice(0, end).join("\n").length + 1;
        const original = code.slice(begin, finish);
        const { settings } = readDiagramSource("---\n" + original + "---\nflowchart LR");
        if (!settings.unreadable && Object.keys(settings.replaced).length) {
          const newline = original.endsWith("\r\n") ? "\r\n" : "\n";
          const keep = Object.keys(settings.config).length
            ? ["config:", ...settingsToYaml(settings.config, 2)].join(newline) + newline
            : "config: {}" + newline;
          cuts.push({ kind: "config", start: begin, end: finish, keep });
        }
      }
    }
    at = frontEnd;
  }
  const leading = /[ \t]*(?:%%(?!\{)[^\r\n]*)?\r?\n/y;
  const init = /[ \t]*%%\{\s*init(?:ialize)?\s*:(?:(?!\}%%)[\s\S])*\}%%[ \t]*\r?\n/y;
  while (at < code.length) {
    leading.lastIndex = at;
    if (leading.test(code)) {
      at = leading.lastIndex;
      continue;
    }
    init.lastIndex = at;
    const match = init.exec(code);
    if (!match) break;
    const { settings } = readDiagramSource(match[0] + "flowchart LR");
    if (!settings.unreadable && Object.keys(settings.replaced).length) {
      const newline = match[0].endsWith("\r\n") ? "\r\n" : "\n";
      const keep = Object.keys(settings.config).length
        ? "%%{init: " + settingToJson(settings.config) + "}%%" + newline
        : "";
      cuts.push({ kind: "init", start: at, end: init.lastIndex, keep });
    }
    at = init.lastIndex;
  }
  return cuts;
}

function ruleCuts(code: string): Cut[] {
  const cuts: Cut[] = [];
  for (const statement of styleStatements(code)) {
    const { start, end, kind } = statement;
    const line = code.lastIndexOf("\n", start - 1) + 1;
    if (!/^[\t ]*$/.test(code.slice(line, start))) continue;
    const tail = /;?[\t ]*(?:\r?\n|$)/y;
    tail.lastIndex = end;
    if (!tail.test(code)) continue;
    const rule = code.slice(start, end);
    // Never move a compound statement, free-form caption or inline directive.
    if (
      /[\r\n;<>]|%%|--[->]|==[=>]|-\.-/.test(rule) ||
      !/^(?:classDef|style|linkStyle)[ \t]+[\w,-]+[ \t]+[a-zA-Z-]+\s*[:=]/.test(rule)
    )
      continue;
    cuts.push({ start: line, end: tail.lastIndex, kind, keep: "" });
  }
  return cuts;
}

export function separateStyle(source: string) {
  const sections: Section[] = [];
  const unchanged = (note: string) => ({
    content: source,
    style: { format: "mermaid-style/1", contentId: contentId(source), sections: [] } as StyleFile,
    note,
  });
  if (source.length > MAX_SIZE)
    return unchanged("This diagram exceeds the 500,000 character limit.");
  if (/^[ \t]*(?:```|~~~)/m.test(source))
    return unchanged("Paste one Mermaid diagram without Markdown fences.");
  const word = bpmnPluginWord(source);
  if (word) return unchanged(bpmnPluginNote(word));
  const { family } = detectDiagram(source);
  if (family === "unknown") return unchanged("Use a recognized Mermaid diagram.");
  if (readDiagramSource(source).settings.unreadable)
    return unchanged("Check the original settings first. Your diagram is unchanged.");
  let cuts: Cut[];
  try {
    cuts = headerCuts(source);
  } catch {
    return unchanged("The original header could not be separated safely.");
  }
  if (family === "flowchart") cuts.push(...ruleCuts(source));
  if (!cuts.length)
    return unchanged(
      "No supported styles to separate. Try a leading theme or a standalone flowchart style rule."
    );
  let at = 0;
  let content = "";
  for (const cut of cuts) {
    if (cut.start < at) return unchanged("Overlapping style rules were left in the diagram.");
    content += source.slice(at, cut.start);
    sections.push({
      at: content.length,
      kind: cut.kind,
      retained: cut.keep.length,
      text: source.slice(cut.start, cut.end),
    });
    content += cut.keep;
    at = cut.end;
  }
  content += source.slice(at);
  const style: StyleFile = { format: "mermaid-style/1", contentId: contentId(content), sections };
  const note =
    /\b(?:classDef|linkStyle|style)\s+[\w,-]+\s+[\w-]+[:=]|%%\{\s*init|\bthemeVariables\s*:/m.test(
      content
    )
      ? "Some inline or compound styles may remain in the content file. Review it before reuse."
      : "";
  return { content, style, note };
}

/** Treat pasted style data as untrusted. Re-extract every section before allowing preview or export. */
export function restoreStyle(content: string, json: string): string {
  if (json.length > MAX_SIZE * 6 || content.length > MAX_SIZE) throw invalid();
  let file: StyleFile;
  try {
    file = JSON.parse(json);
  } catch {
    throw new Error("Paste the complete style JSON file.");
  }
  if (file?.format !== "mermaid-style/1" || !Array.isArray(file.sections) || !file.sections.length)
    throw invalid();
  if (file.contentId !== contentId(content))
    throw new Error(
      "These files do not match. Use the original content file so node and edge styles stay attached to the right diagram."
    );
  let at = 0;
  let output = "";
  for (const entry of file.sections) {
    if (
      !entry ||
      !Number.isSafeInteger(entry.at) ||
      entry.at < at ||
      !Number.isSafeInteger(entry.retained) ||
      entry.retained < 0 ||
      entry.at + entry.retained > content.length ||
      typeof entry.text !== "string"
    )
      throw invalid();
    output += content.slice(at, entry.at) + entry.text;
    at = entry.at + entry.retained;
  }
  output += content.slice(at);
  const checked = separateStyle(output);
  if (
    checked.content !== content ||
    checked.style.sections.length !== file.sections.length ||
    checked.style.sections.some(({ at, kind, text, retained }, i) => {
      const raw = file.sections[i];
      return raw.at !== at || raw.kind !== kind || raw.text !== text || raw.retained !== retained;
    })
  )
    throw invalid();
  return output;
}

// Restrict the visual editor to literal paint values. Keep selectors, labels, links
// and numerical line styles away from global text replacement.
const PAINT =
  /((?:^|[\s,{"'])(?:[\w-]*(?:color|background|bkg|border)|fill|stroke|text|background)["']?[ \t]*[:=][ \t]*["']?)(#[\da-f]{6}|#[\da-f]{3})(?=[ \t]*["',;}\r\n]|[ \t]*$)/gim;
export function styleColors(file: StyleFile): string[] {
  const colors = new Set<string>();
  for (const section of file.sections)
    for (const match of section.text.matchAll(PAINT)) colors.add(match[2]);
  return [...colors];
}
export function changeStyleColors(file: StyleFile, changes: Record<string, string>): StyleFile {
  if (!Object.values(changes).every((to) => /^#[\da-f]{6}$/i.test(to))) throw invalid();
  return {
    ...file,
    sections: file.sections.map((section) => ({
      ...section,
      text: section.text.replace(PAINT, (raw, prefix, color) =>
        Object.hasOwn(changes, color) ? prefix + changes[color] : raw
      ),
    })),
  };
}
