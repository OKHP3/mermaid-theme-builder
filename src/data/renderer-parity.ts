export type RendererSupport = "full" | "partial" | "none" | "unknown";

export interface RendererLookSupport {
  classic: RendererSupport;
  neo: RendererSupport;
  handDrawn: RendererSupport;
}

export interface RendererProfile {
  id: string;
  displayName: string;
  shortName: string;
  url: string;
  sourceUrl: string;
  notes: string;
  looksSupported: RendererLookSupport;
  initDirectiveSupport: RendererSupport;
  themeVariableSupport: RendererSupport;
  classDefSupport: RendererSupport;
  cssInjectionSupport: RendererSupport;
  customFontSupport: RendererSupport;
  mermaidVersionApprox: string;
  /** Set only when the version is confirmed. A type that needs a newer one is flagged. */
  mermaidVersion?: string;
  /** True when the version depends on the reader's own app or server, so they can enter it. */
  versionVaries?: boolean;
  /** True when `mermaidVersion` was entered by the reader. */
  versionEntered?: boolean;
  /** Set only when the host refuses a diagram that has a longer line. */
  maxLineLength?: number;
  /** True when the host's own theme changes the colors of a theme in YAML front matter. */
  overridesFrontmatterTheme?: boolean;
  /** True when copies for this host always use an init directive, whatever format is chosen. */
  prefersInitDirective?: boolean;
  /** The part of a product family that was checked, when the rest was not. */
  checkedApp?: string;
  caveats: string[];
}

