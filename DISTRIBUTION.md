# Distribution Log

Tracks every submission of Mermaid Theme Builder to external directories, awesome-lists, and skill registries.
Update this file whenever a new submission is made or a status changes.

---

## Submitted

### mermaid-js/mermaid — Community Integrations

| Field | Value |
|-------|-------|
| **Directory** | [Mermaid Community Integrations](https://mermaid.js.org/ecosystem/integrations-community.html) |
| **Target file** | `packages/docs/ecosystem/integrations-community.md` in [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid) |
| **PR** | [#9633](https://github.com/mermaid-js/mermaid/pull/9633) |
| **Submitted** | 2026-12-30 |
| **Status** | ⏳ Open, checked 2027-01-01 |
| **Earlier PR** | [#8034](https://github.com/mermaid-js/mermaid/pull/8034), submitted 2026-08-06. It closed on 2026-11-25 when the fork was deleted, before anyone had reviewed it. |
| **Entry added** | `### Other` section, alphabetically after `mermaid-server` |
| **Entry text** | `- [Mermaid Theme Builder: Apply and check color themes for Mermaid diagrams](https://github.com/OKHP3/mermaid-theme-builder)` |
| **Also in this PR** | A line for [BPMN for Mermaid](https://github.com/OKHP3/mermaid-diagram-bpmn) |

---

### demian0311/awesome-diagramming

| Field | Value |
|-------|-------|
| **Directory** | [Awesome Diagramming](https://github.com/demian0311/awesome-diagramming) |
| **PR** | [#1](https://github.com/demian0311/awesome-diagramming/pull/1) |
| **Submitted** | 2026-08-06 |
| **Status** | ❌ Rejected — 2026-08-09; PR closed without merge (no maintainer change request recorded) |
| **Entry added** | `### General Purpose` section, immediately after the Mermaid entry |
| **Entry text** | `* [Mermaid Theme Builder](https://github.com/OKHP3/mermaid-theme-builder) (Free, Open Source, Mermaid governance layer, Ease of use - Easy, Visual Appearance - Modern). Brand palette enforcement, renderer-aware export (5 formats), 31 diagram families, SKILL.md agent skill. Live - [Link](https://okhp3.github.io/mermaid-theme-builder/)` |

---

### shubhamgrg04/awesome-diagramming — upstream maintainer intake

| Field | Value |
|-------|-------|
| **Directory** | [Awesome Diagramming](https://github.com/shubhamgrg04/awesome-diagramming) |
| **Contribution guidance** | No `CONTRIBUTING.md`; the README says “Feel free to contribute,” and recent tool suggestions use issues as the intake path |
| **Maintainer contact / proposal** | [Issue #51](https://github.com/shubhamgrg04/awesome-diagramming/issues/51) |
| **Submitted** | 2026-09-07 |
| **Status** | ⏳ No reply. Checked 2026-12-31: the issue is open with no comments, and the repository has had no commits since August 2024. Treat it as dormant and don't follow up |
| **Appropriateness** | Appropriate to propose: Mermaid is already listed in `### General Purpose` with matching Free / Open Source / Diagram as code / Easy / Modern criteria, and Theme Builder is a Mermaid governance companion rather than a renderer replacement |
| **Proposed entry** | `* [Mermaid Theme Builder](https://github.com/OKHP3/mermaid-theme-builder) (Free, Open Source, Mermaid governance layer, Ease of use - Easy, Visual Appearance - Modern). Brand palette enforcement, renderer-aware export (5 formats), 31 diagram families, SKILL.md agent skill. Live - [Link](https://okhp3.github.io/mermaid-theme-builder/)` |

---

### AgenticSkills

| Field | Value |
|-------|-------|
| **Directory** | [AgenticSkills](https://agenticskills.io/) |
| **Submission endpoint** | [Submit a Skill](https://agenticskills.io/submit) |
| **Review confirmation** | [Review issue URL returned by AgenticSkills](https://github.com/Korona7x17/agenticskills/issues/92) |
| **Submitted** | 2026-09-03 |
| **Status** | ⏳ Pending review. The endpoint returned HTTP 200 with `ok: true` and a review issue URL. The returned GitHub repository responded 404 when checked publicly on 2026-09-03. Checked again 2026-12-31: we could not find the skill listed on the site. Treat it as not listed. |

---

## Ready to Submit

Each entry below is complete. Submitting needs the maintainer's account and decision. Rules were read on December 31, 2026. Read them again on the day.

### 1. Claude plugin directory

| Field | Value |
|-------|-------|
| **Where** | Submit a plugin from [claude.ai/directory/manage](https://claude.ai/directory/manage). It needs a paid Claude plan |
| **Repository** | https://github.com/OKHP3/mermaid-theme-builder |
| **Plugin path** | `skills/okhp3-mermaid-theme-builder` |
| **Manifest** | `skills/okhp3-mermaid-theme-builder/.claude-plugin/plugin.json` |
| **Before submitting** | Run `claude plugin validate skills/okhp3-mermaid-theme-builder --strict`, then load the folder with `claude --plugin-dir skills/okhp3-mermaid-theme-builder` and run one of the example prompts |
| **Documentation** | https://github.com/OKHP3/mermaid-theme-builder/blob/main/skills/okhp3-mermaid-theme-builder/README.md |
| **Support** | https://github.com/OKHP3/mermaid-theme-builder/issues |

**Example prompts:** "Apply the Ocean Depth theme to this flowchart for GitHub." "Apply the Forest Sage theme to this sequence diagram for GitHub." "Check that the diagrams in docs/ follow team.theme.json."

**Data handling:** The scripts run on your computer with Node. They make no network requests and collect nothing.

### 2. awesome-claude-code

A person has to fill in the [form on GitHub](https://github.com/hesreallyhim/awesome-claude-code) in a browser. The rules turn away pull requests and submissions made with the `gh` command or by an agent. The project has to be more than 14 days old and either in active development or above 100 stars.

| Field | Value |
|-------|-------|
| **Name** | Mermaid Theme Builder |
| **Link** | https://github.com/OKHP3/mermaid-theme-builder/tree/main/skills/okhp3-mermaid-theme-builder |
| **License** | MIT |
| **Description** | Applies one color theme to Mermaid diagrams, targets the place you publish, and checks a repository for diagrams that lost the theme. Runs locally on Node with no dependencies. |

### 3. github/awesome-copilot

A pull request to `main` that adds the skill folder. Their rules ask for 🤖🤖🤖 at the end of the title when an AI agent wrote the pull request. The largest script is about 200 KB of generated code, so ask in an issue first whether they accept bundled files.

| Field | Value |
|-------|-------|
| **Folder** | `skills/okhp3-mermaid-theme-builder/` |
| **Title** | Add a skill that themes Mermaid diagrams |
| **Description** | Applies a palette to Mermaid diagrams, targets a named destination, and checks a repository for diagrams that lost the team theme. |

### 4. GitHub Marketplace

Lists the [theme check](docs/theme-check-action.md) as a GitHub Action, which is where teams look for checks to add to pull requests. It can go out with the first release that contains `action.yml`.

| Field | Value |
|-------|-------|
| **Where** | Draft a release on GitHub and tick the box that publishes the action to the GitHub Marketplace |
| **Needs** | The Marketplace agreement accepted by the repository owner, two-factor sign-in, and a name that no other action, GitHub account or Marketplace category uses |
| **Decide first** | GitHub asks that the repository hold only what the action needs, and this one holds the whole app. If that is a problem, a small separate repository for the action is the alternative |
| **Name** | Mermaid theme check |
| **Category** | Code quality |
| **Before publishing** | Change `@main` to the release tag in `docs/theme-check-action.md` |

Requirements were read on January 1, 2027, in [GitHub's publishing guide](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/publish-in-github-marketplace). The release form says whether the name is free.

### Not yet, or not at all

| Directory | Reason |
|-----------|--------|
| [skills.sh](https://skills.sh/) | No submission step. A skill appears after people install it with the skills command line tool |
| heilcheng/awesome-agent-skills | Asks for 20 or more stars |
| VoltAgent/awesome-agent-skills | Asks for skills with real community use |
| awesome-cursorrules | Takes Cursor rule files. This is a skill folder with scripts |

---

## Pending Manual Submission

The remaining directory below has no server-backed submission path. Its metadata is pre-filled for a future operator-supported intake.

### Verification note — 2026-09-03

The [AgenticSkills](https://agenticskills.io/) submission is recorded above. The [agentskills.my form](https://agentskills.my/submit) still only logs the form payload in the browser and displays a local success message; it makes no network request and provides no review or confirmation record.

---

### agentskills.my

**Submit at:** https://agentskills.my/submit
**Status — 2026-09-03:** Not submitted. The live page's handler only logs the form payload in the browser and shows a local success message; it makes no network request and provides no review or confirmation record.

| Field | Value |
|-------|-------|
| GitHub Repository URL | https://github.com/OKHP3/mermaid-theme-builder |
| Skill Name | okhp3-mermaid-theme-builder |
| Short Description | Visual governance workbench for Mermaid diagram-as-code with brand palette enforcement, renderer-aware export, and a 10-skill SKILL.md agent family. |
| Category | 💻 Coding |
| Compatible Platforms | 🤖 Claude Code, 🐙 GitHub Copilot, ⚡ Cursor, 🌊 Windsurf |
| GitHub Username | OKHP3 |

---

## Not Submitted / Out of Scope

| Directory | Reason |
|-----------|--------|
| tinh2/skills-hub-registry | Internal production registry with strict CI validation scripts; requires local environment to run `./scripts/validate-skills.sh`. Suitable for a separate, carefully validated PR. |
| Hacker News / Reddit / Product Hunt | Reserved for hard-launch (separate task). |
| mermaid.js.org Discord #showcase | Manual Discord post — no API. Share the live app URL with a screenshot when ready for visibility in the Mermaid community. |

---

## Entry Metadata (canonical, use for all future submissions)

```
Name:         Mermaid Theme Builder
Version:      v0.17.0
GitHub:       https://github.com/OKHP3/mermaid-theme-builder
Live app:     https://okhp3.github.io/mermaid-theme-builder/
Project page: https://overkillhill.com/projects/mermaid-theme-builder/
License:      MIT
Language:     TypeScript 7.1
Mermaid:      13.0.0

One line:
  Restyle Mermaid diagrams without changing what they say.

Short (200 characters or less):
  Pick colors for a Mermaid diagram and copy code made for the place you publish.
  Themes 34 diagram types, one at a time or in a Markdown file. Free, MIT licensed, no account.

Disclaimer (keep it wherever there is room):
  Independent project. Not affiliated with Mermaid, Mermaid Chart, or Mermaid.ai.

Tags: mermaid, diagrams, theming, accessibility, documentation, agent-skill, open-source
```

The older entries above say "31 diagram families". That was true when they were sent.
