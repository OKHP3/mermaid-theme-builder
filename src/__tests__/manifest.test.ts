import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
  icons: { src: string }[];
  shortcuts: { name: string; url: string; icons: { src: string }[] }[];
};

describe("installed app", () => {
  it("opens Apply and Compose from its shortcuts", () => {
    expect(manifest.shortcuts.map(({ url }) => url)).toEqual(["./#apply", "./#compose"]);
  });

  it("names only icons that exist", () => {
    for (const { src } of [...manifest.icons, ...manifest.shortcuts.flatMap(({ icons }) => icons)])
      expect(existsSync(`public/${src}`), src).toBe(true);
  });
});