export const RENDERER_PROFILES: RendererProfile[] = [
  {
    id: "mermaid-live",
    displayName: "Mermaid Live Editor",
    shortName: "mermaid.live",
    url: "https://mermaid.live",
    sourceUrl: "https://mermaid.js.org/config/theming.html",
    notes:
      "The Builder generates Mermaid 13 configuration for this editor. Verify the deployed editor version and plugin support before sharing a diagram.",
    looksSupported: { classic: "full", neo: "full", handDrawn: "full" },
    initDirectiveSupport: "full",
    themeVariableSupport: "full",
    classDefSupport: "full",
    cssInjectionSupport: "full",
    customFontSupport: "full",
    mermaidVersionApprox: "latest",
    caveats: [],
  },
  {
    id: "github",
    displayName: "GitHub",
    shortName: "GitHub",
    url: "https://github.com",
    sourceUrl:
      "https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams",
    notes:
      "Renders Mermaid in issues, pull requests, Markdown files and wikis. Checked on 2026-12-23 by drawing themed examples with GitHub's own renderer, which reported Mermaid 12.4.1. Init directives, frontmatter, theme variables and all three looks applied. Themes applied at every length tried, up to 50,984 characters. Custom web fonts are blocked by CSP.",
    looksSupported: { classic: "full", neo: "full", handDrawn: "full" },
    initDirectiveSupport: "full",
    themeVariableSupport: "full",
    classDefSupport: "full",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "12.4.1 (seen 2026-12-23)",
    mermaidVersion: "12.4.1",
    caveats: [
      "CSS injection not supported: external stylesheets cannot reach the diagram",
      "Custom web fonts blocked by CSP, so a system font applies",
      "The page is light or dark, whichever the reader chose",
      "ZenUML and JSON diagrams do not draw",
    ],
  },
  {
    id: "gitlab",
    displayName: "GitLab",
    shortName: "GitLab",
    url: "https://gitlab.com",
    sourceUrl: "https://docs.gitlab.com/user/markdown/#mermaid",
    notes:
      "Mermaid is rendered in Markdown files, wikis and descriptions. GitLab's documentation names Mermaid 12 for GitLab.com. Self-managed instances may use an older version. Looks were not tested there. Custom web fonts are blocked by CSP.",
    looksSupported: { classic: "full", neo: "unknown", handDrawn: "unknown" },
    initDirectiveSupport: "full",
    themeVariableSupport: "full",
    classDefSupport: "full",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "12 on GitLab.com (documented)",
    mermaidVersion: "12.0.0",
    versionVaries: true,
    caveats: [
      "CSS injection not supported",
      "Custom web fonts blocked by CSP, so a system font applies",
      "Self-managed instances may use an older Mermaid version",
    ],
  },
  {
    id: "notion",
    displayName: "Notion",
    shortName: "Notion",
    url: "https://notion.so",
    sourceUrl: "https://www.notion.so/help/embed-and-connect-other-apps",
    notes:
      "Notion embeds Mermaid diagrams in pages. On 2026-12-31 the Mermaid code that Notion serves was version 12.1.0. Notion puts its own light or dark theme in front of a diagram's code. A theme in an init directive comes after that and keeps its colors. A theme in YAML front matter loses some of them. Neo and Hand-Drawn are not blocked there. No themed diagram has been drawn in Notion for this project yet.",
    looksSupported: { classic: "full", neo: "unknown", handDrawn: "unknown" },
    initDirectiveSupport: "full",
    themeVariableSupport: "partial",
    classDefSupport: "full",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "12.1.0 (seen 2026-12-31)",
    mermaidVersion: "12.1.0",
    overridesFrontmatterTheme: true,
    prefersInitDirective: true,
    caveats: [
      "Use the init directive. Notion's own theme replaces some colors of a theme in YAML front matter",
      "How much of a theme shows has not been checked in Notion itself",
      "Types that need Mermaid 13 do not draw",
      "CSS injection not supported",
      "Custom fonts not supported",
    ],
  },
  {
    id: "obsidian",
    displayName: "Obsidian",
    shortName: "Obsidian",
    url: "https://obsidian.md",
    sourceUrl: "https://obsidian.md/changelog/2026-11-02-desktop-v1.15.0/",
    notes:
      "Since version 1.15, Obsidian draws Mermaid code with Pele, its own renderer, which follows Mermaid 12.1 syntax. Pele takes colors from CSS variables. From a diagram's theme it reads only the series colors: pie slices, Git branches, the color scale, Venn sets and XY chart series. Node, line and text colors follow the Obsidian theme.",
    looksSupported: { classic: "full", neo: "unknown", handDrawn: "unknown" },
    initDirectiveSupport: "partial",
    themeVariableSupport: "partial",
    classDefSupport: "full",
    cssInjectionSupport: "partial",
    customFontSupport: "partial",
    mermaidVersionApprox: "Pele, follows Mermaid 12.1 (Obsidian 1.15 and later)",
    mermaidVersion: "12.1.0",
    caveats: [
      "Only series colors come from the diagram. Node, line and text colors follow the Obsidian theme",
      "To change the other colors, use a CSS snippet with Pele's variables",
      "Obsidian versions before 1.15 use Mermaid itself and apply the whole theme",
    ],
  },
  {
    id: "confluence",
    displayName: "Confluence + Plugin",
    shortName: "Confluence",
    url: "https://marketplace.atlassian.com/search?category=Diagramming&hosting=cloud",
    sourceUrl: "https://marketplace.atlassian.com/search?category=Diagramming&hosting=cloud",
    notes:
      "Mermaid in Confluence requires a third-party macro plugin (e.g., Mermaid Diagrams, Markdown Macro). Plugin quality and Mermaid version vary. Most plugins support basic themeVariables; CSS injection is generally not available. neo and handDrawn looks are typically unavailable.",
    looksSupported: { classic: "partial", neo: "none", handDrawn: "none" },
    initDirectiveSupport: "partial",
    themeVariableSupport: "partial",
    classDefSupport: "partial",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "varies by app (11.10 to 12.x in three checked)",
    versionVaries: true,
    caveats: [
      "Third-party plugin required — not native Confluence functionality",
      "Plugin version determines Mermaid version and feature support",
      "%%{init}%% support and themeVariable coverage varies by plugin",
      "classDef rendering quality varies by plugin",
      "CSS injection not available",
      "Custom fonts not supported",
      "neo and handDrawn looks not supported",
      "Cloud vs. Data Center plugin behavior may differ",
    ],
  },
  {
    id: "cli",
    displayName: "Mermaid CLI (mmdc)",
    shortName: "CLI/mmdc",
    url: "https://github.com/mermaid-js/mermaid-cli",
    sourceUrl: "https://github.com/mermaid-js/mermaid-cli",
    notes:
      "Command-line renderer using Puppeteer and Mermaid. Produces SVG, PNG and PDF. Version 12.2.0, the latest, installs Mermaid 12, so types that need Mermaid 13 do not draw yet. CSS injection is possible via the --cssFile flag. Suited to CI pipelines and batch rendering.",
    looksSupported: { classic: "full", neo: "full", handDrawn: "full" },
    initDirectiveSupport: "full",
    themeVariableSupport: "full",
    classDefSupport: "full",
    cssInjectionSupport: "full",
    customFontSupport: "full",
    mermaidVersionApprox: "12.x with CLI 12.2.0 (seen 2026-12-23)",
    mermaidVersion: "12.4.1",
    caveats: [
      "Must install matching Mermaid npm version to access new looks/features",
      "CSS injection via --cssFile flag — not inline",
      "Requires Node.js + Chromium (Puppeteer) in CI environment",
    ],
  },
  {
    id: "m365-loop",
    displayName: "Microsoft 365 / Loop / Copilot",
    shortName: "M365/Loop",
    url: "https://loop.microsoft.com",
    sourceUrl:
      "https://support.microsoft.com/en-us/office/use-mermaid-diagrams-in-microsoft-loop-76f4d4ea-3bfc-40c4-a49c-e6dfb5aee006",
    notes:
      "Microsoft Loop and M365 Copilot embed Mermaid diagrams in pages. On 2026-12-31 the Mermaid code that Loop serves was version 11.16.1. Loop refuses a diagram with a line of more than 200 characters, so the theme is written on several lines. Copilot was not checked. Prefer the init directive, which every version reads. Custom fonts are ignored; the platform applies Segoe UI / Calibri / Arial. No themed diagram has been drawn in Loop for this project yet.",
    looksSupported: { classic: "full", neo: "unknown", handDrawn: "unknown" },
    initDirectiveSupport: "full",
    themeVariableSupport: "partial",
    classDefSupport: "partial",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "11.16.1 in Loop (seen 2026-12-31)",
    mermaidVersion: "11.16.1",
    maxLineLength: 200,
    prefersInitDirective: true,
    checkedApp: "Loop",
    caveats: [
      "Loop refuses a diagram with a line of more than 200 characters. Keep long labels under that",
      "Types that need Mermaid 12 or 13 do not draw",
      "How much of a theme shows has not been checked in Loop itself",
      "Custom fonts ignored. The platform applies Segoe UI / Calibri / Arial",
      "CSS injection not supported",
    ],
  },
];

