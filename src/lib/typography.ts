export interface TypographyTier {
  fontSize: number;
  fontFamily: string;
}

export interface TypographySettings {
  diagramTitle: TypographyTier;
  subgraphTitle: TypographyTier;
  nestedSubgraphTitle: TypographyTier;
  nodeLabel: TypographyTier;
  edgeLabel: TypographyTier;
}

export const DEFAULT_TYPOGRAPHY: TypographySettings = {
  diagramTitle: { fontSize: 20, fontFamily: "" },
  subgraphTitle: { fontSize: 16, fontFamily: "" },
  nestedSubgraphTitle: { fontSize: 14, fontFamily: "" },
  nodeLabel: { fontSize: 14, fontFamily: "" },
  edgeLabel: { fontSize: 12, fontFamily: "" },
};

export type TypographyTierKey = keyof TypographySettings;

export const TIER_META: Record<
  TypographyTierKey,
  { label: string; description: string; cssProp: string }
> = {
  diagramTitle: {
    label: "Diagram Title",
    description: "Flowchart title",
    cssProp: ".flowchartTitleText",
  },
  subgraphTitle: {
    label: "Subgraph Title",
    description: "Cluster headers, including nested clusters when rendered as siblings",
    cssProp: ".cluster-label",
  },
  nestedSubgraphTitle: {
    label: "Nested Subgraph",
    description: "Inner cluster headers when the renderer preserves nesting",
    // Mermaid 13 draws clusters as siblings with no depth marker.
    cssProp: ".cluster .cluster > .cluster-label",
  },
  nodeLabel: {
    label: "Node Label",
    description: "Text inside nodes and shapes",
    cssProp: ".node :is(.label, text)",
  },
  edgeLabel: {
    label: "Edge Label",
    description: "Text on edge connectors",
    cssProp: ".edgeLabels :is(.edgeLabel, .label, text)",
  },
};

export const TIER_ORDER: TypographyTierKey[] = [
  "diagramTitle",
  "subgraphTitle",
  "nestedSubgraphTitle",
  "nodeLabel",
  "edgeLabel",
];

export function enforceHierarchy(settings: TypographySettings): TypographySettings {
  const s = { ...settings };
  // subgraphTitle cannot exceed diagramTitle
  if (s.subgraphTitle.fontSize > s.diagramTitle.fontSize)
    s.subgraphTitle = { ...s.subgraphTitle, fontSize: s.diagramTitle.fontSize };
  // nestedSubgraphTitle cannot exceed subgraphTitle
  if (s.nestedSubgraphTitle.fontSize > s.subgraphTitle.fontSize)
    s.nestedSubgraphTitle = { ...s.nestedSubgraphTitle, fontSize: s.subgraphTitle.fontSize };
  // nodeLabel cannot exceed subgraphTitle
  if (s.nodeLabel.fontSize > s.subgraphTitle.fontSize)
    s.nodeLabel = { ...s.nodeLabel, fontSize: s.subgraphTitle.fontSize };
  // edgeLabel cannot exceed nodeLabel
  if (s.edgeLabel.fontSize > s.nodeLabel.fontSize)
    s.edgeLabel = { ...s.edgeLabel, fontSize: s.nodeLabel.fontSize };
  return s;
}

export function isDefaultTypography(settings: TypographySettings): boolean {
  return (
    settings.diagramTitle.fontSize === DEFAULT_TYPOGRAPHY.diagramTitle.fontSize &&
    settings.subgraphTitle.fontSize === DEFAULT_TYPOGRAPHY.subgraphTitle.fontSize &&
    settings.nestedSubgraphTitle.fontSize === DEFAULT_TYPOGRAPHY.nestedSubgraphTitle.fontSize &&
    settings.nodeLabel.fontSize === DEFAULT_TYPOGRAPHY.nodeLabel.fontSize &&
    settings.edgeLabel.fontSize === DEFAULT_TYPOGRAPHY.edgeLabel.fontSize &&
    settings.diagramTitle.fontFamily === DEFAULT_TYPOGRAPHY.diagramTitle.fontFamily &&
    settings.subgraphTitle.fontFamily === DEFAULT_TYPOGRAPHY.subgraphTitle.fontFamily &&
    settings.nestedSubgraphTitle.fontFamily === DEFAULT_TYPOGRAPHY.nestedSubgraphTitle.fontFamily &&
    settings.nodeLabel.fontFamily === DEFAULT_TYPOGRAPHY.nodeLabel.fontFamily &&
    settings.edgeLabel.fontFamily === DEFAULT_TYPOGRAPHY.edgeLabel.fontFamily
  );
}

