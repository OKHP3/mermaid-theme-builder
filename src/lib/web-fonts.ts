/**
 * Web fonts for diagrams. A theme names a font, but a page or a file can only show it when it has
 * the font's data. Requests name a font and nothing else, never any part of a diagram.
 */

/** The families that the app can load, as Google Fonts writes them in an address. */
const WEB_FONTS: Record<string, string> = {
  "DM Sans": "DM+Sans:wght@400..700",
  "Open Sans": "Open+Sans:wght@400..700",
  "Alfa Slab One": "Alfa+Slab+One",
  "JetBrains Mono": "JetBrains+Mono:wght@400..700",
  Inter: "Inter:wght@400..700",
};
/** A slow or blocked font holds up a drawing for no longer than this. */
const PATIENCE_MS = 2000;

const stylesheet = (family: string) =>
  `https://fonts.googleapis.com/css2?family=${WEB_FONTS[family]}&display=swap`;

const firstFamily = (fontFamily: string) =>
  fontFamily
    .split(",", 1)[0]
    .trim()
    .replace(/^(["'])(.*)\1$/, "$2");

async function load(family: string): Promise<void> {
  const isDeclared = [...(document.fonts ?? [])].some(
    (face) => face.family.replace(/["']/g, "") === family
  );
  if (!isDeclared) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = stylesheet(family);
    link.dataset.mtbFont = family;
    document.head.append(link);
    if (!document.fonts) return;
    await new Promise((resolve) => {
      link.onload = link.onerror = resolve;
    });
  }
  await Promise.all(
    ["400", "700"].map((weight) => document.fonts.load(`${weight} 16px "${family}"`))
  );
}

const loading = new Map<string, Promise<void>>();

/**
 * Load the web font that a font list starts with. Mermaid sizes a shape from its text, so a font
 * has to be there before a diagram is drawn. Any other font is left to the reader's device.
 */
export function loadWebFont(fontFamily: string): Promise<void> {
  const family = firstFamily(fontFamily);
  if (typeof document === "undefined" || !Object.hasOwn(WEB_FONTS, family)) {
    return Promise.resolve();
  }
  let ready = loading.get(family);
  if (!ready) {
    const patience = new Promise<void>((resolve) => setTimeout(resolve, PATIENCE_MS));
    ready = Promise.race([load(family).catch(() => undefined), patience]);
    loading.set(family, ready);
  }
  return ready;
}

/** True when a font file holds any character of the text. */
function covers(face: string, text: string): boolean {
  const listed = /unicode-range:([^;}]*)/.exec(face)?.[1];
  if (!listed) return true;
  const ranges = [...listed.matchAll(/U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/gi)].map(
    ([, from, to = from]) => [
      parseInt(from.replaceAll("?", "0"), 16),
      parseInt(to.replaceAll("?", "F"), 16),
    ]
  );
  return [...text].some((character) => {
    const point = character.codePointAt(0)!;
    return ranges.some(([from, to]) => point >= from && point <= to);
  });
}

async function get(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** The `@font-face` rules a text needs from one family, with the font files written into them. */
async function fontFaces(family: string, text: string): Promise<string[]> {
  const css = await (await get(stylesheet(family))).text();
  const faces = (css.match(/@font-face\s*\{[^}]*\}/g) ?? []).filter((face) => covers(face, text));
  return Promise.all(
    faces.map(async (face) => {
      const url = /https:\/\/fonts\.gstatic\.com\/[^"')\s]+/.exec(face)?.[0];
      return url ? face.replace(url, await toDataUrl(await (await get(url)).blob())) : "";
    })
  );
}

/**
 * Write the web fonts of an SVG into the file. Without them, a device that lacks the font draws
 * the text in another one, inside shapes that were sized for this one.
 */
export async function embedWebFonts(svg: string): Promise<string> {
  const families = Object.keys(WEB_FONTS).filter((family) =>
    new RegExp(`font-family\\s*[:=][^;<>]*${family}\\b`).test(svg)
  );
  const text = svg.replace(/<style[\s\S]*?<\/style>|<[^>]*>/g, "");
  try {
    const faces = (await Promise.all(families.map((family) => fontFaces(family, text)))).flat();
    if (faces.length === 0) return svg;
    return svg.replace(/<\/svg>\s*$/, () => `<style>${faces.join("\n")}</style></svg>`);
  } catch {
    // Offline, the file still names the font.
    return svg;
  }
}