/** True when a host is known to run a Mermaid version older than `needed`. */
export function runsOlderMermaid(profile: RendererProfile, needed: string | undefined): boolean {
  if (!profile.mermaidVersion || !needed) return false;
  return profile.mermaidVersion.localeCompare(needed, "en", { numeric: true }) < 0;
}

export interface LongLine {
  /** Counted from 1. */
  line: number;
  length: number;
  /** How the line begins, so that it can be found without line numbers. */
  start: string;
}

/** The first line that makes a host refuse the whole diagram. */
export function findLongLine(
  profile: RendererProfile | undefined,
  code: string
): LongLine | undefined {
  const limit = profile?.maxLineLength;
  if (!limit) return undefined;
  const lines = code.split("\n");
  const index = lines.findIndex((line) => line.length > limit);
  if (index < 0) return undefined;
  const start = lines[index].trim().slice(0, 40) + "…";
  return { line: index + 1, length: lines[index].length, start };
}

export function describeLongLine(
  profile: RendererProfile,
  { line, length, start }: LongLine,
  where = `Line ${line} of the styled code`
): string {
  const app = profile.checkedApp ?? profile.shortName;
  return `${app} refuses a diagram with any line over ${profile.maxLineLength} characters. ${where} has ${length}: "${start}"`;
}

/** The format for a copy that is meant for one host. */
export function getCopyFormat(
  profile: RendererProfile,
  chosen: "init-directive" | "frontmatter"
): "init-directive" | "frontmatter" {
  return profile.initDirectiveSupport === "partial" || profile.prefersInitDirective
    ? "init-directive"
    : chosen;
}

export function getRendererById(id: string): RendererProfile | undefined {
  return RENDERER_PROFILES.find((r) => r.id === id);
}

/** "v12.1.0", as an `info` diagram shows it, or the number alone. Less than that proves too little. */
export function readMermaidVersion(text = ""): string | undefined {
  return text.trim().match(/^v?(\d{1,3}\.\d{1,3}\.\d{1,3})$/i)?.[1];
}

/** The chosen host, with the version that the reader entered where it depends on their setup. */
export function getHost(options: {
  rendererTarget?: string;
  hostVersion?: string;
}): RendererProfile | undefined {
  const profile = getRendererById(options.rendererTarget ?? "");
  const entered = profile?.versionVaries && readMermaidVersion(options.hostVersion);
  if (!profile || !entered) return profile;
  return {
    ...profile,
    mermaidVersion: entered,
    mermaidVersionApprox: `${entered} (as entered)`,
    versionEntered: true,
  };
}

/**
 * Derives a compact list of human-readable constraint strings from a renderer
 * profile. Each string describes one capability limitation for that renderer.
 * An empty array means the renderer has full support across all tracked features.
 */
export function getRendererConstraints(profile: RendererProfile): string[] {
  const items: string[] = [];
  if (profile.initDirectiveSupport === "none") items.push("%%{init}%% not supported");
  else if (profile.initDirectiveSupport === "partial") items.push("%%{init}%% support partial");
  if (profile.themeVariableSupport === "none") items.push("theme variables not supported");
  else if (profile.themeVariableSupport === "partial") items.push("theme variables partial");
  if (profile.cssInjectionSupport === "none") items.push("CSS injection not supported");
  else if (profile.cssInjectionSupport === "partial") items.push("CSS injection partial");
  if (profile.customFontSupport === "none") items.push("custom fonts blocked");
  else if (profile.customFontSupport === "partial") items.push("custom fonts limited");
  return items;
}

