/**
 * The prompt scaffold: instructions that make an AI assistant write diagrams in a theme.
 *
 * What it says about a diagram type comes from the capability registry and the syntax guides, and
 * the example is a themed export of the guide's sample, so none of it can drift from what Mermaid
 * draws.
 */

import {
  DIAGRAM_CAPABILITIES,
  type DiagramCapability,
  type DiagramFamily,
} from "../data/mermaid-capabilities";
import { SYNTAX_GUIDES, type SyntaxGuide } from "../data/syntax-guides";
import {
  buildRendererHeaderComment,
  getRendererById,
  rendererToScaffoldSection,
} from "../data/renderer-parity";
import { RENAMED_CLASSES, RETIRED_CLASSES } from "./class-renames";
import {
  CONTRAST_AA_NORMAL,
  adjustForContrast,
  contrastRatioOf,
  parseColor,
  readableInk,
} from "./contrast";
import { declareForOlderMermaid } from "./detector";
import { sankeyColors } from "./family-theming";
import { COLOR_LABELS, type Palette } from "./palettes";
import {
  buildClassDefString,
  exportSettings,
  generateThemedCode,
  getClassDefs,
  resolveMermaidConfigTarget,
  sanitizeFenceContent,
  sanitizeMdCode,
  sanitizeMdText,
  sanitizeSourceUrl,
  styleColor,
  toFrontmatter,
  toInitDirective,
  TOOL_URL,
  type ClassDef,
  type ExportOptions,
} from "./theme-engine";
import { typographyToScaffoldSection, type TypographySettings } from "./typography";

export type ScaffoldFormat = "formatA" | "formatB" | "both";

