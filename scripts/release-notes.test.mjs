import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { releaseNotes } from "./release-notes.mjs";

const sample = `# Changelog

## [Unreleased]

---

## [1.1.0] - 2026-01-02

Intro.

### Added
- One

---

## [1.0.0] - 2026-01-01
- Zero

[Unreleased]: https://example.test/compare/v1.1.0...HEAD
[1.1.0]: https://example.test/compare/v1.0.0...v1.1.0
`;

test("notes hold one section, without its heading, and the comparison link", () => {
  assert.equal(
    releaseNotes(sample, "v1.1.0"),
    "Intro.\n\n### Added\n- One\n\n**Compare the code:** https://example.test/compare/v1.0.0...v1.1.0\n"
  );
});

test("the last section stops before the links, and a missing link is left out", () => {
  assert.equal(releaseNotes(sample, "1.0.0"), "- Zero\n");
  assert.equal(releaseNotes(sample.replace(/\n/g, "\r\n"), "v1.0.0"), "- Zero\n");
});

test("a missing or empty section is an error, not an empty release", () => {
  assert.throws(() => releaseNotes(sample, "v1.1"), /no \[1\.1\] section/);
  assert.throws(() => releaseNotes(sample, "v2.0.0"), /no \[2\.0\.0\] section/);
  assert.throws(() => releaseNotes(sample, "Unreleased"), /is empty/);
});

test("the current version has notes", () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
  const { version } = JSON.parse(read("package.json"));
  assert.match(releaseNotes(read("CHANGELOG.md"), `v${version}`), /^- /m);
});
