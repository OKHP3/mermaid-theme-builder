import assert from "node:assert/strict";
import { test } from "node:test";
import { findPnpmScripts, findRepoPaths, findUnlisted } from "./lib/doc-references.mjs";

test("finds repository paths in inline code and drops line numbers and anchors", () => {
  const text =
    "See `src/lib/theme-engine.ts:42`, `docs/roadmap.md#now` and `.github/workflows/ci.yml`.";
  assert.deepEqual(findRepoPaths(text), [
    "src/lib/theme-engine.ts",
    "docs/roadmap.md",
    ".github/workflows/ci.yml",
  ]);
});

test("leaves globs, placeholders, outside links, commands and fenced blocks alone", () => {
  const text = [
    "[`docs/other.md`](https://example.com/docs/other.md)",
    "`src/**/*.ts`, `docs/screenshot-vX.Y.Z.jpg`, `docs/<name>.md`, `bash scripts/check-links.sh`",
    "```bash",
    "cat `src/gone.ts`",
    "```",
  ].join("\n");
  assert.deepEqual(findRepoPaths(text), []);
});

test("finds pnpm scripts in inline code and fenced blocks, not built-in commands", () => {
  const text = [
    "Run `pnpm typecheck`, then `pnpm install`.",
    "```bash",
    "PORT=1 BASE_PATH=/ pnpm run build",
    "pnpm exec vitest run",
    "```",
    "A sentence about pnpm versions is not a command.",
  ].join("\n");
  assert.deepEqual(findPnpmScripts(text), ["typecheck", "build"]);
});

test("a script named like a built-in command counts when it is written with run", () => {
  assert.deepEqual(findPnpmScripts("`pnpm run update`"), ["update"]);
});

test("lists the names that an inventory leaves out", () => {
  assert.deepEqual(findUnlisted("| `src/` | `docs/` |", ["`src/`", "`e2e/`"]), ["`e2e/`"]);
});
