#!/usr/bin/env node
/**
 * Draw thousands of real diagrams twice, and list the ones that a change made worse. The examples in
 * this repository are few and tidy, so a change can pass every test and still break a diagram that
 * somebody else wrote.
 *
 *   node scripts/check-real-diagrams.mjs                          this checkout against origin/main
 *   node scripts/check-real-diagrams.mjs --against HEAD~1         against another commit, branch or tag
 *   node scripts/check-real-diagrams.mjs --mermaid 13.0.0,13.1.0  one Mermaid version against another
 *
 * It reads the built engine, so run `node scripts/build-skill-core.mjs` after a change in src/lib. It
 * stops if that is out of date. Version 0.15.0 is the oldest it can compare with, and Mermaid 11 the
 * oldest that draws most of these diagrams.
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
import { isDeepStrictEqual, parseArgs } from "node:util";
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

/** Stop with one line that says what to change. */
function stop(message) {
  console.error(message);
  process.exit(1);
}

const list = (value) => value.split(",").map((item) => item.trim());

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

const quietGit = (...args) =>
  execFileSync("git", ["-C", ROOT, ...args], {
    encoding: "utf8",
    maxBuffer: 2 ** 28,
    stdio: ["ignore", "pipe", "ignore"],
  });

/** The theme engine as another commit has it. */
async function engineAt(ref) {
  let commit;
  try {
    commit = quietGit("rev-parse", "--verify", `${ref}^{commit}`).trim();
  } catch {
    stop(`There is no commit, branch or tag called ${ref} here. Fetch it first.`);
  }
  const file = join(CACHE, `theme-core-${commit}.mjs`);
  mkdirSync(CACHE, { recursive: true });
  if (!existsSync(file)) {
    try {
      writeFileSync(file, quietGit("show", `${commit}:${CORE}`));
    } catch {
      stop(`${ref} has no built theme engine. Version 0.15.0 is the first that does.`);
    }
  }
  return { name: `${ref} (${commit.slice(0, 7)})`, ...(await import(pathToFileURL(file).href)) };
}

async function mermaidBundle(version) {
  const file = join(CACHE, `mermaid-${version}.min.js`);
  if (!existsSync(file)) {
    const url = `https://registry.npmjs.org/mermaid/-/mermaid-${version}.tgz`;
    const response = await fetch(url);
    if (!response.ok) stop(`${url} answered ${response.status}`);
    const archive = Buffer.from(await response.arrayBuffer());
    let code;
    try {
      code = execFileSync("tar", ["-xzO", "-f", "-", "package/dist/mermaid.min.js"], {
        input: archive,
        maxBuffer: 2 ** 28,
        stdio: ["pipe", "pipe", "ignore"],
      });
    } catch {
      stop(`Mermaid ${version} has no single browser file.`);
    }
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
    return {
      labels: report.labels.map(({ text, ratio, level }) => ({
        text,
        ratio,
        fails: level === "fail",
      })),
      unmeasured: report.unmeasured,
    };
  } catch (error) {
    return { error: String(error?.message ?? error).split("\n")[0] };
  } finally {
    clearTimeout(timer);
    document.body.replaceChildren();
  }
}

