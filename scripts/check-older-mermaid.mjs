#!/usr/bin/env node
/**
 * Draw every example with a theme in the Mermaid versions that hosts still run. The app bundles
 * only the newest one, so the unit tests cannot see what an export looks like elsewhere.
 *
 *   node scripts/check-older-mermaid.mjs            the last release of Mermaid 10, 11 and 12, and
 *                                                   Notion and Loop as they set Mermaid up
 *   node scripts/check-older-mermaid.mjs 11.4.0     any other versions
 *
 * Needs the network, because each version comes from the npm registry.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { findChromiumExecutablePath } from "./find-chromium.mjs";
import {
  BUILTIN_PALETTES,
  DIAGRAM_CAPABILITIES,
  RENDERER_PROFILES,
  detectDiagram,
  generateThemedCode,
} from "../skills/okhp3-mermaid-theme-builder/scripts/lib/theme-core.mjs";

const versions = process.argv.slice(2);
const isDefaultRun = versions.length === 0;
if (isDefaultRun) versions.push("10.9.8", "11.17.2", "12.4.1");

/**
 * What these hosts did with a diagram on 2026-12-31, read from the code that they serve. The rest
 * of the page is missing here, so this cannot show what a host does to a finished drawing.
 */
const HOSTS = [
  {
    id: "notion",
    config: {
      securityLevel: "strict",
      theme: "default",
      look: "classic",
      layout: "elk",
      mindmap: { layout: "cose-bilkent" },
    },
    // Notion's own theme goes in front of the code, or below its front matter.
    prepare(code) {
      const own = "%%{init: {'theme':'neutral'}}%%\n";
      const end = "\n---\n";
      return code.startsWith("---\n") && code.includes(end)
        ? code.replace(end, () => end + own)
        : own + code;
    },
  },
  {
    id: "m365-loop",
    config: {
      securityLevel: "strict",
      theme: "default",
      htmlLabels: false,
      flowchart: { defaultRenderer: "dagre-wrapper", useMaxWidth: true },
      state: { defaultRenderer: "dagre-wrapper", useMaxWidth: true },
      class: { defaultRenderer: "dagre-wrapper", useMaxWidth: true },
    },
    prepare: (code) => code,
  },
].map((host) => ({ ...host, ...RENDERER_PROFILES.find(({ id }) => id === host.id) }));

const EXAMPLES = new URL("../examples/", import.meta.url);
// None of the examples uses this theme already.
const palette = BUILTIN_PALETTES.find(({ id }) => id === "violet-mist");
const oldest = Object.fromEntries(
  DIAGRAM_CAPABILITIES.map(({ id, minMermaidVersion }) => [id, minMermaidVersion])
);
const isOlder = (a, b) => a.localeCompare(b, "en", { numeric: true }) < 0;

const examples = readdirSync(EXAMPLES)
  .filter((name) => name.endsWith(".mmd"))
  .map((name) => ({ name, code: readFileSync(new URL(name, EXAMPLES), "utf8") }))
  .map((example) => ({ ...example, family: detectDiagram(example.code).family }))
  .filter(({ family }) => family !== "unknown");

async function download(version) {
  const url = `https://registry.npmjs.org/mermaid/-/mermaid-${version}.tgz`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return execFileSync("tar", ["-xzO", "-f", "-", "package/dist/mermaid.min.js"], {
    input: Buffer.from(await response.arrayBuffer()),
    maxBuffer: 2 ** 28,
    encoding: "utf8",
  });
}

/** Runs in the page: the text, the colors and the proportions of a drawing. */
async function draw(code) {
  const host = document.body;
  try {
    host.innerHTML = (await globalThis.mermaid.render("diagram", code)).svg;
  } catch (error) {
    return { error: String(error?.message ?? error).split("\n")[0] };
  }
  const colors = new Set();
  for (const element of host.querySelectorAll("svg *")) {
    const { fill, stroke, color } = getComputedStyle(element);
    for (const value of [fill, stroke, color]) colors.add(value);
  }
  const { width, height } = host.querySelector("svg").viewBox.baseVal;
  for (const style of host.querySelectorAll("style")) style.remove();
  const text = [...host.textContent.replace(/\s/g, "")].sort().join("");
  return { text, colors: [...colors], shape: width / height };
}

