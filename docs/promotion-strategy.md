# Promotion strategy

**Last updated:** 2027-01-01
**Status:** Plan of record. It replaces the August 6, 2026 memo, which stays in Git history.
**Works with:** [`LAUNCH.md`](../LAUNCH.md) for the launch checklist and copy, and [`DISTRIBUTION.md`](../DISTRIBUTION.md) for every submission and its status.

Mermaid Theme Builder is a personal OverKill Hill P³ project by Jamie Hill. It is not affiliated with Mermaid, Mermaid Chart, Mermaid.ai, or any other company named here.

---

## Summary

- **The staged plan stands.** Use directories, skill listings and build-in-public posts now. Save Hacker News, Product Hunt and Reddit for v1.0.0.
- **The market moved in four months.** Two other products now edit Mermaid themes visually and export them in portable form. "No other tool does this" is no longer true, so it leaves all copy.
- **What still stands out is the job, not the color picker.** A team can approve a diagram once, change its style without touching its meaning, and check in CI that no diagram has lost the team theme.
- **There is almost no audience yet.** The repository had 2 stars on December 31, 2026. The next goal is ten people who finish a real diagram, not a star count.
- **The best open channel is the Claude plugin directory.** It accepts one folder of a public repository.
- **Launch posts have to be written by the maintainer.** Hacker News asks people not to post generated text, and awesome-claude-code takes submissions only from a person.

---

## What changed since August