/** A diagram that never yields also blocks the timer in the page, so this one runs outside it. */
async function drawIn(page, where, drawing) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${where} never finished`)), 40_000);
  });
  try {
    return await Promise.race([page.evaluate(draw, drawing), late]);
  } catch (error) {
    return stop(String(error.message));
  } finally {
    clearTimeout(timer);
  }
}

try {
  execFileSync(process.execPath, [join(ROOT, "scripts/build-skill-core.mjs"), "--check"], {
    stdio: ["ignore", "ignore", "pipe"],
    encoding: "utf8",
  });
} catch (error) {
  stop(`The built theme engine does not match src/lib.\n${error.stderr}`);
}

const limit = Number(options.limit ?? 0);
if (options.limit !== undefined && !(Number.isInteger(limit) && limit > 0)) {
  stop("--limit takes a whole number above zero");
}

const installed = JSON.parse(
  readFileSync(join(ROOT, "node_modules/mermaid/package.json"), "utf8")
).version;
const versions = options.mermaid ? list(options.mermaid) : [installed, installed];
if (versions.length !== 2) stop("--mermaid takes two versions, such as 13.0.0,13.1.0");

const current = {
  name: "this checkout",
  ...(await import(new URL(`../${CORE}`, import.meta.url))),
};
// Two Mermaid versions are compared with one engine, so only Mermaid differs.
const previous = options.mermaid ? current : await engineAt(options.against);

const palettes = list(options.palettes).map((id) => {
  const pair = [previous, current].map((engine) =>
    engine.BUILTIN_PALETTES.find((palette) => palette.id === id)
  );
  if (!pair[1]) stop(`There is no theme called ${id}`);
  if (!pair[0]) console.log(`${previous.name} has no ${id}, so its engine uses the current one.`);
  const [before, after] = [pair[0] ?? pair[1], pair[1]].map((palette) => {
    // Labels outside every shape sit on the page that the theme is made for.
    const page = palette.colors.find(({ key }) => key === "background")?.value;
    return page ? { palette, page } : stop(`The theme ${id} names no page color`);
  });
  return { id, before, after };
});

const all = readDiagrams(options.diagrams ? resolve(options.diagrams) : downloadDiagrams());
const diagrams = sample(all, limit);
if (diagrams.length === 0) stop("No diagrams found");

const themed = (engine, palette, code) =>
  engine.generateThemedCode(code, {
    palette,
    diagramFamily: engine.detectDiagram(code).family,
    includeMetaComments: false,
    includeBadge: false,
  });

const jobs = [];
for (const { where, code } of diagrams) {
  for (const { id, before, after } of palettes) {
    const job = {
      where,
      palette: id,
      before: { code: themed(previous, before.palette, code), canvasColor: before.page },
      after: { code: themed(current, after.palette, code), canvasColor: after.page },
    };
    if (versions[0] !== versions[1] || !isDeepStrictEqual(job.before, job.after)) jobs.push(job);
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
let repaired = 0;
let improved = 0;
if (jobs.length > 0) {
  const browser = await chromium.launch({ executablePath: findChromiumExecutablePath() });
  const legibility = await legibilityBundle();
  const bundles = await Promise.all(versions.map(mermaidBundle));
  const queue = [...jobs];
  const failing = ({ labels }) => labels.filter(({ fails }) => fails).length;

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
        const before = await drawIn(pages[0], job.where, job.before);
        const after = await drawIn(pages[1], job.where, job.after);
        if (before.error && after.error) refused++;
        else if (before.error) repaired++;
        const worse = regressions(before, after);
        if (worse.length > 0) problems.push(`${job.where}, ${job.palette}: ${worse.join(", ")}`);
        else if (!before.error && !after.error && failing(after) < failing(before)) improved++;
      }
    })
  );
  await browser.close();
}

problems.sort();
for (const problem of problems.slice(0, LISTED)) console.error(problem);
if (problems.length > LISTED) console.error(`and ${problems.length - LISTED} more`);
if (jobs.length === 0) {
  console.log("Both sides write the same code, so there was nothing to draw.");
} else {
  console.log(
    `${jobs.length} cases drawn twice: ${problems.length} worse, ${improved} better, ` +
      `${repaired} that only draw after, ${refused} that Mermaid refuses both times.`
  );
}
process.exitCode = problems.length === 0 ? 0 : 1;
// Mermaid's fixtures hold some broken diagrams on purpose, but never this many.
if (options.mermaid && refused + repaired > jobs.length / 2) {
  console.error(`Mermaid ${versions[0]} drew less than half of them, so this says little.`);
  process.exitCode = 1;
}
