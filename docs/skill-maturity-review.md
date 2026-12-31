# Skill maturity review

**Date:** December 31, 2026. **Scope:** the ten packages in `skills/`.

This review replaces the analytical one from August 1, 2026, which covered eight skills and ran none of them. The nine Mermaid skills have now been run against the same requests with and without the skill. The method is the evaluation part of `okhp3-skill-foundry`, published in [OKHP3/skillz](https://github.com/OKHP3/skillz).

## Verdict

- **The skills do what they promise.** With the skill, 130 of 131 expectations passed. Without it, 99 of 131.
- **They do not make a capable model draw better diagrams.** On the 27 expectations about general quality, such as "it draws" and "the arrows are right", both setups passed all 27.
- **The gain is in the contract.** File names, registry rows, real palette values, lane and class conventions, host limits and honest statements about what was checked: 103 of 104 with the skill, 72 of 104 without.
- **No skill is proven for release.** All nine stay at "usable". See [What is missing](#what-is-missing).

Read the total with care. Many contract expectations test a convention that only the skill can teach, such as the name of a sibling skill. An agent without the skill cannot pass those, so part of the gain is by design.

## Results per skill

| Skill                         | Version tested | With skill | Without | Gain comes from                                                            |
| ----------------------------- | -------------- | ---------- | ------- | -------------------------------------------------------------------------- |
| `okhp3-mermaid-theme-builder` | 0.7.4          | 15/15      | 6/15    | Real palette values and host facts, which a model otherwise makes up       |
| `okhp3-mermaid-governance`    | 1.3.0          | 15/16      | 11/16   | A complete standard, the weaker host's limits, no edits passed off as done |
| `okhp3-mermaid-core`          | 0.5.0          | 17/17      | 13/17   | File name, registry row, one question instead of four                      |
| `okhp3-mermaid-repair`        | 0.6.0          | 15/15      | 11/15   | Repair kept apart from content changes, exact version facts                |
| `okhp3-mermaid-bpmn`          | 0.5.0          | 14/14      | 11/14   | End event form, a clear "this is not a BPMN file"                          |
| `okhp3-mermaid-update`        | 0.4.0          | 12/12      | 9/12    | Version, registry entry and the audience limit                             |
| `okhp3-mermaid-architecture`  | 0.4.1          | 16/16      | 14/16   | Real C4 syntax, the open question about failures                           |
| `okhp3-mermaid-data`          | 0.4.0          | 15/15      | 13/15   | Assumptions marked as assumptions                                          |
| `okhp3-mermaid-publish`       | 0.4.1          | 11/11      | 11/11   | No gain in these three cases                                               |

`okhp3-skill-promotion` was not part of this run. It has its own cases and structural checks, and no live comparison.

`okhp3-mermaid-data` and `okhp3-mermaid-update` are now 0.4.1. Only their evaluation section changed, so their records are marked historical.

**Weakest case for keeping a skill: publish.** A capable model already renders locally, keeps the source and refuses to upload an internal diagram. What the skill adds is the tested render script, and these cases do not measure that against a host where rendering is hard.

## What the first round found and what changed

| Skill        | Fault                                                                           | Fix                                                               |
| ------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Repair       | A "small fix" with two content changes came back as one mixed block             | The repair is delivered alone first, the changes as a second step |
| BPMN         | Wrote a BPMN file by hand when the right skill was not installed                | Says so, links to BPMN for Mermaid, offers the diagram as a draft |
| Publish      | Suggested mermaid.live without saying that the link holds the whole diagram     | Says so, and does not suggest it for internal diagrams            |
| Governance   | Failed a diagram on a rule that the team's standard does not contain            | Names it as the skill's own default and does not count it         |
| Governance   | Said that GitHub cannot draw the Hand-Drawn look                                | Removed. GitHub drew all three looks on December 23, 2026         |
| Governance   | Two unrelated sets of result words                                              | Each grade now maps to one disposition                            |
| Architecture | Asked for a protocol on every arrow, which invites a guess                      | Only if the source states one. Otherwise it is an open question   |
| Core         | Asked for all three checks after a repair, while the repair skill asked for one | One rule: run the checks that the change can affect               |
| Core, repair | Warned only about `end` as a node ID                                            | Twelve reserved words, tested on Mermaid 10.9.8 to 13.0.0         |

The one remaining miss is in governance: asked only for an audit, it also wrote out a corrected copy of the worst diagram. It said that no file was changed.

## How it was measured

- 30 requests and 131 expectations, written before any run. They are in each skill's `evals/evals.json`.
- One agent per skill and setup answered its requests. Separate graders saw the two replies with shuffled labels, plus facts measured by a script: does it draw, what changed, which colors differ.
- Round 1 ran all nine skills. Round 2 ran the six whose instructions changed.
- Between the rounds, four expectations were reworded and one was corrected, because a grader found them unfair or wrong. One grade was corrected by hand, because the grader had not been given the generated file.
- Every result, with the reason for each miss, is in `benchmarks/benchmark.json` of the skill.

## What is missing

1. **More runs.** One run per setup cannot separate a gain of one or two expectations from chance.
2. **Unseen cases.** The cases that found the faults are also the cases that confirmed the fixes. A fair release test needs cases that the author of the skill has not seen.
3. **Other models and hosts.** Everything ran on one Claude model in one host.
4. **Trigger tests.** No case checks whether the right skill loads by itself.

## August work orders for Replit

Two work orders from August 1, 2026 were never confirmed as done. Both describe the repository as it was in August. Do not run them.

| Work order   | Asked for                                                                           | State today                                                                                              |
| ------------ | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Application  | Put the corrected eight-skill family on `main`                                      | Done. `main` has ten skills, with `skills/FAMILY.md`                                                     |
|              | Brand fields and an About section in every skill                                    | Done, except the About section in the theme builder skill, which has the links in its header             |
|              | Run the cataloger in family mode with no warnings                                   | Replaced. `skills/` is a public catalog, so it uses project mode. `pnpm check:skills-catalog` runs in CI |
|              | Typecheck, tests, build and a successful Pages deployment                           | Done. CI, browser tests and deployment passed on `main` at `2725b24` on December 31, 2026                |
| Project page | Say that the skills are published, correct the Mermaid version, check the BPMN link | Belongs to the overkillhill.com repository. The page was not checked for this review                     |
