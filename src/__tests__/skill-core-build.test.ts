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

  it("holds no backticks, and says the same without them", async () => {
    // Not a path literal, because the script has no types.
    const script = path.join(root, "scripts/build-skill-core.mjs");
    const { withoutBackticks } = await import(/* @vite-ignore */ script);
    const code = [
      "const n = 2, tick = '\\`', any = /[\\\\`]\\`/;",
      'export default [`a`, `${n}`, `${n}${n}`, `a\\\\ "${n > 1 ? `b${n}` : `c`}"\\n\\``, `x\n${[1, 2]}y`,',
      "  String.raw`\\d${n}\\.`, `${n}`.length, tick, any.test('\\\\`')]; // `n`",
    ].join("\n");
    const run = async (text: string) =>
      (await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(text)}`)).default;
    const rewritten = withoutBackticks(code);
    expect(rewritten).not.toContain("`");
    expect(await run(rewritten)).toEqual(await run(code));
    expect(() => withoutBackticks("tag`a`")).toThrow("String.raw");
  });
});
