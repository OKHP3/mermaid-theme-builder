import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { annotation, jobSummary } from "./check-theme-action.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const script = join(here, "check-theme-action.mjs");
const apply = resolve(here, "../skills/okhp3-mermaid-theme-builder/scripts/check-drift.mjs");
const PLAIN = "# Plan\n\n```mermaid\nflowchart LR\n  A --> B\n```\n";

function inFolder(files, body) {
  const cwd = mkdtempSync(join(tmpdir(), "theme-action-"));
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(cwd, name), text);
    const run = (inputs) => {
      const summary = join(cwd, "summary.txt");
      writeFileSync(summary, "");
      const env = { PATH: process.env.PATH, GITHUB_STEP_SUMMARY: summary };
      for (const [key, value] of Object.entries(inputs)) env[`INPUT_${key.toUpperCase()}`] = value;
      const result = spawnSync(process.execPath, [script], { cwd, env, encoding: "utf8" });
      return { ...result, summary: readFileSync(summary, "utf8") };
    };
    return body(run, cwd);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test("marks a diagram without the theme and fails", () => {
  inFolder({ "plan.md": PLAIN }, (run, cwd) => {
    const result = run({ theme: "ocean-depth", paths: ".", renderer: "" });
    assert.equal(result.status, 1);
    assert.match(
      result.stdout,
      /^::error file=plan\.md,line=\d+,title=Mermaid theme::This diagram has no theme\.$/m
    );
    assert.match(result.summary, /0 of 1 diagrams match/);
    assert.match(result.summary, /\| plan\.md \| \d+ \| flowchart \| no theme \|/);
    assert.equal(readFileSync(join(cwd, "plan.md"), "utf8"), PLAIN);
  });
});

test("passes once the diagram has the theme", () => {
  inFolder({ "plan.md": PLAIN }, (run, cwd) => {
    const args = [apply, "--theme", "ocean-depth", "--renderer", "github", "--fix", "plan.md"];
    spawnSync(process.execPath, args, { cwd });
    const result = run({ theme: "ocean-depth", renderer: "github" });
    assert.equal(result.status, 0, result.stdout);
    assert.doesNotMatch(result.stdout, /::error/);
    assert.match(result.summary, /1 of 1 diagrams match/);
  });
});

test("checks a centered pie against the version that the host runs", () => {
  const pie = '```mermaid\n%%{init: {"pie": {"legendPosition": "center"}}}%%\npie\n  "A": 1\n```\n';
  inFolder({ "pie.md": pie }, (run, cwd) => {
    const host = ["--renderer", "confluence", "--mermaid-version", "12.1.0"];
    const args = [apply, "--theme", "ocean-depth", ...host, "--fix", "pie.md"];
    spawnSync(process.execPath, args, { cwd });
    const inputs = { theme: "ocean-depth", renderer: "confluence" };
    assert.equal(run({ ...inputs, "mermaid-version": "12.1.0" }).status, 0);
    assert.equal(run(inputs).status, 1);
    assert.equal(run({ ...inputs, "mermaid-version": "12" }).status, 2);
  });
});

test("reads several paths, one per line", () => {
  inFolder({ "a.md": PLAIN, "b.md": PLAIN, "c.md": PLAIN }, (run) => {
    const result = run({ theme: "ocean-depth", paths: "a.md\n  b.md  \n" });
    assert.match(result.summary, /0 of 2 diagrams match/);
  });
});

test("fails with a reason when an input is wrong", () => {
  inFolder({ "plan.md": PLAIN }, (run) => {
    assert.match(run({}).stdout, /theme input is required/);
    for (const inputs of [
      { theme: "missing.theme.json" },
      { theme: "ocean-depth", renderer: "nowhere" },
      { theme: "ocean-depth", paths: "missing" },
    ]) {
      const result = run(inputs);
      assert.equal(result.status, 2);
      assert.match(result.stdout, /^::error title=Mermaid theme::The check could not run\. \S/m);
      assert.notEqual(result.stderr, "");
    }
  });
});

test("warns instead of passing in silence when there is nothing to check", () => {
  inFolder({ "plan.md": "# Plan\n" }, (run) => {
    const result = run({ theme: "ocean-depth" });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /^::warning title=Mermaid theme::No Mermaid diagrams/m);
  });
});

test("keeps file names and values from becoming runner commands or markup", () => {
  const result = {
    file: "a,b:c%.md",
    line: 3,
    family: "flowchart",
    status: "different-theme",
    differences: [{ variable: "x", expected: null, actual: "1\n::set-output name=a::b" }],
  };
  assert.equal(
    annotation(result),
    "::error file=a%2Cb%3Ac%25.md,line=3,title=Mermaid theme::This diagram has a different theme.%0Ax: expected unset, actual 1?::set-output name=a::b"
  );
  const summary = { matches: 0, diagrams: 1 };
  const text = jobSummary({ results: [{ ...result, file: "<img>|[a](b).md" }], summary });
  assert.match(text, /\| &lt;img>\\\|\\\[a\\\]\(b\)\.md \|/);

  inFolder({ "::warning::x.md": PLAIN }, (run) => {
    const { stdout } = run({ theme: "ocean-depth", paths: "::warning::x.md" });
    const [, token] = stdout.match(/^::stop-commands::(\S+)$/m);
    const report = stdout.indexOf("::warning::x.md:");
    assert.ok(
      report > stdout.indexOf("::stop-commands::") && report < stdout.indexOf(`::${token}::`)
    );
  });
});
