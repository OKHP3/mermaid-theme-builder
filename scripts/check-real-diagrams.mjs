#!/usr/bin/env node
/**
 * Draw thousands of real diagrams twice, and list the ones that a change made worse. The examples in
 * this repository are few and tidy, so a change can pass every test and still break a diagram that
 * somebody else wrote.
 *
 *   node scripts/check-real-diagrams.mjs                          this checkout against origin/main
 *   node scripts/check-real-diagrams.mjs --against v0.14.0        against another commit, branch or tag
 *   node scripts/check-real-diagrams.mjs --mermaid 13.0.0,13.1.0  one Mermaid version against another
 *
 *   --palettes ocean-depth,slate-ember   themes to use (the default is one light and one dark)
 *   --limit 300                          an even sample, for a quick look
 *   --diagrams <folder>                  your own .mmd and .md files instead of Mermaid's
 *
 * The diagrams are Mermaid's own test fixtures and documentation, at a fixed commit. They are
 * downloaded once to node_modules/.cache and never added to this repository. Needs the network.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { build } from "vite";
import { findChromiumExecutablePath } from "./find-chromium.mjs";
import { diagramsIn, regressions, sample, unique } from "./lib/real-diagrams.mjs";

const MERMAID_COMMIT = "8816152368322bfe6c617ceeafe4269b9c83e7ee";
const MERMAID_FOLDERS = ["e2e/diagrams", "packages/docs", "v13/docs"];
const CORE = "skills/okhp3-mermaid-theme-builder/scripts/lib/theme-core.mjs";
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CACHE = join(ROOT, "node_modules/.cache/real-diagrams");
const PAGES = 4;
const LISTED = 40;

const { values: options } = parseArgs({
  options: {
    against: { type: "string", default: "origin/main" },
    mermaid: { type: "string" },
    palettes: { type: "string", default: "ocean-depth,slate-ember" },
    limit: { type: "string" },
    diagrams: { type: "string" },
  },
});

const git = (folder, ...args) =>
  execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", maxBuffer: 2 ** 28 });

/** Mermaid's repository at the fixed commit, with only the folders that hold diagrams. */
function downloadDiagrams() {
  const folder = join(CACHE, MERMAID_COMMIT);
  const done = join(folder, ".git", "real-diagrams-complete");
  if (existsSync(done)) return folder;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  git(folder, "init", "--quiet");
  git(folder, "remote", "add", "origin", "https://github.com/mermaid-js/mermaid.git");
  git(folder, "sparse-checkout", "set", ...MERMAID_FOLDERS);
  git(folder, "fetch", "--quiet", "--depth", "1", "--filter=blob:none", "origin", MERMAID_COMMIT);
  git(folder, "checkout", "--quiet", "FETCH_HEAD");
  writeFileSync(done, "");
  return folder;
}

function readDiagrams(folder) {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter(
      (path) => /\.(mmd|mermaid|md)$/.test(path) && !/(^|\/)(node_modules|\.git)\//.test(path)
    )
    .sort();
  return unique(
    files.flatMap((path) => diagramsIn(path, readFileSync(join(folder, path), "utf8")))
  );
}

/** The theme engine as another commit has it. */
async function engineAt(ref) {
  const commit = git(ROOT, "rev-parse", "--verify", `${ref}^{commit}`).trim();
  const file = join(CACHE, `theme-core-${commit}.mjs`);
  mkdirSync(CACHE, { recursive: true });
  if (!existsSync(file)) writeFileSync(file, git(ROOT, "show", `${commit}:${CORE}`));
  return { name: `${ref} (${commit.slice(0, 7)})`, ...(await import(pathToFileURL(file).href)) };
}

async function mermaidBundle(version) {
  const file = join(CACHE, `mermaid-${version}.min.js`);
  if (!existsSync(file)) {
    const url = `https://registry.npmjs.org/mermaid/-/mermaid-${version}.tgz`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    const code = execFileSync("tar", ["-xzO", "-f", "-", "package/dist/mermaid.min.js"], {
      input: Buffer.from(await response.arrayBuffer()),
      maxBuffer: 2 ** 28,
    });
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(file, code);
  }
  return readFileSync(file, "utf8");
}

/** The app's own contrast check, as a script for the page. */
async function legibilityBundle() {
  const [{ output }] = await build({
    configFile: false,
    logLevel: "error",
    root: ROOT,
    resolve: { alias: { "@": join(ROOT, "src") } },
    build: {
      write: false,
      minify: false,
      lib: {
        entry: join(ROOT, "src/lib/legibility.ts"),
        formats: ["iife"],
        name: "legibility",
      },
    },
  });
  return output[0].code;
}

