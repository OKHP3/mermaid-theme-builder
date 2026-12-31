import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * docs/roadmap.md holds the only list of v1.0.0 gates. Three copies of it once
 * disagreed, so these tests keep the other files pointing at the roadmap.
 */
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const section = (text: string, heading: RegExp) =>
  text.split(/^## /m).find((part) => heading.test(part)) ?? "";

const gates = section(read("docs/roadmap.md"), /^v1\.0\.0 /);
const policy = section(read("docs/roadmap.md"), /^Version Policy/);
const checklist = section(read("LAUNCH.md"), /^Launch Checklist/);

describe("v1.0.0 gates", () => {
  it("are all checked before the version reaches 1.0.0", () => {
    const open = gates.match(/^- \[ \].*$/gm) ?? [];
    const { version } = JSON.parse(read("package.json")) as { version: string };
    expect(gates).toMatch(/^- \[[ x]\] /m);
    if (Number(version.split(".")[0]) >= 1) expect(open).toEqual([]);
  });

  it("are listed only in the roadmap", () => {
    expect(checklist).toContain("docs/roadmap.md#v100--public-release");
    expect(policy).toContain("#v100--public-release");
    for (const text of [checklist, policy]) expect(text).not.toMatch(/WCAG|keyboard/i);
  });

  it("do not wait for a directory listing", () => {
    const boxes = (checklist.match(/^- \[[ x]\].*$/gm) ?? []).join("\n");
    expect(boxes).toMatch(/v1\.0\.0/);
    expect(boxes).not.toMatch(/awesome-|agentskills|agenticskills|\/pull\//);
  });
});