/**
 * Characters that end a CSS value, or the `<style>` element, comment or Markdown code around it.
 * Font names come from imported files and shared links, and an SVG download is read as XML.
 */
const FONT_FAMILY_UNSAFE_RE = /[;{}()[\]<>&*\\`\u0000-\u001f\ufffe\uffff]/;
const PAIRED_QUOTES_RE = /^(?:[^"']|"[^"]*"|'[^']*')*$/;

/** Returns true if the font-family value contains characters that would corrupt CSS output. */
export function hasFontFamilyInjectionChars(value: string): boolean {
  return FONT_FAMILY_UNSAFE_RE.test(value);
}

/**
 * Strips characters from a fontFamily value that would break CSS property syntax.
 * The sanitized value is safe to emit verbatim inside a `font-family: ...;` declaration,
 * also when that CSS is written into an SVG file.
 */
export function sanitizeFontFamily(value: string): string {
  const text = value.replace(new RegExp(FONT_FAMILY_UNSAFE_RE, "g"), "");
  // An open quote would swallow the rules after it.
  return PAIRED_QUOTES_RE.test(text) ? text : text.replace(/["']/g, "");
}

export function generateTypographyCss(settings: TypographySettings): string {
  const lines: string[] = ["/* Mermaid typography hierarchy for flowcharts */"];
  for (const key of TIER_ORDER) {
    const tier = settings[key];
    const meta = TIER_META[key];
    const rules: string[] = [];
    if (tier.fontSize !== DEFAULT_TYPOGRAPHY[key].fontSize)
      rules.push(`font-size: ${tier.fontSize}px;`);
    if (tier.fontFamily) rules.push(`font-family: ${sanitizeFontFamily(tier.fontFamily)};`);
    if (rules.length > 0) {
      lines.push(`/* ${meta.label} */`);
      lines.push(`${meta.cssProp} { ${rules.join(" ")} }`);
    }
  }
  return lines.join("\n");
}

export function typographyToScaffoldSection(settings: TypographySettings): string {
  const rows = TIER_ORDER.map((key) => {
    const tier = settings[key];
    const meta = TIER_META[key];
    // Escape pipe characters so a font-family value like "Font | Fallback" does
    // not split the Markdown table cell into extra columns.
    const ff = (sanitizeFontFamily(tier.fontFamily) || "(palette fontFamily)").replace(
      /\|/g,
      "\\|"
    );
    return `| ${meta.label} | ${meta.description} | ${tier.fontSize}px | ${ff} |`;
  });
  return `## Typography Hierarchy

The following 5-tier type scale applies to this diagram. Do not alter font sizes outside this contract.

| Tier | Target | Size | Font Family |
|------|--------|------|-------------|
${rows.join("\n")}

**Hierarchy rule:** Each tier's size must be ≤ the tier above it. Use a separate size for inner subgraph headings when the renderer preserves cluster nesting. Mermaid 13 renders clusters as siblings, so the subgraph tier applies to all cluster headings.

**CSS targets (flowchart):**
- Diagram title: \`.flowchartTitleText\`
- Subgraph title: \`.cluster-label\`
- Node label: \`.node text\` (Mermaid 13) or \`.node .label\` (legacy)
- Edge label: \`.edgeLabel text\` (Mermaid 13) or \`.edgeLabel\` (legacy)`;
}