/** What a theme did to a diagram that it should not have done. */
function problemsOf(themed, plain, code, version) {
  if (themed.error) return [`does not draw: ${themed.error}`];
  const problems = [];
  const colors = code.match(/#[\da-f]{6}\b/gi).map((hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
    return `rgb(${r}, ${g}, ${b})`;
  });
  const own = colors.filter((color) => !plain.colors.includes(color));
  if (!own.some((color) => themed.colors.includes(color))) problems.push("has no theme color");
  if (themed.text !== plain.text) problems.push("lost or gained text");
  // Mermaid 12 lays some types out in a new way, which an export turns off.
  const isPinned = version.startsWith("12.") && code.includes('"layout": "dagre"');
  const change = Math.abs(Math.log(themed.shape / plain.shape));
  if (!isPinned && change > Math.log(1.6)) problems.push("changed its layout");
  return problems;
}

const browser = await chromium.launch({ executablePath: findChromiumExecutablePath() });
let failures = 0;
const runs = [
  ...versions.map((version) => ({ version, name: `Mermaid ${version}` })),
  ...(isDefaultRun
    ? HOSTS.map((host) => ({ version: host.mermaidVersion, name: host.shortName, host }))
    : []),
];

async function check({ version, name: place, host }) {
  const page = await browser.newPage();
  await page.setContent("<body></body>");
  // Git graphs show random commit IDs.
  await page.evaluate(() => (Math.random = () => 0.5));
  await page.addScriptTag({ content: await download(version) });
  await page.evaluate(() => globalThis.mermaid.initialize({ startOnLoad: false }));
  if (host) {
    await page.evaluate(
      (config) => globalThis.mermaid.initialize({ startOnLoad: false, ...config }),
      host.config
    );
  }
  let drawn = 0;
  for (const { name, code, family } of examples) {
    if (isOlder(version, oldest[family])) continue;
    const exportFor = (target) =>
      generateThemedCode(code, {
        palette,
        diagramFamily: family,
        ...target,
        includeMetaComments: true,
        includeBadge: false,
      });
    const prepare = host?.prepare ?? ((text) => text);
    const plain = await page.evaluate(
      draw,
      prepare(exportFor({ configTarget: "any-version" }).replace(/^%%\{init: .*\}%%$/m, ""))
    );
    if (plain.error) {
      console.log(`${place} cannot draw ${name} without a theme either: ${plain.error}`);
      continue;
    }
    drawn++;
    const targets = host
      ? [{ rendererTarget: host.id }]
      : [{ configTarget: "any-version" }, { configTarget: "legacy" }];
    for (const target of targets) {
      const themed = exportFor(target);
      const drawing = await page.evaluate(draw, prepare(themed));
      const problems = problemsOf(drawing, plain, themed, version);
      const longest = Math.max(...themed.split("\n").map((line) => line.length));
      if (host?.maxLineLength && longest > host.maxLineLength) {
        problems.push(`has a line of ${longest} characters`);
      }
      for (const problem of problems) {
        console.error(
          `${place}, ${name}, ${target.configTarget ?? target.rendererTarget}: ${problem}`
        );
        failures++;
      }
    }
  }
  console.log(
    `${place}${host ? `, Mermaid ${version}` : ""}: ${drawn} examples drawn with a theme`
  );
  await page.close();
}
await Promise.all(runs.map(check));
await browser.close();
console.log(failures === 0 ? "All exports draw as they should." : `${failures} problems.`);
process.exitCode = failures === 0 ? 0 : 1;
