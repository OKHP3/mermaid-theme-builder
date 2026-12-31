import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PUBLIC_MERMAID_SKILLS } from "@/data/skills-catalog";
import { ALL_MERMAID_SKILLS_COMMAND, skillInstallCommand } from "@/lib/skill-install";

const PREFIX = "npx skills add OKHP3/mermaid-theme-builder --skill ";
const namesIn = (command: string) => {
  expect(command.startsWith(PREFIX)).toBe(true);
  return command.slice(PREFIX.length).split(" ");
};

const SIBLING_PATH = /\.\.\/(okhp3-[a-z0-9-]+)\/[\w./-]*/g;
/** Worked examples that a skill points to but does not need. */
const OPTIONAL_EXAMPLES = ["../okhp3-mermaid-bpmn/", "../okhp3-mermaid-publish/examples/"];

describe("skill install commands", () => {
  it.each(PUBLIC_MERMAID_SKILLS)("$name installs itself and what it relies on", (skill) => {
    const names = namesIn(skillInstallCommand(skill));
    expect(names).toContain(skill.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(existsSync(`skills/${name}/SKILL.md`)).toBe(true);

    // Files a skill reads from a sibling folder must arrive with it.
    const links = [...readFileSync(`skills/${skill.name}/SKILL.md`, "utf8").matchAll(SIBLING_PATH)];
    for (const [path, sibling] of links) {
      if (!OPTIONAL_EXAMPLES.some((folder) => path.startsWith(folder)))
        expect(names).toContain(sibling);
    }

    // A skill that mentions the core skill cannot follow its own steps without it.
    const source = readFileSync(`skills/${skill.name}/SKILL.md`, "utf8");
    expect(names.includes("okhp3-mermaid-core")).toBe(source.includes("okhp3-mermaid-core"));
  });

  it("covers every Mermaid skill in one command", () => {
    const expected = PUBLIC_MERMAID_SKILLS.map(({ name }) => name).filter((name) =>
      name.startsWith("okhp3-mermaid-")
    );
    expect(expected).toHaveLength(9);
    expect(namesIn(ALL_MERMAID_SKILLS_COMMAND)).toEqual(expected);
  });
});
