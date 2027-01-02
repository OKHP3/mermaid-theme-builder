/**
 * check-theme-action.mjs
 * Entry point of the GitHub Action in action.yml. It runs the theme builder
 * skill's drift check, then marks each diagram that lost the theme.
 * It reads files and never changes them.
 */

import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";
import {
  checkDrift,
  loadTheme,
  main as runCheck,
} from "../skills/okhp3-mermaid-theme-builder/scripts/check-drift.mjs";
import { isMain, printable } from "../skills/okhp3-mermaid-theme-builder/scripts/lib/cli.mjs";

const SHOWN_DIFFERENCES = 3;
const SUMMARY_ROWS = 50;
const WHAT = {
  "no-theme": "This diagram has no theme.",
  "different-theme": "This diagram has a different theme.",
  "unreadable-settings": "The settings of this diagram can't be read.",
};

// The runner reads these characters as syntax.
const message = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const property = (text) => message(text).replace(/:/g, "%3A").replace(/,/g, "%2C");
const cell = (text) =>
  printable(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/[\\`*_[\]|~@#]/g, "\\$&");

const shown = (value) =>
  value === null ? "unset" : printable(typeof value === "string" ? value : JSON.stringify(value));

export function annotation(result) {
  const lines = [WHAT[result.status]];
  if (result.status === "different-theme") {
    for (const d of result.differences.slice(0, SHOWN_DIFFERENCES)) {
      lines.push(
        `${printable(d.variable)}: expected ${shown(d.expected)}, actual ${shown(d.actual)}`
      );
    }
    const more = result.differences.length - SHOWN_DIFFERENCES;
    if (more > 0) lines.push(`and ${more} more`);
  }
  const file = property(result.file.replace(/\\/g, "/"));
  return `::error file=${file},line=${result.line},title=Mermaid theme::${message(lines.join("\n"))}`;
}

export function jobSummary({ results, summary }) {
  const wrong = results.filter((result) => result.status !== "matches");
  const lines = [
    "### Mermaid theme check",
    "",
    `${summary.matches} of ${summary.diagrams} diagrams match the theme.`,
    "",
  ];
  if (wrong.length > 0) {
    lines.push("| File | Line | Diagram | Result |", "|---|---|---|---|");
    for (const r of wrong.slice(0, SUMMARY_ROWS)) {
      lines.push(
        `| ${cell(r.file)} | ${r.line} | ${cell(r.family)} | ${r.status.replace(/-/g, " ")} |`
      );
    }
    if (wrong.length > SUMMARY_ROWS) lines.push("", `And ${wrong.length - SUMMARY_ROWS} more.`);
    lines.push("");
  }
  return lines.join("\n");
}

export function main(env) {
  const input = (name) => (env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
  const theme = input("theme");
  const renderer = input("renderer");
  const hostVersion = input("mermaid-version");
  const paths = input("paths")
    .split("\n")
    .map((path) => path.trim())
    .filter(Boolean);
  if (!theme) {
    console.log("::error title=Mermaid theme::The theme input is required.");
    return 2;
  }
  if (paths.length === 0) paths.push(".");

  // File names come from the pull request. Keep the runner from reading the report as commands.
  const reasons = [];
  const logError = console.error;
  const token = randomUUID();
  console.log(`::stop-commands::${token}`);
  let code;
  console.error = (text) => {
    reasons.push(String(text));
    logError(text);
  };
  try {
    code = runCheck([
      "--theme",
      theme,
      ...(renderer ? ["--renderer", renderer] : []),
      ...(hostVersion ? ["--mermaid-version", hostVersion] : []),
      "--",
      ...paths,
    ]);
  } finally {
    console.error = logError;
    console.log(`::${token}::`);
  }
  if (code === 2) {
    console.log(
      `::error title=Mermaid theme::${message(`The check could not run. ${reasons[0]}`)}`
    );
    return code;
  }

  const outcome = checkDrift({
    theme: loadTheme(theme),
    renderer: renderer || undefined,
    hostVersion: hostVersion || undefined,
    paths,
  });
  for (const result of outcome.results) {
    if (result.status !== "matches") console.log(annotation(result));
  }
  if (outcome.summary.diagrams === 0) {
    console.log(
      "::warning title=Mermaid theme::No Mermaid diagrams were found. Check the paths input."
    );
  }
  if (env.GITHUB_STEP_SUMMARY) {
    try {
      appendFileSync(env.GITHUB_STEP_SUMMARY, jobSummary(outcome));
    } catch {
      console.log("::warning title=Mermaid theme::The job summary could not be written.");
    }
  }
  return code;
}

if (isMain(import.meta.url)) process.exitCode = main(process.env);
