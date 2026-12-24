import type { MermaidConfig } from "mermaid";
import { readDiagramSource } from "./author-settings";
import { detectDiagram, normalizeDiagramDeclaration } from "./detector";
import type { MermaidConfigTarget } from "./theme-engine";
import { loadWebFont } from "./web-fonts";

export interface RenderDiagramOptions {
  /** The Mermaid generation to imitate. Decides everything the diagram leaves unset. */
  target?: MermaidConfigTarget;
  /**
   * Write plain colors instead of CSS variables. A file needs this: Inkscape
   * and image converters cannot resolve the variables and paint solid black.
   */
  staticColors?: boolean;
}

/**
 * What a page draws when a diagram does not say. Mermaid 13 brought a new
 * default theme and straight edges with rounded corners. Earlier versions used
 * the theme now called `classic`, with curved edges. The diagram's own config
 * always wins over these.
 */
const PAGE_DEFAULTS: Record<MermaidConfigTarget, MermaidConfig> = {
  "mermaid-13": {},
  "any-version": {},
  legacy: { theme: "classic", flowchart: { curve: "basis" } },
};

async function loadRenderer() {
  const [{ default: mermaid }, { default: elk }, { default: handDrawn }] = await Promise.all([
    import("mermaid"),
    import("@mermaid-js/layout-elk"),
    import("@mermaid-js/plugin-hand-drawn"),
  ]);
  // The ELK loaders defer the layout engine until a diagram requests it.
  await mermaid.registerPlugins([elk, handDrawn]);
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
  return mermaid;
}

let renderer: ReturnType<typeof loadRenderer> | undefined;

// Mermaid emits role="img" even for diagrams without an accessible title.
// Keep author-provided names and use a short selection of visible labels otherwise.
function nameDiagram(svg: string, code: string): string {
  const root = svg.match(/^<svg\b[^>]*>/)?.[0];
  if (
    !root?.includes('role="img"') ||
    /\baria-label(?:ledby)?=/.test(root) ||
    /<title\b/.test(svg)
  ) {
    return svg;
  }
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const title = doc.querySelector("[class$='TitleText']")?.textContent?.trim();
  const labels = new Set<string>();
  for (const text of doc.querySelectorAll("text")) {
    const label = text.textContent?.trim();
    if (label) labels.add(label);
    if (labels.size === 4) break;
  }
  const summary = title || [...labels].join(", ");
  const name = [detectDiagram(code).label, summary.slice(0, 160)].filter(Boolean).join(". ");
  const escaped = name
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return svg.replace(/^<svg\b/, () => `<svg aria-label="${escaped}"`);
}

/** Preview and download share the same plugins and host-owned settings. */
export async function renderDiagram(
  id: string,
  code: string,
  { target = "mermaid-13", staticColors = false }: RenderDiagramOptions = {}
) {
  renderer ??= loadRenderer().catch((error) => {
    // A failed lazy request while offline must not poison the next online render.
    renderer = undefined;
    throw error;
  });
  const { fontFamily } = readDiagramSource(code).settings.replaced;
  const [mermaid] = await Promise.all([
    renderer,
    typeof fontFamily === "string" && loadWebFont(fontFamily),
  ]);
  const config = {
    ...PAGE_DEFAULTS[target],
    ...(staticColors ? { output: { cssVariables: false } } : {}),
  };
  const result = await mermaid.render(id, normalizeDiagramDeclaration(code), { config });
  return { ...result, svg: nameDiagram(result.svg, code) };
}
