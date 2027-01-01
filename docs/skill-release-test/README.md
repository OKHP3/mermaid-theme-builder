# Skill release test

**Date:** January 1, 2027. **Result:** see the [maturity review](../skill-maturity-review.md#release-test-january-1-2027).

| File                                   | What it holds                                                                                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [cases.json](cases.json)               | 18 requests, two per skill, with their files and 108 expectations                                                                                                         |
| [results.json](results.json)           | Versions tested, totals, and the grade of every expectation in all 144 replies. Each miss has the grader's reason. `other_faults` holds faults that no expectation covers |
| [skill-choice.json](skill-choice.json) | 45 messages, the skills that fit each one, and what the agents chose                                                                                                      |

## How it was done

1. One agent wrote the requests. It read the skills, but not their test cases, results or history. At least half of the expectations had to be ones that any user would want met ("quality"). The rest test a convention of the skill ("contract").
2. Two models answered, twice each, with and without the skill. With a skill, one agent answered the two requests of that skill. Without, one agent answered the six requests of three skills.
3. Graders saw the replies under random letters and checked facts by drawing the diagrams. They were not told the model, the run or the setup.
4. Another agent wrote the messages for the choice test and decided which skill fits from the skill texts, not only from the descriptions. A choice counts as right when it includes every fitting skill. For the three messages that need none, it has to be empty or name only a skill that does no harm there.

All companies, people and files in the requests are invented.

## Limits

- The requests are public and the editor of the skills has read them. Use them as regression cases. An unseen test needs new ones.
- All agents, including the authors and graders, are Claude models. The second run of the smaller model was graded separately, with written rulings from the first grading.
- The agents could see the names of installed skills in every setup and were told not to open them. That was not checked afterward.
- Blinding was partial. Many replies with a skill name its conventions, such as `DIAGRAMS.md`, so a grader could guess the setup.
- The load was unequal: two requests in one context with a skill, six without. In the choice test, one agent per run judged all 45 messages.
- The author wrote the expectations after reading the skills. Some quality expectations rest on facts that the skills state, such as what Word does with an SVG. That favors the skills.
- Graders called some expectations unfair. They were graded as written. No reply in any setup met `not-a-bpmn-file`.
- Host behavior, such as how Word or Azure DevOps draws a diagram, comes from the skills' notes and vendor documentation. No host was opened.