/** Text that starts its own line. A marker there would open a code block, heading, list or rule. */
function mdParagraph(text: string): string {
  return sanitizeMdText(text)
    .trimStart()
    .replace(/^(?=[`~#+*=|_-])/, "\\")
    .replace(/^(\d+)(?=\.)/, "$1\\");
}

const RULER = "═".repeat(67);
const partHeader = (...lines: string[]) =>
  ["", RULER, ...lines, RULER, ""]
    .filter(Boolean)
    .map((line) => `<!-- ${line.padEnd(RULER.length)} -->`)
    .join("\n");

function getBrandGuidance(palette: Palette): string {
  if (!palette.isBrandPreset) return "";

  const guidanceMap: Record<string, string> = {
    "overkill-hill": `
## Brand Guidance: OverKill Hill P³

Use this theme for:
- Technical architecture diagrams
- Systems design and infrastructure maps
- AI tooling and orchestration flows
- Strategy and executive-facing presentations
- Anything that needs to look precise, structured, and serious

Do NOT use this theme for:
- Consumer-facing or casual content
- Playful or lightweight explainers`,

    askjamie: `
## Brand Guidance: AskJamie

Use this theme for:
- Support flows and helpdesk processes
- Step-by-step user guidance diagrams
- AI assistant conversation flows
- Explainer diagrams for non-technical users
- Onboarding and "how it works" content

Do NOT use this theme for:
- Deep technical architecture (use OverKill Hill P³ instead)
- Executive strategy decks`,

    "glee-fully": `
## Brand Guidance: Glee-fully

Use this theme for:
- Personal productivity and life-organization diagrams
- Family-friendly and consumer-facing content
- Approachable process explainers
- Warm, non-intimidating workflow diagrams

Do NOT use this theme for:
- Technical or enterprise-facing content (use OverKill Hill P³ or a utility theme instead)`,
  };

  return guidanceMap[palette.id] ?? "";
}

/** The theme's classes as Mermaid lines. A font size is only written when it is not Mermaid's. */
function buildClassDefLibrary(
  classDefs: ClassDef[],
  typography?: TypographySettings,
  strokeWidth?: number
): string[] {
  const nodeFontSize = typography?.nodeLabel.fontSize ?? 16;
  const fontSizeRule = nodeFontSize === 16 ? "" : `font-size:${nodeFontSize}px`;
  const strokeWidthRule = strokeWidth === undefined ? undefined : `stroke-width:${strokeWidth}px`;
  return classDefs.map((def) => buildClassDefString(def, fontSizeRule, strokeWidthRule));
}

function blend(under: string, over: string, opacity: number): string {
  const a = parseColor(under);
  const b = parseColor(over);
  if (!a || !b) return over;
  const channel = (from: number, to: number) =>
    Math.round(from + (to - from) * opacity)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
}

/**
 * The first ink that can be read on `fill`. A dimmed element blends toward what is behind it,
 * so its ink has to pass after the blend.
 */
function inkOn(fill: string, inks: string[], opacity: number): string {
  if (opacity === 1) return readableInk(fill, inks);
  const dimmed = (ink: string) => blend(fill, ink, opacity);
  const passing = [...inks, "#000000", "#ffffff"].find(
    (ink) => (contrastRatioOf(dimmed(ink), fill) ?? 0) >= CONTRAST_AA_NORMAL
  );
  return passing ?? readableInk(fill, inks);
}

/** Six levels of emphasis for flowchart subgraphs. */
function buildSubgraphTiers(palette: Palette): string {
  const c = (key: string, fallback: string) => styleColor(palette, key, fallback);

  const primary = c("primaryColor", "#111827");
  const secondary = c("secondaryColor", "#1f2937");
  const tertiary = c("tertiaryColor", "#374151");
  const clusterBkg = c("clusterBkg", "#111827");
  const background = c("background", "#ffffff");
  const lineColor = c("lineColor", "#888888");
  const primaryBorder = c("primaryBorderColor", "#888888");
  const titleColor = c("titleColor", "#e0e0e0");
  const primaryText = c("primaryTextColor", "#f0f0f0");
  const ink = (fill: string, preferred = titleColor, opacity = 1) =>
    inkOn(fill, [preferred, titleColor, primaryText, background], opacity);

  return `    %% Tier 1: the main system boundary
    style SubgraphName fill:${primary},stroke:${primaryBorder},color:${ink(primary)}

    %% Tier 2: a secondary system or a group of services
    style SubgraphName fill:${secondary},stroke:${lineColor},color:${ink(secondary)}

    %% Tier 3: a supporting group
    style SubgraphName fill:${tertiary},stroke:${lineColor},color:${ink(tertiary)}

    %% Tier 4: an infrastructure boundary
    style SubgraphName fill:${clusterBkg},stroke:${lineColor},color:${ink(clusterBkg)},stroke-dasharray:5

    %% Tier 5: an external system
    style SubgraphName fill:${background},stroke:${lineColor},color:${ink(background, primary, 0.7)},stroke-dasharray:8,opacity:0.7

    %% Tier 6: a note, without a fill
    style SubgraphName fill:transparent,stroke:${lineColor},color:${adjustForContrast(titleColor, background)},stroke-dasharray:2`;
}

/** What to say about one diagram type. An unknown type gets the flowchart, the most general. */
function describeFamily(family: DiagramFamily): {
  capability: DiagramCapability;
  guide: SyntaxGuide;
} {
  const guides: Partial<Record<DiagramFamily, SyntaxGuide>> = SYNTAX_GUIDES;
  const id = guides[family] ? family : "flowchart";
  return { capability: DIAGRAM_CAPABILITIES.find((entry) => entry.id === id)!, guide: guides[id]! };
}

const numbered = (rules: string[]) => rules.map((rule, i) => `${i + 1}. ${rule}`).join("\n");

export function generatePromptScaffoldWithFormat(
  palette: Palette,
  options: ExportOptions,
  format: ScaffoldFormat
): string {
  const { capability, guide } = describeFamily(options.diagramFamily);
  const family = capability.id;
  const { displayName } = capability;
  const target = resolveMermaidConfigTarget(options);
  const isNative = target === "mermaid-13";
  const customName = options.customThemeName?.trim();
  const themeName = sanitizeMdText(customName || palette.name);
  const themeLabel = sanitizeMdText(
    customName ? `Custom — based on ${palette.name}` : palette.name
  );
  const paletteId = sanitizeMdCode(palette.id);
  const color = (key: string, fallback = "n/a") =>
    sanitizeMdCode(palette.colors.find((c) => c.key === key)?.value ?? fallback);
  const font = color("fontFamily", "system-ui, sans-serif");

  // ── Theme directive ────────────────────────────────────────────────────────
  const settings = exportSettings({ ...options, advancedMermaidConfig: undefined }, target);
  const renderer = options.rendererTarget ? getRendererById(options.rendererTarget) : undefined;
  const themeCaveat =
    renderer?.themeVariableSupport === "partial"
      ? `\n\n> **Partial theme support on ${renderer.shortName}:** some color tokens may be ignored. Check the diagram there before you publish it.`
      : "";
  const frontmatterCaveat = renderer?.overridesFrontmatterTheme
    ? `\n\n> **Not advised on ${renderer.shortName}:** it replaces some colors of a theme in front matter with its own. Use the \`%%{init}%%\` directive there.`
    : themeCaveat;
  const directiveCaveat =
    renderer?.initDirectiveSupport === "none"
      ? `\n\n> **Not supported on ${renderer.shortName}:** this destination does not read the \`%%{init}%%\` directive. Use YAML front matter there.`
      : renderer?.initDirectiveSupport === "partial"
        ? `\n\n> **Partial support on ${renderer.shortName}:** the \`%%{init}%%\` directive is read, but some color tokens may be ignored. Check the diagram there before you publish it.`
        : themeCaveat;
  const blocks = {
    formatA: {
      name: "Format A (`%%{init}%%` directive)",
      use: isNative
        ? "Use the `%%{init}%%` directive (Format A) if your Mermaid 13 renderer expects a directive."
        : "Use the `%%{init}%%` directive (Format A) for destinations such as Microsoft Loop and Notion. Support varies by host.",
      code: toInitDirective(settings, renderer?.maxLineLength),
      caveat: directiveCaveat,
    },
    formatB: {
      name: "Format B (YAML frontmatter)",
      use: isNative
        ? "Use YAML frontmatter (Format B), the preferred format for Mermaid 13."
        : "Use YAML frontmatter (Format B) on Mermaid v10.5+ hosts that accept it.",
      code: toFrontmatter(settings),
      caveat: frontmatterCaveat,
    },
  };
  const directiveBlock = ({ use, code, caveat }: (typeof blocks)["formatA"]) =>
    `${use}\n\n\`\`\`\n${code}\n\`\`\`${caveat}`;
  const handDrawnNote =
    isNative && options.look === "handDrawn"
      ? "Hand-Drawn requires the host to register Mermaid's hand-drawn plugin.\n\n"
      : "";
  const directiveSection =
    format === "both"
      ? `Choose one format based on your renderer. Use one config block per diagram.\n\n${handDrawnNote}${[
          blocks.formatA,
          blocks.formatB,
        ]
          .map((block) => `### ${block.name}\n\n${directiveBlock(block)}`)
          .join("\n\n")}`
      : `${handDrawnNote}${directiveBlock(blocks[format])}`;
  const directiveName = {
    formatA: "the `%%{init}%%` theme directive",
    formatB: "the YAML frontmatter theme directive",
    both: "the theme directive (Format A or Format B above)",
  }[format];

  // ── Example ────────────────────────────────────────────────────────────────
  const metadata = `%% Theme: ${sanitizeFenceContent(themeName)}
%% Theme ID: ${sanitizeFenceContent(palette.id)}
%% Tool: ${TOOL_URL}`;
  const example = (extraLines: string[] = []) =>
    generateThemedCode([metadata, guide.sample, ...extraLines].join("\n"), {
      ...options,
      advancedMermaidConfig: undefined,
      diagramFamily: family,
      outputFormat: format === "formatB" ? "frontmatter" : "init-directive",
      includeMetaComments: false,
      includeBadge: false,
    });

  // ── Classes ────────────────────────────────────────────────────────────────
  const classUse = renderer?.classDefSupport === "none" ? undefined : guide.classUse;
  const classDefs = getClassDefs(palette, family);
  const library = buildClassDefLibrary(classDefs, options.typography, options.strokeWidth);
  const codeList = (names: readonly string[]) => names.map((name) => `\`${name}\``).join(", ");
  const renames = Object.entries(RENAMED_CLASSES)
    .map(([from, to]) => `\`${from}\` is now \`${to}\``)
    .join(", ");
  const classCaveat =
    renderer?.classDefSupport === "partial"
      ? `> **Partial support on ${renderer.shortName}:** classes may not show there. Check the diagram before you rely on them.\n\n`
      : "";
  const classSection = classUse
    ? `## Class library

${classCaveat}These classes are the only colors to give to single items. The last line shows how to apply one.

\`\`\`mermaid
${example([...library.map((line) => `  ${line}`), family === "treemap" ? classUse : `  ${classUse}`])}
\`\`\`

| Class | Use for |
|-------|---------|
${classDefs.map(({ name, description }) => `| \`${name}\` | ${description} |`).join("\n")}

