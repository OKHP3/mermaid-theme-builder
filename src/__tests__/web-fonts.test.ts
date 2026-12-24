// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { BUILTIN_PALETTES, paletteColor } from "@/lib/palettes";
import { embedWebFonts, loadWebFont } from "@/lib/web-fonts";

const links = () => document.head.querySelectorAll<HTMLLinkElement>("link[data-mtb-font]");

const face = (subset: string, range: string) => `/* ${subset} */
@font-face {
  font-family: 'DM Sans';
  font-weight: 400 700;
  src: url(https://fonts.gstatic.com/s/dmsans/${subset}.woff2) format('woff2');
  unicode-range: ${range};
}`;
const CSS = [
  face("cyrillic", "U+0301, U+0400-045F"),
  face("arrows", "U+21??"),
  face("latin", "U+0000-00FF"),
].join("\n");

function serveFonts() {
  const requests: string[] = [];
  vi.stubGlobal("fetch", (url: string) => {
    requests.push(url);
    return Promise.resolve(
      new Response(url.endsWith(".woff2") ? new Blob(["data"], { type: "font/woff2" }) : CSS)
    );
  });
  return requests;
}

afterEach(() => vi.unstubAllGlobals());

describe("loadWebFont", () => {
  it("leaves system and unknown fonts to the device", async () => {
    await loadWebFont("Georgia, Cambria, serif");
    await loadWebFont("My Local Font, serif");
    await loadWebFont("constructor");
    expect(links()).toHaveLength(0);
  });

  it("asks for a font once, however the list is written", async () => {
    await Promise.all([loadWebFont("'DM Sans', system-ui"), loadWebFont("DM Sans, sans-serif")]);
    expect(links()).toHaveLength(1);
    expect(links()[0].href).toContain("family=DM+Sans");
  });

  it("knows the font of every built-in theme", async () => {
    const families = new Set(BUILTIN_PALETTES.map((p) => paletteColor(p, "fontFamily")!));
    for (const family of families) await loadWebFont(family);
    expect(links()).toHaveLength(families.size);
  });
});

describe("embedWebFonts", () => {
  const svg = (text: string, font = "DM Sans, system-ui, sans-serif") =>
    `<svg xmlns="http://www.w3.org/2000/svg"><style>.a{fill:#000}</style><text font-family="${font}">${text}</text></svg>`;

  it("writes in the parts of a font that the text uses, and sends no text", async () => {
    const requests = serveFonts();
    const result = await embedWebFonts(svg("Secret plan → done"));
    expect(result).toMatch(/<style>@font-face[\s\S]*<\/style><\/svg>$/);
    expect(result.match(/@font-face/g)).toHaveLength(2);
    expect(result.match(/url\(data:font\/woff2;base64,ZGF0YQ==\)/g)).toHaveLength(2);
    expect(result).not.toContain("U+0400");
    expect(requests.map((url) => new URL(url).host)).toEqual([
      "fonts.googleapis.com",
      "fonts.gstatic.com",
      "fonts.gstatic.com",
    ]);
    expect(requests.join()).not.toMatch(/secret|plan|done/i);
  });

  it("asks for nothing when the file names no web font", async () => {
    const requests = serveFonts();
    const internal = svg("Inter and DM Sans", "Georgia, serif");
    expect(await embedWebFonts(internal)).toBe(internal);
    expect(requests).toEqual([]);
  });

  it("keeps the file as it is when the fonts cannot be reached", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
    expect(await embedWebFonts(svg("Text"))).toBe(svg("Text"));
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("no", { status: 503 })));
    expect(await embedWebFonts(svg("Text"))).toBe(svg("Text"));
  });
});