| August 2026 | December 31, 2026 | What it means |
|---|---|---|
| Mermaid Chart offered preset themes and no portable theme export | Still no theme export in the documentation read. Mermaid AI writes styling from a description, and there is an official [agent skill](https://mermaid.ai/docs/guides/mermaid-api-skill) with no theming in it | The condition that would end this project has not happened. The official skill makes it one step closer |
| Mermaid Studio was treated as style completion inside an IDE | It has a [visual theme editor and generator](https://mermaidstudio.dev/docs/features/custom-themes/). Applied themes are plain front matter that also renders on GitHub. Making your own theme needs a paid edition | The closest paid product |
| No free visual rival was known | [mermaid.design](https://mermaid.design/docs/export-and-share) edits themes in the browser without an account and exports JSON or front matter | The closest free product |
| pretty-mermaid-skills could not be read | [Pretty-mermaid-skills](https://github.com/imxv/Pretty-mermaid-skills) renders six diagram types with 15 themes. It has no theme editor | A different job: it makes pictures, and the Mermaid source keeps its old style |
| Version 0.6.1, themes for the most common types | Version 0.17.0 themes 34 diagram types, chosen diagrams in a Markdown document, and whole repositories | The product is much easier to show than it was |

These rows come from product documentation. No rival was installed or tested.

---

## What we can say

| Claim | Use it? | Wording or reason |
|---|---|---|
| Free, MIT licensed, runs in the browser, no account | Yes | Mermaid Studio charges to create your own themes. mermaid.design publishes no open source license |
| Themes 34 diagram types | Yes | The registry and the gallery examples are tested |
| Exports for a named destination | Yes | Say that it *targets* GitHub, Notion and the others. Several of them have not been checked by drawing a diagram there |
| Checks a repository for diagrams that lost the team theme | Yes. Lead with it for teams | The [GitHub Action](theme-check-action.md) marks them in a pull request. `check-drift.mjs` runs locally and can fix what it finds |
| Changes the style and leaves the diagram alone | Yes | The [field report exercise](mermaid-review/README.md) lets a reader prove it |
| Measures label contrast against WCAG AA | Yes, with the limit | It measures the local preview. It does not certify a diagram, and 10 labels in one gallery example still fail |
| "We found no other tool that combines a free visual editor, destination profiles, contrast checks and an agent skill" | Only with "checked December 2026" | An absence in documentation is weak evidence. Check again before launch |
| "Only", "first", "no existing tool", "fills the gap" | No | False since at least October 2026 |
| "Nothing leaves your browser" | No | Diagram text stays in the browser unless you open it in Mermaid Live. An image that a diagram links to is fetched from its host, and the site records an anonymous pageview and loads fonts |

---

## Options

| Option | What happens | Tradeoff |
|---|---|---|
| **A. Staged (chosen)** | Directories, skill listings and build-in-public posts now. Launch sites at v1.0.0 | Slow at first. It keeps the one big launch for a finished product |
| B. Launch now at 0.x | Everything at once this month | The v1.0.0 gates are still open, and Hacker News currently restricts Show HN for newer accounts |
| C. Skill ecosystems only | Leave out the launch sites for good | Little work. It misses the writers and architects who will never install a skill |

**Recommendation: A.** August's reason was the open accessibility gate. The stronger reason today is evidence. Nobody outside the project has told us yet that the tool saved them work, and a launch post without that is only a feature list.

---

## The plan

### Stage 1. Findable (now)

1. List the skill in the Claude plugin directory. The package is ready to validate. See [`DISTRIBUTION.md`](../DISTRIBUTION.md).
2. Get listed on Mermaid's community integrations page. [`DISTRIBUTION.md`](../DISTRIBUTION.md) tracks the pull request.
3. Submit to awesome-claude-code by hand, then github/awesome-copilot.
4. Publish the [theme check](theme-check-action.md) in the GitHub Marketplace with the first release that contains it. It is the shortest way for a team to start: one workflow file and one theme file.
5. Publish one build-in-public post a week. Each one is about a single thing that went wrong or surprised us, with the evidence.

**Done when:** the skill has one listing that installs, and four posts are out.

### Stage 2. Used (before v1.0.0)

1. Ask ten people who already use Mermaid to theme one real diagram while you watch or read along. Ask what they expected, where they stopped, and whether they would do it again. Do not ask them for a star.
2. Fix what stopped more than one of them.
3. Write down one result with permission: the diagram, the destination and what changed.

**Done when:** three of the ten have come back and used it a second time.

### Stage 3. Launched (v1.0.0)

1. Close every gate in the [v1.0.0 section of the roadmap](roadmap.md#v100--public-release).
2. Check the competitor table again within a week of the launch.
3. Post to one site at a time, over about eight working days, so that there is time to answer every comment. The August memo put them all on one day. One maintainer cannot answer three crowds at once.

**Done when:** every question from the first 48 hours has an answer.

---

## Risks

| Risk | What to do |
|---|---|
| Mermaid Chart adds theme export or a theming skill | Watch its [skills repository](https://github.com/Mermaid-Chart/skills) and documentation at each release. If it happens, put the work into drift checks and paired style files |
| People take the project for an official Mermaid product | Put "independent" and the disclaimer near the name in every listing. Settle the display name before launch copy goes out |
| Launch copy goes stale before launch day | `LAUNCH.md` names the facts that need a check on the day |
| A post reads like a campaign | One post a week at most. No more than one in four may ask people to try the tool |
| Issues arrive and nobody answers | [`CONTRIBUTING.md`](../CONTRIBUTING.md#what-happens-after-you-open-an-issue) promises a first reply within seven days |

---

## Rules of the channels

| Channel | Rule that affects us | Source |
|---|---|---|
| Hacker News | No generated text. No asking for votes or comments. Show HN is restricted for newer accounts for now | [Guidelines](https://news.ycombinator.com/newsguidelines.html), [Show HN](https://news.ycombinator.com/showhn.html), [restriction notice](https://news.ycombinator.com/showlim) |
| Product Hunt | Never ask for upvotes. Asking for feedback is fine | [How to promote your launch](https://help.producthunt.com/en/articles/17734384-5-how-to-promote-your-launch-and-what-to-avoid) |
| GitHub | No rewards for stars, no automated stars, no bulk promotion in other people's issues | [Acceptable use](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) |
| LinkedIn | The "2x engagement for weekly posting" figure is LinkedIn's own, and it is about company pages, not personal profiles | [LinkedIn Pages best practices](https://business.linkedin.com/marketing-solutions/linkedin-pages/linkedin-company-page-best-practices) |
| Reddit | Rules differ by community and could not be read directly for this update. Read the sidebar first. r/opensource reportedly excludes projects with one maintainer or an AI purpose | [Linux Magazine](https://www.linux-magazine.com/index.php/Online/News/r-opensource-Bans-AI-Assisted-and-AI-Related-Projects/(tagID)/152) |

---

## How this update was checked

The pages linked above were read on December 31, 2026. Some came back as stored copies from October to December. The star count came from the shields.io badge service. The August memo cited a growth case study for star targets and launch timing. Those targets are dropped, because a single case study is no basis for them.