export function supportLabel(s: RendererSupport): string {
  switch (s) {
    case "full":
      return "Full";
    case "partial":
      return "Partial";
    case "none":
      return "None";
    case "unknown":
      return "Unknown";
  }
}

export function supportColor(s: RendererSupport): string {
  switch (s) {
    case "full":
      return "text-foreground bg-emerald-500/10";
    case "partial":
      return "text-foreground bg-amber-500/10";
    case "none":
      return "text-foreground bg-rose-500/10";
    case "unknown":
      return "text-muted-foreground bg-muted/50";
  }
}

/**
 * Builds a one-line HTML comment that identifies the target renderer and lists
 * any styling capabilities that are blocked or limited on that renderer.
 * Returns an empty string for unknown / generic (empty) renderer IDs.
 */
export function buildRendererHeaderComment(rendererId: string): string {
  if (!rendererId) return "";
  const renderer = getRendererById(rendererId);
  if (!renderer) return "";
  const blocked: string[] = [];
  if (renderer.initDirectiveSupport === "none") blocked.push("%%{init}%% not supported");
  if (renderer.themeVariableSupport === "partial") blocked.push("themeVariable support is partial");
  if (renderer.cssInjectionSupport === "none") blocked.push("CSS injection not supported");
  else if (renderer.cssInjectionSupport === "partial") blocked.push("CSS injection is partial");
  if (renderer.customFontSupport === "none") blocked.push("custom fonts not supported");
  const suffix = blocked.length > 0 ? ` — ${blocked.join(", ")}` : "";
  return `<!-- Target renderer: ${renderer.shortName}${suffix} -->`;
}

export function rendererToScaffoldSection(
  rendererId: string,
  look?: string,
  hostVersion?: string
): string {
  const renderer = getHost({ rendererTarget: rendererId, hostVersion });
  if (!renderer) return "";

  const lookKey = (look ?? "classic") as keyof RendererLookSupport;
  const lookSupport = renderer.looksSupported[lookKey] ?? ("unknown" as RendererSupport);
  const lookLabel = lookKey === "handDrawn" ? "Hand-Drawn" : lookKey === "neo" ? "Neo" : "Classic";

  const LOOK_KEYS: (keyof RendererLookSupport)[] = ["classic", "neo", "handDrawn"];
  const LOOK_NAMES: Record<keyof RendererLookSupport, string> = {
    classic: "Classic",
    neo: "Neo",
    handDrawn: "Hand-Drawn",
  };

  const rows = LOOK_KEYS.map(
    (k) => `| ${LOOK_NAMES[k]} | ${supportLabel(renderer.looksSupported[k])} |`
  );

  const lines: string[] = [
    `## Target Renderer: ${renderer.displayName}`,
    "",
    `**Version:** ${renderer.mermaidVersionApprox}  `,
    `**themeVariables:** ${supportLabel(renderer.themeVariableSupport)} · **CSS injection:** ${supportLabel(renderer.cssInjectionSupport)}`,
    "",
    "### Look compatibility",
    "",
    "| Look | Support |",
    "|------|---------|",
    ...rows,
  ];

  if (lookSupport === "none") {
    lines.push(
      "",
      `> ⚠ **Warning:** The selected **${lookLabel}** look is NOT supported by ${renderer.displayName}. Revert to Classic look to ensure correct rendering in this environment.`
    );
  } else if (lookSupport === "partial") {
    lines.push(
      "",
      `> ⚠ **Caution:** The selected **${lookLabel}** look has only partial support in ${renderer.displayName}. Validate in the target environment before publishing.`
    );
  }

  if (renderer.caveats.length > 0) {
    lines.push("", "### Renderer constraints", "");
    for (const caveat of renderer.caveats) {
      lines.push(`- ${caveat}`);
    }
  }

  if (renderer.notes) {
    lines.push("", `*${renderer.notes}*`);
  }

  return lines.join("\n");
}

/**
 * Returns the recommended output format for a given renderer ID, based on
 * Phase 1 discovery findings (docs/renderer-frontmatter-compatibility.md).
 *
 * - "frontmatter": Mermaid v10.5+ YAML format — preferred where confirmed
 * - "init-directive": universal %%{init}%% format — safe fallback for all others
 */
export function getRendererDefaultOutputFormat(
  rendererId: string
): "init-directive" | "frontmatter" {
  // Renderers with confirmed Mermaid v10.5+ and tested frontmatter support.
  const frontmatterPreferred = new Set(["mermaid-live", "github", "obsidian"]);
  return frontmatterPreferred.has(rendererId) ? "frontmatter" : "init-directive";
}
