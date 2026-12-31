import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findInventoryPaths,
  findPnpmScripts,
  findRepoPaths,
  findStackVersions,
  findTreeWorkflows,
  readStackPins,
  updateStackVersions,
} from "./lib/doc-references.mjs";

test("finds repository paths in inline code and drops line numbers and anchors", () => {
  const text =
    "See `src/lib/theme-engine.ts:42`, `docs/roadmap.md#now` and `.github/workflows/ci.yml`.";
  assert.deepEqual(findRepoPaths(text), [
    "src/lib/theme-engine.ts",
    "docs/roadmap.md",
    ".github/workflows/ci.yml",
  ]);
});

test("leaves globs, placeholders, outside links and other fenced text alone", () => {
  const text = [
    "[`docs/other.md`](https://example.com/docs/other.md)",
    "`src/**/*.ts`, `docs/screenshot-vX.Y.Z.jpg`, `docs/<name>.md`",
    "```bash",
    "cat `src/gone.ts`",
    "```",
  ].join("\n");
  assert.deepEqual(findRepoPaths(text), []);
});

test("finds the script file that a command runs, inline or fenced", () => {
  const text = [
    "Run `bash scripts/a.sh --fix`.",
    "```sh",
    "node scripts/b.mjs --check",
    "node --test scripts/c.test.mjs",
    "```",
  ].join("\n");
  assert.deepEqual(findRepoPaths(text), ["scripts/a.sh", "scripts/b.mjs", "scripts/c.test.mjs"]);
});

test("a longer fence can hold a shorter one", () => {
  const text = ["````md", "```js", "`src/in.ts`", "```", "````", "`src/out.ts`"].join("\n");
  assert.deepEqual(findRepoPaths(text), ["src/out.ts"]);
});

test("finds pnpm scripts in inline code and fenced blocks, not built-in commands", () => {
  const text = [
    "Run `pnpm typecheck`, then `pnpm install` or `pnpm remove x`.",
    "`pnpm check:*`, `pnpm run <script>`, `pnpm run`, `pnpm vitest run`",
    "```bash",
    "PORT=1 BASE_PATH=/ pnpm run build",
    "pnpm exec vitest run",
    "# pnpm is required",
    "pnpm install && pnpm serve &",
    "```",
    "A sentence about pnpm versions is not a command.",
  ].join("\n");
  assert.deepEqual(findPnpmScripts(text), ["typecheck", "build", "serve"]);
});

test("a script named like a built-in command counts when it is written with run", () => {
  assert.deepEqual(findPnpmScripts("`pnpm run update`"), ["update"]);
});

test("reads whole workflow names from the tree and paths from the inventory", () => {
  const tree = [
    "|   |-- workflows/",
    "|   |   |-- skill-tests.yml   tests",
    "|   |   +-- ci.yml",
    "|   |-- dependabot.yml",
  ].join("\n");
  assert.deepEqual(findTreeWorkflows(tree), ["skill-tests.yml", "ci.yml"]);
  assert.deepEqual(findInventoryPaths("| Directory |\n| `src/` | `x` |\n| `docs/` | y |"), [
    "src/",
    "docs/",
  ]);
});

test("reads pins from package.json and the catalog, then finds and updates them", () => {
  const pins = readStackPins(
    {
      packageManager: "pnpm@12.31.0+sha512.abc",
      dependencies: { react: "catalog:", mermaid: "13.0.0" },
      devDependencies: { "@playwright/test": "1.66.1" },
    },
    'catalog:\n  react: 19.3.1\n  "@vitejs/plugin-react": 6.3.1\n  vite: 8.4.6\n'
  );
  assert.equal(pins.get("pnpm"), "12.31.0");
  assert.equal(pins.get("React"), "19.3.1");
  assert.equal(pins.get("Vite"), "8.4.6");
  assert.equal(pins.get("Vitest"), null);

  const text = "React 18.0.0 + Vite 8.4.6, Vitest 5.1.2, Mermaid 12.1.0 in Notion";
  assert.deepEqual(findStackVersions(text), [
    ["React", "18.0.0"],
    ["Vite", "8.4.6"],
    ["Vitest", "5.1.2"],
  ]);
  assert.equal(
    updateStackVersions(text, pins),
    "React 19.3.1 + Vite 8.4.6, Vitest 5.1.2, Mermaid 12.1.0 in Notion"
  );
});
