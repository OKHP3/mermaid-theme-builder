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
  caveats: string[];
  /**
   * Safe character-length ceiling for %%{init}%% directives on this renderer.
   *
   * - A number: field-observed or documented upper limit.  Directives longer
   *   than this value have been seen to fail or be silently stripped.
   * - "unlimited": local or reference renderer — no network/pipeline length
   *   constraint.  Any directive length is safe.
   * - "unverified": no field data.  The limit is unknown; no warning is shown
   *   but users should validate manually when exporting long directives.
   *
   * Note: Mermaid's own parser imposes NO length ceiling (confirmed by
   * measurement in scripts/measure-init-directive-lengths.mjs).  Limits are
   * renderer-pipeline constraints only.
   */
  initDirectiveSafeLength: number | "unlimited" | "unverified";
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
    initDirectiveSafeLength: "unlimited",
  },
  {
    id: "github",
    displayName: "GitHub",
    shortName: "GitHub",
    url: "https://github.com",
    sourceUrl:
      "https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams",
    notes:
      "Renders Mermaid in issues, pull requests, Markdown files and wikis. Checked on 2026-12-23 by drawing themed examples with GitHub's own renderer, which reported Mermaid 12.4.1. Init directives, frontmatter, theme variables and all three looks applied. Custom web fonts are blocked by CSP.",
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
    // Measured 2026-12-23: a theme applied at every length from 564 to 50,984 characters.
    // An earlier report of a failure at 597 characters no longer holds.
    initDirectiveSafeLength: "unlimited",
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
    caveats: [
      "CSS injection not supported",
      "Custom web fonts blocked by CSP, so a system font applies",
      "Self-managed instances may use an older Mermaid version",
    ],
    // The former 500 was copied from GitHub, where it proved wrong. GitLab was not measured.
    initDirectiveSafeLength: "unverified",
  },
  {
    id: "notion",
    displayName: "Notion",
    shortName: "Notion",
    url: "https://notion.so",
    sourceUrl: "https://www.notion.so/help/embed-and-connect-other-apps",
    notes:
      "Notion embeds Mermaid diagrams in pages. The %%{init}%% directive is parsed but only a subset of themeVariables are applied — colors may differ from other renderers. Mermaid version is pinned to an older stable release — neo and handDrawn looks are unavailable. Some diagram families (beta/experimental) may not render.",
    looksSupported: { classic: "full", neo: "none", handDrawn: "none" },
    initDirectiveSupport: "partial",
    themeVariableSupport: "partial",
    classDefSupport: "full",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "10.x (pinned, rarely updated)",
    caveats: [
      "%%{init}%% directive parsed but only a subset of themeVariables are applied",
      "Pinned to an older Mermaid version — neo and handDrawn unavailable",
      "CSS injection not supported",
      "Custom fonts not supported",
      "Beta and experimental diagram families may fail to render",
      "No dark-mode theming passthrough",
    ],
    // No field data for Notion length limits.  initDirectiveSupport is already
    // "partial" which triggers its own advisory; length ceiling unknown.
    initDirectiveSafeLength: "unverified",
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
    // Local file renderer — no backend pipeline, no network length constraint.
    initDirectiveSafeLength: "unlimited",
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
    mermaidVersionApprox: "varies by plugin (often 10.x)",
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
    // Plugin-dependent — no field data for any specific plugin's length limit.
    initDirectiveSafeLength: "unverified",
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
    // Local renderer (Puppeteer) — no backend pipeline, no length constraint.
    initDirectiveSafeLength: "unlimited",
  },
  {
    id: "m365-loop",
    displayName: "Microsoft 365 / Loop / Copilot",
    shortName: "M365/Loop",
    url: "https://loop.microsoft.com",
    sourceUrl:
      "https://support.microsoft.com/en-us/office/use-mermaid-diagrams-in-microsoft-loop-76f4d4ea-3bfc-40c4-a49c-e6dfb5aee006",
    notes:
      "Microsoft Loop and M365 Copilot embed Mermaid diagrams in pages. Prefer the %%{init}%% directive over YAML frontmatter — Loop may not process frontmatter reliably in all versions. Avoid beta and experimental diagram families. Use look: classic — Neo and Hand-Drawn are not reliably available. Custom fonts are ignored; the platform applies Segoe UI / Calibri / Arial. Mermaid version is pinned internally and may lag behind the current release.",
    looksSupported: { classic: "full", neo: "none", handDrawn: "none" },
    initDirectiveSupport: "partial",
    themeVariableSupport: "partial",
    classDefSupport: "partial",
    cssInjectionSupport: "none",
    customFontSupport: "none",
    mermaidVersionApprox: "varies (pinned internally, may lag current release)",
    caveats: [
      "Prefer %%{init}%% directive format — YAML frontmatter may not be processed reliably",
      "Use look: classic — neo and handDrawn are not reliably available",
      "Custom fonts ignored — platform applies Segoe UI / Calibri / Arial stack",
      "CSS injection not supported",
      "Avoid beta and experimental diagram families",
      "Mermaid version may lag behind current release",
    ],
    // No field data for M365/Loop length limits.  initDirectiveSupport is
    // already "partial" which triggers its own advisory; length ceiling unknown.
    initDirectiveSafeLength: "unverified",
  },
];

/** True when a host is known to run a Mermaid version older than `needed`. */
export function runsOlderMermaid(profile: RendererProfile, needed: string | undefined): boolean {
  if (!profile.mermaidVersion || !needed) return false;
  return profile.mermaidVersion.localeCompare(needed, "en", { numeric: true }) < 0;
}

export function getRendererById(id: string): RendererProfile | undefined {
  return RENDERER_PROFILES.find((r) => r.id === id);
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

export function rendererToScaffoldSection(rendererId: string, look?: string): string {
  const renderer = getRendererById(rendererId);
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
 *
 * NOTE: Safe-length ceilings for %%{init}%% are unverified for most renderers.
 * Use hedged language when surfacing limits to users; never hardcode measured numbers.
 */
export function getRendererDefaultOutputFormat(
  rendererId: string
): "init-directive" | "frontmatter" {
  // Renderers with confirmed Mermaid v10.5+ and tested frontmatter support.
  const frontmatterPreferred = new Set(["mermaid-live", "github", "obsidian"]);
  return frontmatterPreferred.has(rendererId) ? "frontmatter" : "init-directive";
}
