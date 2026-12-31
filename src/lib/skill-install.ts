/**
 * Install commands for the Agent Skills listed in the Reference tab.
 *
 * The commands use the open-source `skills` installer from npm. It copies whole
 * skill folders out of this repository, which matters because several skills
 * call the scripts and reference files beside their SKILL.md.
 */

import { PUBLIC_MERMAID_SKILLS, type PublicSkill } from "@/data/skills-catalog";

const SKILLS_REPO = "OKHP3/mermaid-theme-builder";
const CORE_SKILL = "okhp3-mermaid-core";

/** Skills that `skill` cannot follow its own steps without. */
function requiredSkills(skill: PublicSkill): string[] {
  // Foundation and tooling skills work alone.
  if (skill.role === "foundation" || skill.role === "tooling") return [];
  // Governance profiles read the theme builder skill's renderer reference.
  if (skill.role === "governance") return [CORE_SKILL, "okhp3-mermaid-theme-builder"];
  return [CORE_SKILL];
}

export function installCommand(names: string[]): string {
  return `npx skills add ${SKILLS_REPO} --skill ${names.join(" ")}`;
}

/** Command for one skill and the skills it needs. */
export function skillInstallCommand(skill: PublicSkill): string {
  return installCommand([...requiredSkills(skill), skill.name]);
}

/** Command for every Mermaid skill. Leaves out the one for moving skills between repositories. */
export const ALL_MERMAID_SKILLS_COMMAND = installCommand(
  PUBLIC_MERMAID_SKILLS.map(({ name }) => name).filter((name) => name.startsWith("okhp3-mermaid-"))
);
