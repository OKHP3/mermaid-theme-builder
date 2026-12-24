import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");

describe("headless skill core", () => {
  it("is rebuilt from the current app modules", () => {
    const check = () =>
      execFileSync(process.execPath, ["scripts/build-skill-core.mjs", "--check"], {
        cwd: root,
        encoding: "utf8",
        stdio: "pipe",
      });
    // A failure prints the stale files and the command that regenerates them.
    expect(check()).toContain("up to date");
  }, 60_000);
});