/** Runs in the page. */
async function draw({ code, canvasColor }) {
  let timer;
  try {
    const { svg } = await Promise.race([
      globalThis.mermaid.render("diagram", code),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("took more than 20 seconds")), 20_000);
      }),
    ]);
    document.body.style.background = canvasColor;
    document.body.innerHTML = svg;
    const report = globalThis.legibility.measureSvgLegibility(document.querySelector("svg"), {
      canvasColor,
    });
    const ratios = report.labels.map(({ ratio }) => ratio);
    return {
      labels: report.total + report.unmeasured,
      failing: report.failing,
      lowest: ratios.length ? Math.min(...ratios) : 21,
      unmeasured: report.unmeasured,
    };
  } catch (error) {
    return { error: String(error?.message ?? error).split("\n")[0] };
  } finally {
    clearTimeout(timer);
    document.body.replaceChildren();
  }
}

const installed = JSON.parse(
  readFileSync(join(ROOT, "node_modules/mermaid/package.json"), "utf8")
).version;
const versions = options.mermaid?.split(",") ?? [installed, installed];
if (versions.length !== 2) throw new Error("--mermaid takes two versions, such as 13.0.0,13.1.0");

const current = {
  name: "this checkout",
  ...(await import(new URL(`../${CORE}`, import.meta.url))),
};
// Two Mermaid versions are compared with one engine, so only Mermaid differs.
const previous = options.mermaid ? current : await engineAt(options.against);

const palettes = options.palettes.split(",").map((id) => {
  const pair = [previous, current].map((engine) =>
    engine.BUILTIN_PALETTES.find((palette) => palette.id === id)
  );
  if (!pair[1]) throw new Error(`There is no theme called ${id}`);
  // Labels outside every shape sit on the page that the theme is made for.
  const page = pair[1].colors.find(({ key }) => key === "background")?.value;
  if (!page) throw new Error(`The theme ${id} names no page color`);
  return { id, page, before: pair[0] ?? pair[1], after: pair[1] };
});

const all = readDiagrams(options.diagrams ? resolve(options.diagrams) : downloadDiagrams());
const diagrams = sample(all, Number(options.limit ?? 0));
if (diagrams.length === 0) throw new Error("No diagrams found");

const themed = (engine, palette, code) =>
  engine.generateThemedCode(code, {
    palette,
    diagramFamily: engine.detectDiagram(code).family,
    includeMetaComments: false,
    includeBadge: false,
  });

const jobs = [];
for (const { where, code } of diagrams) {
  for (const { id, page, before, after } of palettes) {
    const job = {
      where,
      palette: id,
      canvasColor: page,
      before: themed(previous, before, code),
      after: themed(current, after, code),
    };
    if (versions[0] !== versions[1] || job.before !== job.after) jobs.push(job);
  }
}
console.log(
  `${diagrams.length} diagrams, themes: ${palettes.map(({ id }) => id).join(", ")}. ` +
    (options.mermaid
      ? `Mermaid ${versions[0]} against ${versions[1]}.`
      : `${previous.name} against ${current.name}: the code differs in ${jobs.length} of ` +
        `${diagrams.length * palettes.length} cases, and only those are drawn.`)
);

const problems = [];
let refused = 0;
let improved = 0;
if (jobs.length > 0) {
  const browser = await chromium.launch({ executablePath: findChromiumExecutablePath() });
  const legibility = await legibilityBundle();
  const bundles = await Promise.all(versions.map(mermaidBundle));
  const queue = [...jobs];

  async function openPage(bundle) {
    const page = await browser.newPage();
    // Some of the diagrams name images on other sites. Nothing here may load them.
    await page.route("**/*", (route) => route.abort());
    await page.setContent("<body></body>");
    // Git graphs show random commit IDs.
    await page.evaluate(() => (Math.random = () => 0.5));
    await page.addScriptTag({ content: bundle });
    await page.addScriptTag({ content: legibility });
    await page.evaluate(() =>
      globalThis.mermaid.initialize({ startOnLoad: false, securityLevel: "strict" })
    );
    return page;
  }

  await Promise.all(
    Array.from({ length: PAGES }, async () => {
      const pages = [await openPage(bundles[0])];
      pages.push(versions[0] === versions[1] ? pages[0] : await openPage(bundles[1]));
      for (let job = queue.shift(); job; job = queue.shift()) {
        const { canvasColor } = job;
        const before = await pages[0].evaluate(draw, { code: job.before, canvasColor });
        const after = await pages[1].evaluate(draw, { code: job.after, canvasColor });
        if (before.error && after.error) refused++;
        const worse = regressions(before, after);
        if (worse.length > 0) problems.push(`${job.where}, ${job.palette}: ${worse.join(", ")}`);
        else if (!after.error && (before.error || after.failing < before.failing)) improved++;
      }
    })
  );
  await browser.close();
}

problems.sort();
for (const problem of problems.slice(0, LISTED)) console.error(problem);
if (problems.length > LISTED) console.error(`and ${problems.length - LISTED} more`);
console.log(
  `${jobs.length} cases drawn twice: ${problems.length} worse, ${improved} better, ` +
    `${refused} that Mermaid refuses both times.`
);
process.exitCode = problems.length === 0 ? 0 : 1;
