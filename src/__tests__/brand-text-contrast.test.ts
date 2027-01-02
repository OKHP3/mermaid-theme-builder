import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The button rust (--primary) is about 3:1 on the light page, so it is for
 * shapes, lines and large type. Small rust text uses --accent-foreground.
 */

type Rgb = [number, number, number];

const css = readFileSync("src/styles/forge-tokens.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

function palette(selectors: string[]): Map<string, string> {
  const found = new Map<string, string>();
  for (const selector of selectors) {
    for (const [, name, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (name.trim() !== selector) continue;
      for (const [, token, value] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
        found.set(token, value.trim());
      }
    }
  }
  return found;
}

function rgb(tokens: Map<string, string>, name: string): Rgb {
  const match = /^([\d.]+) ([\d.]+)% ([\d.]+)%$/.exec(tokens.get(name) ?? "");
  if (!match) throw new Error(`--${name} is not an HSL token`);
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

const mix = (over: Rgb, under: Rgb, alpha: number) =>
  over.map((v, i) => v * alpha + under[i] * (1 - alpha)) as Rgb;

function contrast(a: Rgb, b: Rgb): number {
  const luminance = (color: Rgb) => {
    const [r, g, bl] = color.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("rust text on the app's own surfaces", () => {
  const modes = { light: palette([":root"]), dark: palette([":root", ".dark"]) };

  for (const [mode, tokens] of Object.entries(modes)) {
    it(`keeps accent text at 4.5:1 or better in ${mode} mode`, () => {
      for (const surface of ["background", "card", "popover"]) {
        for (const tint of [0, 0.08, 0.1, 0.14]) {
          const behind = mix(rgb(tokens, "primary"), rgb(tokens, surface), tint);
          const ratio = contrast(rgb(tokens, "accent-foreground"), behind);
          expect(ratio, `${surface} with ${tint * 100}% rust`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it(`keeps primary button text at 4.5:1 or better in ${mode} mode`, () => {
      const ratio = contrast(rgb(tokens, "primary-foreground"), rgb(tokens, "primary"));
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  }

  /** The button rust may color these icons. Each one sits next to text or fills a large shape. */
  const ICONS: Record<string, number> = {
    "src/components/MermaidPreview.tsx": 1, // loading spinner
    "src/components/PaletteSelectorBar.tsx": 2, // rename and profile details icons, on hover
    "src/components/PromptScaffoldModal.tsx": 1, // option icon
    "src/components/RouteSelector.tsx": 3, // start screen icons
  };

  it("uses the button rust as a text color only on the listed icons", () => {
    const buttonRust = /(?<![\w-])text-primary(?:\/\d+)?(?![\w-])/g;
    const found: Record<string, number> = {};
    for (const file of globSync("src/**/*.tsx").map((path) => path.replaceAll("\\", "/"))) {
      const count = readFileSync(file, "utf8").match(buttonRust)?.length;
      if (count) found[file] = count;
    }
    expect(found, "small rust text needs text-accent-foreground").toEqual(ICONS);
  });

  it("does not color text with the button rust in the app's own styles", () => {
    const styles = readFileSync("src/index.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const offenders = [...styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => /(?:^|[;\s])color:\s*hsl\(var\(--primary\)/.test(body))
      .map(([, selector]) => selector.trim().split("\n").pop()?.trim());
    expect(offenders).toEqual([]);
  });
});
