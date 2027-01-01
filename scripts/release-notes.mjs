#!/usr/bin/env node
/**
 * Prints the GitHub release notes for a version: its CHANGELOG.md section, then the comparison
 * link from the end of the file. The release gate writes the draft release from this.
 *
 * Usage: node scripts/release-notes.mjs v0.17.0 > release-notes.md
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function releaseNotes(changelog, tag) {
  const version = tag.replace(/^v/, "");
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start === -1) throw new Error(`CHANGELOG.md has no [${version}] section.`);

  const isEnd = (line) => /^## \[/.test(line) || /^\[[^\]]+\]: /.test(line);
  const length = lines.slice(start + 1).findIndex(isEnd);
  const section = lines.slice(start + 1, length === -1 ? undefined : start + 1 + length);
  const body = section
    .join("\n")
    .replace(/\n---\s*$/, "")
    .trim();
  if (!body) throw new Error(`The [${version}] section of CHANGELOG.md is empty.`);

  const link = lines
    .find((line) => line.startsWith(`[${version}]: `))
    ?.split(": ")[1]
    .trim();
  return `${body}\n${link ? `\n**Compare the code:** ${link}\n` : ""}`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2];
  if (!tag) {
    console.error("Usage: node scripts/release-notes.mjs <tag>  (e.g., v0.17.0)");
    process.exit(1);
  }
  try {
    const file = new URL("../CHANGELOG.md", import.meta.url);
    process.stdout.write(releaseNotes(readFileSync(file, "utf8"), tag));
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
