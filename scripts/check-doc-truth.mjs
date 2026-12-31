#!/usr/bin/env node
/**
 * check-doc-truth.mjs
 *
 * CI-safe truth-check that reads canonical source files and fails loudly when
 * documentation claims disagree with them.
 *
 * Checks:
 *   1. package.json "version"  vs  version string in index.html <meta name="description">
 *   2. README diagram-family count  vs  DIAGRAM_CAPABILITIES array length
 *      in src/data/mermaid-capabilities.ts
 *   3. README skill count (catalog comment)  vs  SKILL.md count under skills/
 *   4. README TypeScript version  vs  typescript devDependency in package.json
 *   5. README and replit.md stack versions  vs  the pins
 *   6. Paths and pnpm scripts named in the current guidance  vs  the repository
 *   7. AGENTS.md inventory  vs  the top-level folders and workflows
 *
 * On mismatch, prints a diff-style report (expected vs found, which files,
 * how to fix) and exits 1.
 * On clean pass, exits 0.
 *
 * Usage:
 *   node scripts/check-doc-truth.mjs
 *   pnpm run check:doc-truth
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  findInventoryPaths,
  findPnpmScripts,
  findRepoPaths,
  findStackVersions,
  findTreeWorkflows,
  readStackPins,
  updateStackVersions,
} from "./lib/doc-references.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const errors = [];

function pass(label, detail) {
  console.log(`  ✓  ${label}${detail ? `  (${detail})` : ""}`);
}

function fail(label, expected, found, hints = []) {
  const lines = [
    `  ✗  ${label}`,
    `       expected : ${expected}`,
    `       found    : ${found}`,
    ...hints.map((h) => `       hint     : ${h}`),
  ];
  const msg = lines.join("\n");
  errors.push(msg);
  console.error(msg);
}

// ---------------------------------------------------------------------------
// Load source files
// ---------------------------------------------------------------------------

const pkg = JSON.parse(read("package.json"));
const indexHtml = read("index.html");
const readme = read("README.md");
const capabilitiesTs = read("src/data/mermaid-capabilities.ts");

console.log("\nRunning documentation truth checks…\n");

// ---------------------------------------------------------------------------
// 1. package.json version vs index.html <meta name="description"> version
//
//    The description meta tag is the primary human-readable version surface
//    in the HTML shell.  It must match package.json so search engines, share
//    previews, and the skills catalog all agree on the current release.
// ---------------------------------------------------------------------------

const pkgVersion = pkg.version; // e.g. "0.6.1"

// Match both attribute orderings: name="description" content="..." and vice-versa
const htmlDescContent =
  indexHtml.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] ??
  indexHtml.match(/<meta\s+content="([^"]*)"\s+name="description"/i)?.[1] ??
  null;

const htmlVersion = htmlDescContent?.match(/v(\d+\.\d+\.\d+)/)?.[1] ?? null;

if (htmlVersion === null) {
  fail(
    'index.html <meta name="description"> version',
    `v${pkgVersion}`,
    "(no vX.Y.Z pattern found in description content)",
    ['Add a "vX.Y.Z" version string to the description meta tag content in index.html']
  );
} else if (htmlVersion !== pkgVersion) {
  fail(
    'index.html <meta name="description"> version',
    `${pkgVersion}  (package.json)`,
    `${htmlVersion}  (index.html description)`,
    [
      `In index.html, update the description meta content version from v${htmlVersion} to v${pkgVersion}`,
    ]
  );
} else {
  pass('index.html <meta name="description"> version', `v${pkgVersion}`);
}

// ---------------------------------------------------------------------------
// 2. README diagram-family count vs DIAGRAM_CAPABILITIES array length
//
//    The README features bullet says "**N diagram families**".
//    The canonical count is the number of entries in the DIAGRAM_CAPABILITIES
//    array in src/data/mermaid-capabilities.ts (not including CAPABILITY_GAPS).
// ---------------------------------------------------------------------------

// Extract "**31 diagram families**" → 31
const readmeFamilyMatch = readme.match(/\*\*(\d+)\s+diagram\s+famil(?:y|ies)\*\*/i);
const readmeFamilyCount = readmeFamilyMatch ? parseInt(readmeFamilyMatch[1], 10) : null;

