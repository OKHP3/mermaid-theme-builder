# Skill maturity review

**Date:** December 31, 2026, with the [release test](#release-test-january-1-2027) of January 1, 2027. **Scope:** the ten packages in `skills/`.

This review replaces the analytical one from August 1, 2026, which covered eight skills and ran none of them. The nine Mermaid skills have now been run against the same requests with and without the skill. The method is the evaluation part of `okhp3-skill-foundry`, published in [OKHP3/skillz](https://github.com/OKHP3/skillz).

## Verdict

- **The skills do what they promise in these cases.** In December, all 131 expectations passed with the skill. Without it, 99 of 131. When four skills answered again in January, governance missed one of 16 and the theme builder two of 15. Repair and update passed all. The skills were corrected against the same cases, so expect less on new ones: the first run, before any correction, passed 127, and the release test shows the drop.
- **They do not make a capable model draw better diagrams.** On the 27 expectations about general quality, such as "it draws" and "the arrows are right", both setups passed all 27.
- **The gain is in the contract.** File names, registry rows, real palette values, lane and class conventions, host limits and honest statements about what was checked: 104 of 104 with the skill, 72 of 104 without.
- **They help a smaller model more.** On new requests that no skill was tuned for, the larger model went from 181 to 184 of 184 on general quality, and the smaller one from 167 to 178. The smaller model also made mistakes with a skill that it did not make without.
- **No skill is proven for release.** None is ready to be called "validated". See [What is missing](#what-is-missing).

Read the total with care. Many contract expectations test a convention that only the skill can teach, such as the name of a sibling skill. An agent without the skill cannot pass those, so part of the gain is by design.

## Results per skill

| Skill                         | Version tested | With skill | Without | Gain comes from                                                                                  |
| ----------------------------- | -------------- | ---------- | ------- | ------------------------------------------------------------------------------------------------ |
| `okhp3-mermaid-theme-builder` | 0.7.4          | 15/15      | 6/15    | Real palette values and host facts, which a model otherwise makes up                             |
| `okhp3-mermaid-governance`    | 1.3.0          | 16/16      | 11/16   | The expected file and class names, the weaker host's limits, a report without an unasked rewrite |
| `okhp3-mermaid-core`          | 0.5.0          | 17/17      | 13/17   | File name, registry row, one question instead of four                                            |
| `okhp3-mermaid-repair`        | 0.6.0          | 15/15      | 11/15   | Repair kept apart from content changes, exact version facts                                      |
| `okhp3-mermaid-bpmn`          | 0.5.0          | 14/14      | 11/14   | End event form, a clear "this is not a BPMN file"                                                |
| `okhp3-mermaid-update`        | 0.4.0          | 12/12      | 9/12    | Version, registry entry and the audience limit                                                   |
| `okhp3-mermaid-architecture`  | 0.4.1          | 16/16      | 14/16   | Real C4 syntax, the open question about failures                                                 |
| `okhp3-mermaid-data`          | 0.4.0          | 15/15      | 13/15   | Says that an ER diagram does not suit executives, and offers a simpler one                       |
| `okhp3-mermaid-publish`       | 0.4.1          | 11/11      | 11/11   | No gain in these three cases                                                                     |

`okhp3-skill-promotion` was not part of this run. It has its own cases and structural checks, and no live comparison.

Six skills changed after this run. Governance (1.3.1), repair (0.7.0) and update (0.5.1) answered the same requests again with the skill on January 1, 2027. The replies without it are still those of December. Their records are live again: 15 of 16, 15 of 15 and 12 of 12. In its audit case, governance now scores the same with and without the skill, 4 of 5. Three records stay historical:

| Skill                         | Ships as | What changed since the version tested                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `okhp3-mermaid-data`          | 0.4.1    | The evaluation section only                                                                                                                                                                                                                                                                                                                                                      |
| `okhp3-mermaid-publish`       | 0.5.0    | The render script needs no browser, writes plain colors and draws `process-map` diagrams. Its cases were not run again                                                                                                                                                                                                                                                           |
| `okhp3-mermaid-theme-builder` | 0.7.10   | Script output for Notion, Microsoft 365, diagrams inside a diagram and harmful theme names. The scripts also refuse unknown settings and take the Mermaid version of a host. 0.7.8 passed 13 of 15 in a second run: both misses expected an older rule about the Hand-Drawn look in Notion, and 0.7.9 corrects that case. 0.7.10 takes palette names and recognizes process maps |

**Weakest case for keeping a skill: publish.** A capable model already renders locally, keeps the source and refuses to upload an internal diagram. What the skill adds is the tested render script, and these cases do not measure that against a host where rendering is hard.

## Release test, January 1, 2027

The first run used requests that the skills were later corrected against. This one did not. An agent that had read the skills, but neither the earlier cases nor the results, wrote 18 new requests with 108 expectations. The nine skills ran as they ship, and nothing in them was changed for the test. Afterward, only the evaluation note of three skills changed.

| Setup                                        | General quality | Skill conventions | All        |
| -------------------------------------------- | --------------- | ----------------- | ---------- |
| Larger model (Claude Opus 5.6), with skill   | 184 of 184      | 22 of 32          | 206 of 216 |
| Larger model, without                        | 181 of 184      | 14 of 32          | 195 of 216 |
| Smaller model (Claude Haiku 5.5), with skill | 178 of 184      | 27 of 32          | 205 of 216 |
| Smaller model, without                       | 167 of 184      | 14 of 32          | 181 of 216 |

Each row adds up two runs. What it shows:

- **The smaller model gains most.** On the total, it matches the larger one when it has a skill (205 and 206). On quality alone it stays behind: 178, against 181 for the larger model without a skill. Without a skill, it told a user that GitHub ignores themes, and delivered a picture for Word that drew as black boxes in LibreOffice.
- **The larger model hardly needs the skills for quality.** It had three misses without one. Once it did not mention a limit of the Hand-Drawn look. The other two are one fault: two steps shared an ID, so one was missing from the picture. The model reported it with a fix, and asked before changing it.
- **Conventions are followed less often than in December:** 22 of 32 for the larger model and 27 for the smaller, against 104 of 104 then. The larger model's ten misses come from five rules, each missed in both runs: saying who a diagram is for, naming the source file in a comment on the page, naming in the reply the source file to keep, mentioning the version or registry after a change, and saying that a BPMN-style flowchart is not a BPMN file. The graders called three of the five unfair, for example because the request never mentions BPMN.
- **Misses with a skill, smaller model only.** Two faults did not occur without the skill. It left an order number unreadable in a sequence message once, and reported it. It marked a correct diagram down once. Two others were as common without the skill: `flowchart` on an Azure DevOps wiki page without a warning, in both runs, and a wrong duration, once each.
- **The expectations miss some faults.** One themed README passed all six with the skill, yet its arrow labels are invisible in Mermaid 12.4.1, white text on a white background. In Mermaid 13 they can be read. `validate-theme.mjs` gives no warning for that. Such faults are listed under `other_faults` in the results.
- **Some quality expectations are disputed too.** Graders called eleven of the 92 unclear, too narrow or too loose. For six of them, a miss could fairly have been a pass. Those six account for two of the larger model's three misses without a skill, and for six of the smaller model's 17.

**Does the right skill get chosen?** Mostly. Agents saw the names and descriptions of 18 skills and 45 messages, three of which need no skill. The larger model chose right for 44 and 43 messages, the smaller one for 43 and 42. They err differently. The larger model missed a fitting skill: in both runs it did not pick the theme builder for failing a pull request on wrong colors, which that skill's description does not mention. The smaller model loaded a skill where none was needed.

The requests, the grade of every expectation and the choices are in [docs/skill-release-test](skill-release-test/README.md).

## What the first round found and what changed

| Skill        | Fault                                                                                              | Fix                                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Repair       | A "small fix" with two content changes came back as one mixed block                                | The repair is delivered alone first, the changes as a second step                                   |
| BPMN         | Wrote a BPMN file by hand when the right skill was not installed                                   | Says so, links to BPMN for Mermaid, offers the diagram as a draft                                   |
| Publish      | Suggested mermaid.live without saying that the link holds the whole source and cannot be withdrawn | Says so, and does not suggest it for internal diagrams                                              |
| Governance   | Failed a diagram on a rule that the team's standard does not contain                               | Names it as the skill's own default and does not count it                                           |
| Governance   | Said that GitHub cannot draw the Hand-Drawn look                                                   | Removed. GitHub drew all three looks on December 23, 2026                                           |
| Governance   | Two unrelated sets of result words                                                                 | Each grade now maps to one disposition                                                              |
| Architecture | Asked for a protocol on every arrow, which invites a guess                                         | Only if the source states one. Otherwise it is an open question                                     |
| Core         | Asked for all three checks after a repair, while the repair skill asked for one                    | One rule: run the checks that the change can affect                                                 |
| Core, repair | Warned only about `end` as a node ID                                                               | Twelve reserved words, of which three fail only without a label. Tested on Mermaid 10.9.8 to 13.0.0 |

The second round and a review of it found more, all in the governance skill. Asked only for an audit, it also wrote corrected copies of two diagrams. Its checklist still failed a diagram on a rule that the standard lacks. Both are fixed, and the skill was tested a third time.

## How it was measured

- 30 requests and 131 expectations, first written before any run. They are in each skill's `evals/evals.json`.
- One agent per skill and setup answered its requests. Separate graders saw the two replies with shuffled labels, plus facts measured by a script: does it draw, what changed, which colors differ.
- Round 1 ran all nine skills: 127 of 131 with the skill, 96 without. Round 2 ran six skills after the fixes. Round 3 ran repair and governance again after the review.
- In December, the replies without a skill were written once, and graded again whenever the skill was tested again. The exception is governance, which got new ones in round 2 because its audit case got fully themed diagrams. In January, governance, repair and update got new replies with the skill only. Those were graded alone, not blind, and are compared with the December grades without it.
- Seven expectations were reworded after round 1, because a grader or the reviewer found them unfair or wrong. The new wording and the new governance replies moved the total without a skill from 96 to 99.
- The latest results, with the reason for each miss, are in `benchmarks/benchmark.json` of the skill. Earlier rounds are there as totals.

## What is missing

1. **A new unseen set for the next release.** The 18 requests are public now, so they count as regression cases.
2. **More runs.** Two per setup show a direction. They do not settle a difference of one or two expectations in a single skill.
3. **Other vendors and hosts.** Everything ran on two Claude models in one host.
4. **A trigger test in a real host.** The choice test is a simulation: the agents read a list, and no host loaded anything.

## August work orders for Replit

Two work orders from August 1, 2026 were never confirmed as done. Both describe the repository as it was in August. Do not run them.

| Work order   | Asked for                                                                           | State today                                                                                              |
| ------------ | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Application  | Put the corrected eight-skill family on `main`                                      | Done. `main` has ten skills, with `skills/FAMILY.md`                                                     |
|              | Brand fields and an About section in every skill                                    | Done                                                                                                     |
|              | Run the cataloger in family mode with no warnings                                   | Replaced. `skills/` is a public catalog, so it uses project mode. `pnpm check:skills-catalog` runs in CI |
|              | Typecheck, tests, build and a successful Pages deployment                           | Done. CI, browser tests and deployment passed on `main` at `2725b24` on December 31, 2026                |
| Project page | Say that the skills are published, correct the Mermaid version, check the BPMN link | Belongs to the overkillhill.com repository. The page was not checked for this review                     |
