#!/usr/bin/env node
/**
 * Draw every example with a theme in the Mermaid versions that hosts still run. The app bundles
 * only the newest one, so the unit tests cannot see what an export looks like elsewhere.
 *
 *   node scripts/check-older-mermaid.mjs            the last release of Mermaid 10, 11 and 12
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
  detectDiagram,
  generateThemedCode,
} from "../skills/okhp3-mermaid-theme-builder/scripts/lib/theme-core.mjs";

const versions = process.argv.slice(2);
if (versions.length === 0) versions.push("10.9.8", "11.17.2", "12.4.1");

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
for (const version of versions) {
  const page = await browser.newPage();
  await page.setContent("<body></body>");
  // Git graphs show random commit IDs.
  await page.evaluate(() => (Math.random = () => 0.5));
  await page.addScriptTag({ content: await download(version) });
  await page.evaluate(() => globalThis.mermaid.initialize({ startOnLoad: false }));
  let drawn = 0;
  for (const { name, code, family } of examples) {
    if (isOlder(version, oldest[family])) continue;
    const exportFor = (configTarget) =>
      generateThemedCode(code, {
        palette,
        diagramFamily: family,
        configTarget,
        includeMetaComments: true,
        includeBadge: false,
      });
    const plain = await page.evaluate(
      draw,
      exportFor("any-version").replace(/^%%\{init: .*\}%%$/m, "")
    );
    if (plain.error) {
      console.log(`Mermaid ${version} cannot draw ${name} without a theme either: ${plain.error}`);
      continue;
    }
    drawn++;
    for (const configTarget of ["any-version", "legacy"]) {
      const themed = exportFor(configTarget);
      const drawing = await page.evaluate(draw, themed);
      for (const problem of problemsOf(drawing, plain, themed, version)) {
        console.error(`Mermaid ${version}, ${name}, ${configTarget}: ${problem}`);
        failures++;
      }
    }
  }
  console.log(`Mermaid ${version}: ${drawn} examples drawn with a theme`);
  await page.close();
}
await browser.close();
console.log(failures === 0 ? "All exports draw as they should." : `${failures} problems.`);
process.exitCode = failures === 0 ? 0 : 1;