// Count id: occurrences in the DIAGRAM_CAPABILITIES array body only
// (slice between array declaration and getCapabilityById export)
const capsBodyStart = capabilitiesTs.indexOf("export const DIAGRAM_CAPABILITIES");
const capsBodyEnd = capabilitiesTs.indexOf("export function getCapabilityById");
const capabilitiesBody =
  capsBodyStart >= 0 && capsBodyEnd > capsBodyStart
    ? capabilitiesTs.slice(capsBodyStart, capsBodyEnd)
    : "";

const actualFamilyCount =
  capabilitiesBody === "" ? null : (capabilitiesBody.match(/\bid:\s*["']/g) ?? []).length;

if (actualFamilyCount === null) {
  fail(
    "README diagram-family count",
    "(could not locate DIAGRAM_CAPABILITIES array in mermaid-capabilities.ts)",
    String(readmeFamilyCount ?? "(not found in README)"),
    ["Check that DIAGRAM_CAPABILITIES is still exported from src/data/mermaid-capabilities.ts"]
  );
} else if (readmeFamilyCount === null) {
  fail(
    "README diagram-family count",
    `${actualFamilyCount}  (mermaid-capabilities.ts)`,
    "(no '**N diagram families**' pattern found in README)",
    [`Add a '**${actualFamilyCount} diagram families**' bullet to the README Features section`]
  );
} else if (readmeFamilyCount !== actualFamilyCount) {
  fail(
    "README diagram-family count",
    `${actualFamilyCount}  (DIAGRAM_CAPABILITIES entries in mermaid-capabilities.ts)`,
    `${readmeFamilyCount}  (README "**N diagram families**" claim)`,
    [
      `In README.md, update "**${readmeFamilyCount} diagram families**" → "**${actualFamilyCount} diagram families**"`,
    ]
  );
} else {
  pass("README diagram-family count", `${actualFamilyCount} families`);
}

// ---------------------------------------------------------------------------
// 3. README skill count (catalog comment) vs SKILL.md count under skills/
//
//    The auto-generated catalog section contains a comment:
//      <!-- Generated: … | Skills: 10 | … -->
//    The canonical count is the number of subdirectories under skills/ that
//    contain a SKILL.md file.
// ---------------------------------------------------------------------------

// Extract "Skills: 10" from the generated catalog comment
const readmeSkillMatch = readme.match(/Skills:\s*(\d+)\s*[|\s]/i);
const readmeSkillCount = readmeSkillMatch ? parseInt(readmeSkillMatch[1], 10) : null;

// Count actual SKILL.md files under skills/*/SKILL.md
const skillsDir = resolve(root, "skills");
let actualSkillCount = 0;
try {
  for (const entry of readdirSync(skillsDir)) {
    const entryPath = resolve(skillsDir, entry);
    if (!statSync(entryPath).isDirectory()) continue;
    try {
      statSync(resolve(entryPath, "SKILL.md"));
      actualSkillCount++;
    } catch {
      // subdirectory has no SKILL.md — skip
    }
  }
} catch {
  // skills/ directory doesn't exist — actualSkillCount stays 0
}

if (readmeSkillCount === null) {
  fail(
    "README skill count",
    `${actualSkillCount}  (SKILL.md files under skills/)`,
    "(no 'Skills: N' pattern found in README catalog comment)",
    [
      "Regenerate the skills catalog section: python .agents/skills/okhp3-skill-cataloger/scripts/gen-skills-readme.py",
    ]
  );
} else if (readmeSkillCount !== actualSkillCount) {
  fail(
    "README skill count",
    `${actualSkillCount}  (SKILL.md files under skills/)`,
    `${readmeSkillCount}  (README catalog comment 'Skills: N')`,
    [
      "Regenerate the skills catalog section: python .agents/skills/okhp3-skill-cataloger/scripts/gen-skills-readme.py",
    ]
  );
} else {
  pass("README skill count", `${actualSkillCount} skills`);
}

// ---------------------------------------------------------------------------
// 4. README TypeScript version vs package.json devDependencies
//
//    The README Tech Stack table says "TypeScript X.Y".
//    The canonical source is the typescript devDependency in package.json.
//    We compare major.minor only (ignoring patch and range prefix).
// ---------------------------------------------------------------------------

// Extract major.minor from README Tech Stack table: "TypeScript 7.0"
const readmeTsMatch = readme.match(/TypeScript\s+(\d+\.\d+)(?:\s|\b|$)/i);
const readmeTsVersion = readmeTsMatch?.[1] ?? null; // e.g. "7.0"

// Extract major.minor from package.json: "~7.0.2" → "7.0"
const pkgTsRaw = pkg.devDependencies?.typescript ?? null; // e.g. "~7.0.2"
const pkgTsVersion = pkgTsRaw?.match(/(\d+\.\d+)/)?.[1] ?? null; // e.g. "7.0"

if (pkgTsVersion === null) {
  fail(
    "README TypeScript version",
    "(typescript not found in devDependencies)",
    readmeTsVersion ?? "(not found in README)",
    ["Add typescript to devDependencies in package.json"]
  );
} else if (readmeTsVersion === null) {
  fail(
    "README TypeScript version",
    `${pkgTsVersion}  (package.json devDependencies: "${pkgTsRaw}")`,
    "(no 'TypeScript N.N' pattern found in README Tech Stack table)",
    [`Add "TypeScript ${pkgTsVersion}" to the Tech Stack table in README.md`]
  );
} else if (readmeTsVersion !== pkgTsVersion) {
  fail(
    "README TypeScript version",
    `${pkgTsVersion}  (package.json devDependencies: "${pkgTsRaw}")`,
    `${readmeTsVersion}  (README Tech Stack table)`,
    [
      `In README.md Tech Stack table, update "TypeScript ${readmeTsVersion}" → "TypeScript ${pkgTsVersion}"`,
    ]
  );
} else {
  pass("README TypeScript version", `TypeScript ${pkgTsVersion}`);
}

// ---------------------------------------------------------------------------
// 5. Stack versions in README.md and replit.md vs the pins
// ---------------------------------------------------------------------------

const pins = readStackPins(pkg, read("pnpm-workspace.yaml"));
const stackFiles = {
  "README.md": [...pins.keys()],
  "replit.md": ["React", "Vite", "Tailwind CSS", "TypeScript", "Mermaid.js"],
};
for (const [file, labels] of Object.entries(stackFiles)) {
  if (process.argv.includes("--fix")) {
    writeFileSync(resolve(root, file), updateStackVersions(read(file), pins));
  }
  const claims = findStackVersions(read(file));
  const absent = labels.filter((label) => !claims.some(([name]) => name === label));
  const wrong = claims.filter(([label, version]) => pins.get(label) !== version);
  if (absent.length > 0) {
    fail(
      `${file} stack versions`,
      'each version written as "React X.Y.Z"',
      `no ${absent.join(", ")}`
    );
  }
  for (const [label, version] of wrong) {
    fail(`${file} ${label} version`, pins.get(label) ?? "(no pin found)", version, [
      "Run: node scripts/check-doc-truth.mjs --fix",
    ]);
  }
  if (absent.length === 0 && wrong.length === 0) {
    pass(`${file} stack versions`, `${claims.length} match the pins`);
  }
}

// ---------------------------------------------------------------------------
// 6. Paths and pnpm scripts named in the current guidance
//
//    Dated records keep the names that were true on their own date, so they are
//    skipped. Everything else in docs/ and standards/ is read as current.
// ---------------------------------------------------------------------------

const DATED_RECORDS = [
  /-\d{4}-\d{2}-\d{2}\.md$/,
  /closeout/,
  /^docs\/(?:equilibrium-review-v1-readiness|evidence-log|forge-conformance-report|frontmatter-compatibility-findings|market-research|mermaid-12-3-review|mermaid-13-review|promotion-strategy|prototype-to-product-retrospective|release-plan|technical-debt-register|technology-version-report)/,
];

function markdownIn(dir) {
  return readdirSync(resolve(root, dir))
    .filter((name) => name.endsWith(".md"))
    .map((name) => `${dir}/${name}`);
}

const currentGuidance = [
  "AGENTS.md",
  "CONTRIBUTING.md",
  "README.md",
  "replit.md",
  ".github/copilot-instructions.md",
  ...markdownIn("docs"),
  ...markdownIn("standards"),
  ...markdownIn(".agents/memory"),
].filter((file) => !DATED_RECORDS.some((pattern) => pattern.test(file)));

// Named on purpose although they are not in the repository.
const ALLOWED_MISSING = new Set([
  ".github/skills/", // README.md: where GitHub Copilot looks for skills in the reader's own project
  "docs/archive/", // AGENTS.md 3.7: an optional place to file old notes
  // AGENTS.md section 5 lists retired workflows. Both were removed. The section
  // is shared with sister repositories, so it changes in all of them together.
  ".github/workflows/deploy-mermaid-theme-builder.yml",
  ".github/workflows/pages.yml",
  "docs/evidence-log-v061.md", // docs/roadmap.md: a v0.6.1 record that was never committed
]);

// Ask git, not the disk: names keep their exact case, and ignored files don't count.
const gitFiles = (...args) =>
  execFileSync("git", ["ls-files", "-z", ...args], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
const repoPaths = new Set();
for (const file of gitFiles("--cached", "--others", "--exclude-standard")) {
  if (!existsSync(resolve(root, file))) continue;
  repoPaths.add(file);
  for (let at = file.lastIndexOf("/"); at > 0; at = file.lastIndexOf("/", at - 1)) {
    repoPaths.add(file.slice(0, at));
  }
}
const inRepo = (path) => repoPaths.has(path.replace(/\/$/, ""));
// docs/agent-quickstart.md gives commands to run inside the skill's own folder.
const inSkill = (file, path) =>
  file === "docs/agent-quickstart.md" && inRepo(`skills/okhp3-mermaid-theme-builder/${path}`);

let referenceErrors = 0;
for (const file of currentGuidance) {
  const text = read(file);
  for (const path of findRepoPaths(text)) {
    if (ALLOWED_MISSING.has(path) || inRepo(path) || inSkill(file, path)) continue;
    referenceErrors++;
    fail(`${file} names a path that does not exist`, "an existing file or folder", path, [
      "Correct the path, or remove the sentence if the file is gone",
    ]);
  }
  for (const script of findPnpmScripts(text)) {
    if (pkg.scripts[script]) continue;
    referenceErrors++;
    fail(`${file} names a pnpm script that does not exist`, "a script in package.json", script);
  }
}
if (referenceErrors === 0) {
  pass("Paths and pnpm scripts in current guidance", `${currentGuidance.length} files`);
}

// ---------------------------------------------------------------------------
// 7. AGENTS.md inventory vs the top-level folders and workflows
// ---------------------------------------------------------------------------

const agents = read("AGENTS.md");
const inventory = agents.match(/#### 2\.2\.1[\s\S]*?\n---\n/)?.[0] ?? "";
const tree = agents.match(/```\n<repo-root>\/[\s\S]*?```/)?.[0] ?? "";

const listedPaths = findInventoryPaths(inventory);
const listedWorkflows = findTreeWorkflows(tree);

const topFolders = [
  ...new Set(
    gitFiles()
      .filter((file) => file.includes("/"))
      .map((file) => file.split("/")[0])
  ),
];
const workflows = readdirSync(resolve(root, ".github/workflows")).filter((name) =>
  /\.ya?ml$/.test(name)
);
const inventoryProblems = [
  ...topFolders
    .filter((name) => !listedPaths.some((path) => path.startsWith(`${name}/`)))
    .map((name) => `${name}/ has no row`),
  ...workflows
    .filter((name) => !listedWorkflows.includes(name))
    .map((name) => `${name} is not in the tree`),
  ...listedPaths.filter((path) => !inRepo(path)).map((path) => `${path} does not exist`),
  ...listedWorkflows
    .filter((name) => !workflows.includes(name))
    .map((name) => `${name} does not exist`),
];
if (inventoryProblems.length > 0) {
  fail(
    "AGENTS.md inventory",
    "Section 2.2.1 and the Section 2 tree match the top-level folders and workflows",
    inventoryProblems.join("; "),
    ["Add a line that says what it is for, or remove the line of something that is gone"]
  );
} else {
  pass(
    "AGENTS.md inventory",
    `${topFolders.length} folders and ${workflows.length} workflows listed`
  );
}

// ---------------------------------------------------------------------------
// Result
// ---------------------------------------------------------------------------

console.log("");

if (errors.length > 0) {
  console.error(
    `doc-truth: ${errors.length} mismatch${errors.length === 1 ? "" : "es"} found — fix the above before merging.\n`
  );
  process.exit(1);
}

console.log("doc-truth: all checks passed. ✓\n");