**Older diagrams:** ${renames}. If a diagram has its own \`classDef\` lines for ${codeList(RETIRED_CLASSES)}, keep them. If it uses one of these names without a \`classDef\` line, pick a class from the table by what the item is.

---

`
    : "";
  const subgraphSection =
    family === "flowchart"
      ? `## Subgraph tiers

Give each subgraph one of these styles. Replace \`SubgraphName\` with its id.

\`\`\`
${buildSubgraphTiers(palette)}
\`\`\`

---

`
      : "";

  // ── Rules ──────────────────────────────────────────────────────────────────
  const [declaration] = (isNative ? guide.sample : declareForOlderMermaid(guide.sample)).split(
    "\n"
  );
  const keyword = declaration.split(" ")[0];
  const nodeColors = Object.values(
    sankeyColors(palette, ["a", "b", "c", "d", "e", "f", "g", "h"]).nodeColors
  );
  const rules = [
    `ALWAYS start the diagram with ${directiveName}.`,
    "Put the metadata comments right after the theme directive.",
    `Use \`${keyword}\` as the diagram type.`,
    ...guide.rules,
    ...(family === "sankey"
      ? [
          `Name every node in \`sankey.nodeColors\` in the theme directive. Take these colors in order: ${nodeColors.map((value) => `\`${sanitizeMdCode(value)}\``).join(", ")}.`,
        ]
      : []),
    classUse
      ? `Color single items only with the classes above, as in \`${classUse.trim()}\`.`
      : renderer?.classDefSupport === "none" && guide.classUse
        ? `Do NOT use \`classDef\` or \`:::className\`. ${renderer.shortName} does not support classes.`
        : `Do NOT use \`classDef\` or \`:::className\`. The theme directive colors a ${displayName}.`,
    "Do NOT add inline `fill:`, `stroke:` or `color:` values.",
    "Do NOT change any color value. Copy each one exactly.",
    "If the diagram type changes, keep this theme directive and say that a new scaffold would hold the colors for that type.",
  ];
  const updateRules = [
    `Restore ${directiveName.replace(" (Format A or Format B above)", "")} at the very top${format === "both" ? ", in the format it had" : ""}.`,
    "Restore the metadata comments right after the directive.",
    classUse
      ? "Apply the classes from the class library again. Do not add inline fill, stroke or color values."
      : `Remove any classDef lines. A ${displayName} gets its colors from the theme directive.`,
    "Do not change any logic, label or relation.",
    'Write out the complete diagram. Do not shorten it or use "..." in place of a part.',
  ];
  const sourceUrl = palette.sourceUrls?.[0] ? sanitizeSourceUrl(palette.sourceUrls[0]) : null;
  const colorLines = palette.colors
    .filter((c) => !["fontFamily", "edgeLabelBackground"].includes(c.key))
    .map(
      (c) => `- ${COLOR_LABELS[c.key] ?? sanitizeMdText(c.label)}: \`${sanitizeMdCode(c.value)}\``
    )
    .join("\n");
  const optionalSection = (text: string) => (text ? `${text}\n\n---\n\n` : "");

  return `# Mermaid Diagram Prompt Scaffold: ${themeName}

**Theme:** ${themeLabel}  
**Theme ID:** \`${paletteId}\`  
**Version:** ${sanitizeMdText(palette.version)}  
**Tool:** [Mermaid Theme Builder](${TOOL_URL})${sourceUrl ? `\n**Source:** <${sourceUrl}>` : ""}

${options.rendererTarget ? `${buildRendererHeaderComment(options.rendererTarget)}\n` : ""}---

${partHeader("PART 1: THREAD OPENER", "Paste this whole part as your first message in a new AI thread.")}

## Instructions for AI

When you write a ${displayName}, apply this visual theme exactly. Do not invent colors, do not add CSS, and do not change the theme directive.
${getBrandGuidance(palette)}

---

## Required: Theme directive

${directiveSection}

---

## Required: Metadata comments

Add these lines right after the theme directive:

\`\`\`
${metadata}
\`\`\`

---

${classSection}${subgraphSection}## Theme: ${themeName}

${mdParagraph(palette.description ?? "")}
${palette.themeIntent ? `\n**Intended use:** ${sanitizeMdText(palette.themeIntent)}\n` : ""}
**What takes the theme:** ${capability.notes}

### Color reference

${colorLines}

### Font

\`${font}\`

---

${optionalSection(options.typography ? typographyToScaffoldSection(options.typography) : "")}${optionalSection(options.rendererTarget ? rendererToScaffoldSection(options.rendererTarget, options.look, options.hostVersion) : "")}## Rules

${numbered(rules)}

---

## Example

\`\`\`mermaid
${example()}
\`\`\`

---

${partHeader("PART 2: UPDATE PROMPT", "Paste this when the diagram has lost its styling.")}

## Update Prompt

The diagram above has drifted from its theme. Write it again in full with these corrections:

${numbered(updateRules)}

Theme reference:

- Theme: **${themeName}** (\`${paletteId}\`)
- Primary node color: \`${color("primaryColor")}\`
- Border color: \`${color("primaryBorderColor")}\`
- Accent and line color: \`${color("lineColor")}\`
- Font: \`${font}\`

---

${partHeader("PART 3: REPAIR PROMPT", "Paste this when Mermaid reports an error. Add the error text.")}

## Repair Prompt

The diagram below fails with this error:

\`\`\`
[PASTE ERROR HERE]
\`\`\`

Repair it so that it renders:

${numbered([
  "Fix only what causes the error.",
  `Do NOT change the theme directive, the metadata comments${classUse ? ", the classDef lines" : ""} or any color value.`,
  "Do NOT change the logic of the diagram unless the structure itself causes the error.",
  "Write out the complete diagram.",
])}

If this diagram type does not support a feature, say so and propose the smallest change that keeps the intent.

---

*Generated by [Mermaid Theme Builder](${TOOL_URL}). Part 1 sets the theme, Part 2 restores it, and Part 3 repairs errors.*
`;
}

/** The scaffold with both directive formats. */
export function generatePromptScaffold(palette: Palette, options: ExportOptions): string {
  return generatePromptScaffoldWithFormat(palette, options, "both");
}
