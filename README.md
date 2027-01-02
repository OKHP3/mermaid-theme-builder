# Mermaid Theme Builder

[![CI](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/ci.yml)
[![E2E](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/e2e.yml)
[![Skill Tests](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/skill-tests.yml/badge.svg?branch=main)](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/skill-tests.yml)
[![Deploy](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/deploy-pages.yml/badge.svg?branch=main)](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/deploy-pages.yml)
[![Release Gate](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/release-gate.yml/badge.svg)](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/release-gate.yml)

Build a visual style once and reuse it across Mermaid diagrams. Compose a theme, apply it to pasted code, or extract one from an existing diagram. Check the preview and export styled code, images, or a prompt scaffold for your next diagram.

**Keep the return arrow. Change its color.** [Separate a diagram from its style](docs/style-files.md), edit the colors visually, and rejoin the files. To try a reusable theme on your actual work, choose **Compose → Preview diagram → Current Apply diagram**. Read [why the project started](docs/product-brief.md).

**[Live Tool](https://okhp3.github.io/mermaid-theme-builder/)** · **[Project Page](https://overkillhill.com/projects/mermaid-theme-builder/)** · **[Article](https://overkillhill.com/writings/first-diagram-is-a-liar/)**

**New here?** Start with the [illustrated walkthrough](docs/visual-guide.md). In the app, choose **Reference → Visual guide** to try three palettes, copy a practice chapter or prepare an agent brief. For a local checkout, open [the interactive guide](public/guide/index.html) in a browser.

**Working with an agent?** Give it [the short instructions](public/llms.txt) or [the agent quickstart](docs/agent-quickstart.md) once. Then try “Ocean Depth for GitHub. Keep the revision loop.” with the [practice chapter](public/guide/review.md).

**Using Claude Code?** `/plugin marketplace add OKHP3/skillz`, then `/plugin install okhp3-mermaid@okhp3-skillz`. That installs the whole Mermaid skill family, including the theme skill.

**Can you change a color without changing a decision?** Try the [field report exercise](docs/mermaid-review/README.md). Separate the style, change one fill, then prove that the return path and the decline outcome survived. The guide includes editable files, an agent checklist and evidence from eight repositories.

![Mermaid Theme Builder — Apply tab showing the Extract navigation tab, palette picker, %%{init}%% and YAML format toggle, code panel, and live themed preview](docs/screenshot-latest.jpg)

---

## Features

- **[Theme a document](docs/document-themes.md)** in Apply. Paste Markdown, compare label contrast and check support at your destination. Switch destinations without repasting. Review flagged diagrams and save only the changes you choose.

- **[Check a repository](docs/theme-check-action.md)** in pull requests. A GitHub Action marks each diagram that lost the team's theme. The same check runs on your computer and can repair them.

- **35 diagram families** detected. A theme styles 34 of them. The other prints the Mermaid version. The registry tracks 10 additional gaps.
- **3 rendering looks** include Classic, Neo, and Hand-Drawn. The preview reports settings that Mermaid ignores.
- **8 renderer profiles** - mermaid.live, GitHub, GitLab, Notion, Obsidian, Confluence, CLI, Microsoft Loop/M365 - with parity matrix and contextual look warnings
- **5-tier typography hierarchy:** Diagram Title → Subgraph → Nested Subgraph → Node Label → Edge Label, with enforced parent-child sizing constraints
- **Renderer-aware output format:** toggle between `%%{init}%%` directive and YAML frontmatter; defaults to the recommended format per renderer
- **Built-in palettes:** Overkill Hill P³, AskJamie, Glee-fully, Ocean Depth, Forest Sage, Slate Ember, and Violet Mist
- **Color editor:** click swatches, see the preview update, and reset one color at a time
- **Legibility check:** every preview measures label contrast against WCAG AA, lists each color pairing, and can outline low-contrast labels. Compose shows a contrast grid with one-step fixes. See [legibility](docs/legibility.md).
- **Legibility guard:** the label and fill colors that the app derives are chosen to reach AA. Colors you declare are never rewritten.
- **Color vision simulation:** preview any diagram as protanopia, deuteranopia, tritanopia, or without color. Approximate, and never applied to exports.
- **Keeps your settings:** applying a theme preserves the diagram's title, layout, curve, and other configuration
- **8-format Download menu:** `.mermaid`, `.svg`, `.png`, `.theme.json`, `.md`, `.txt` (scaffold), `.css`, `.bundle.json`
- **Renderer-aware warnings:** alerts when the destination does not support the selected look or its Mermaid is too old for the diagram type
- **Charts you can read:** series, slices, branches and flows get distinct colors built from the theme, checked for contrast and color blindness
- **Page theme:** a `.css` stylesheet that recolors every Mermaid 13 diagram on a site, with optional dark mode
- **Stroke/border width control:** per-diagram node border width stepper in Compose (Default, 1–4 px)
- **Extract tab:** pull a theme from styled Mermaid code, or separate a diagram into content and style files and rejoin them. See [style files](docs/style-files.md).
- **Classes named by role:** 19 classes such as `step`, `decision` and `external`. The Class Library recognizes the older names and renames three of them when you ask.
- **Start fresh or from your own work:** begin a theme with neutral colors, and preview the current Apply diagram in Compose.
- **100% client-side:** your Mermaid code, palette data, and exports stay in your browser. No backend or login. Privacy-respecting Plausible analytics records one aggregate pageview only, with no cookies and no diagram or palette data. Fonts come from Google Fonts, for the app, for previews and for the fonts inside SVG and PNG downloads. Those requests name a font and never carry any part of a diagram or a palette.
- **Installable as a PWA:** service worker and web app manifest included; add to home screen or desktop for offline-capable access (app shell is cached; Google Fonts require a network connection)

---

## Tabs

### Theme-first workspace

Start in **Compose** to build a reusable visual style. The active theme name,
**Save a copy**, **Export JSON**, and **Use theme** actions stay together above
the sample preview. A compact sample is the default for new sessions; valid
saved sample choices are retained.

In **Apply**, source and destination guidance sit beside the larger preview.
On mobile, **Theme**, **Preview**, and **Code** focus on one task at a time.
**Copy code** uses the current styled output, including edits made in Code mode.
Compatibility guidance includes input, family, look, and destination advisories.
A local preview does not validate an external renderer.

**Compare samples** in Compose draws all 34 themeable diagram types in the theme
you are editing. **Paste next diagram** in Apply selects existing source for
replacement while keeping the theme. See [cross-diagram preview](docs/cross-diagram-preview.md).

The library holds complete saved themes, separate automatic drafts, and search.
**Save changes** updates a named theme; **Save as copy** creates an independent
theme. Switching a dirty theme offers Save, Keep draft, Discard, or Cancel.
Theme selection never replaces your diagram text.

The new library is additive: the original browser snapshot is retained unchanged.
Complete-theme JSON and links include typography, destination, and output
preferences. Legacy palette files and links remain readable. **Library backup**
downloads saved themes without diagram text; **workspace recovery** explicitly
includes diagram text and drafts. Browser-local storage is not a backup.
See [complete themes and recovery](docs/complete-themes.md) for compatibility and
rollback limits. Release tags and Pages runs provide deployment evidence.

| Tab | Purpose |
|-----|---------|
| **Compose** | Design a theme, configure 5-tier typography and border width, check legibility, export a prompt scaffold or page theme |
| **Apply** | Paste Mermaid code → select palette → select look → select renderer target → toggle output format → preview live → export |
| **Examples** | Browse diagram examples by family, preview with current theme, load into Apply |
| **Reference** | Diagram capability registry, what each color controls, renderer parity matrix, class library, visual guide |
| **Extract** | Paste existing themed Mermaid code to import its `%%{init}%%` or YAML frontmatter as a new custom palette, or separate its style into a paired file |

---

## Looks in Mermaid 13.0.0

The preview, SVG, and PNG downloads use the same strict renderer and follow the selected destination. Downloads use fixed colors and paint the theme's background. Expand a renderer warning to see which settings or optional features were skipped. Supply an accessible title with `accTitle` where supported. For unnamed diagrams the Builder uses a short selection of visible labels.

| Look | Mermaid 13 output | Destination requirement |
|---|---|---|
| Classic | `theme: base` with your palette | Theme variables |
| Neo | `theme: neo` with your palette | Neo theme |
| Hand-Drawn | `handDrawn: true` with your palette | Hand-drawn plugin |

Choose Mermaid Live as the destination for this Mermaid 13 code. The default export works on Mermaid 10 to 13 and writes `look`, which versions 11 and 12 read. Exports for named hosts also draw text outside shapes in a mid-tone that reaches 4.3:1 on both white and `#0d1117`, because the page can be light or dark. Check the destination before publishing. Browser-only plugins and custom fonts can differ by host. See the [migration review](docs/mermaid-13-review.md).

---

## Renderer Parity Matrix (summary)

Use this matrix as destination guidance. A local preview cannot verify which Mermaid version or optional plugins a host has installed.

| Renderer | Classic | Neo | Hand-Drawn | themeVars | CSS inject | Default format |
|----------|---------|-----|------------|-----------|-----------|---------------|
| mermaid.live | Full | Full | Full | Full | Full | YAML frontmatter |
| GitHub | Full | Full | Full | Full | None | YAML frontmatter |
| GitLab | Full | Unknown | Unknown | Full | None | `%%{init}%%` |
| Notion | Full | Unknown | Unknown | Partial | None | `%%{init}%%` |
| Obsidian | Full | Unknown | Unknown | Partial | Partial | YAML frontmatter |
| Confluence + Plugin | Partial | None | None | Partial | None | `%%{init}%%` |
| CLI (mmdc) | Full | Full | Full | Full | Full | `%%{init}%%` |
| Microsoft Loop/M365 | Full | Unknown | Unknown | Partial | None | `%%{init}%%` |

Full parity matrix with caveats is available in the **Reference** tab of the live tool.

---

## Supported Diagram Families (35 + 10 gaps)

**Drawn by Mermaid (35):** Flowchart, Sequence, Class, State, ER, Gantt, Pie, Git Graph, Mindmap, Timeline, Quadrant Chart, User Journey, Requirement, ZenUML, Kanban, Cynefin, Railroad, Swimlane, C4, Architecture, Block, Sankey, XY Chart, Packet, Radar, Treemap, Venn, Ishikawa, Wardley, Tree View, Event Modeling, Use Case, Agentflow, JSON and YAML (one family), Mermaid Version. Mermaid 13 still calls JSON and YAML beta.

**Documented capability gaps (10):** BPMN 2.0, ArchiMate, SysML, Value-Stream Map, Service Blueprint, OKR Alignment Map, DFD, Decision Tree, Org Chart, Threat Model DFD — tracked with "not natively supported" status so users know why they render as generic flowcharts.

> See the **Reference** tab for the current capability notes and known gaps.

Capabilities documented per family: stability, supported looks, theme confidence, classDef support, notes, `minMermaidVersion`.

---

## Exports

### Toolbar — three quick copy/export options

| Button | Output |
|--------|--------|
| **Styled Code** | Mermaid code with the theme directive prepended. Toggle between `%%{init}%%` and YAML frontmatter in the toolbar. |
| **Markdown** | Full markdown file — fenced code block, palette reference, and theme metadata. |
| **Prompt Scaffold** | Structured AI thread opener: diagram type + directive, color table, 5-tier typography contract, classDef vocabulary, subgraph patterns, and a drift-recovery prompt. |

### Download menu — 8 formats

| Format | Contents |
|--------|---------|
| `.mermaid` | Themed diagram source with the chosen directive format |
| `.svg` | Rendered SVG of the themed diagram |
| `.png` | Rendered PNG of the themed diagram |
| `.theme.json` | Palette data and metadata as a portable JSON file |
| `.md` | Markdown Bootstrap — same as the Markdown toolbar button |
| `.txt` | Prompt Scaffold — same as the Prompt Scaffold toolbar button |
| `.css` | Page theme that recolors Mermaid 13 diagrams on a site |
| `.bundle.json` | All palettes (built-in + custom) bundled as a single JSON file |

---

## Quick Start

```bash
pnpm install
PORT=18624 BASE_PATH=/mermaid-theme-builder/ pnpm dev
```

Then open <http://localhost:18624/mermaid-theme-builder/>. The dev server and the build both stop if `PORT` or `BASE_PATH` is missing. On Replit, the workflow sets them.

See `replit.md` for the full project overview and `AGENTS.md` for contributing rules.

### Development on Windows

All scripts in this repo are cross-platform. No WSL or bash is required.

**Prerequisites:** Node.js ≥ 24 and Git. If your pnpm is older than the version in `package.json`, use `node scripts/run-pnpm.mjs` in place of `pnpm`.

```powershell
pnpm install
$env:PORT="18624"; $env:BASE_PATH="/mermaid-theme-builder/"; pnpm dev
```

**Running E2E tests on Windows:**

```powershell
# Install Playwright's bundled Chromium (one-time)
pnpm exec playwright install --with-deps chromium

pnpm test:e2e
```

`pnpm test:e2e` invokes `scripts/run-e2e.mjs`, which on Windows runs Playwright directly (bypassing the NixOS-specific `LD_LIBRARY_PATH` setup in `scripts/run-e2e.sh` that is only relevant on Replit/NixOS).

`pnpm test:e2e` uses Chromium. CI also runs the tests that depend on the browser in Firefox and in WebKit, the engine of Safari, at desktop and iPhone size. A release runs the whole suite in Firefox and WebKit.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19.3.1 + Vite 8.4.6 |
| Styling | Tailwind CSS 4.3.5 |
| Rendering | Mermaid.js 13.0.0 |
| Type checking | TypeScript 7.1.2 (strict) |
| Testing | Vitest 5.1.2 + Playwright 1.66.1 |
| Package manager | pnpm 12.31.0 (workspaces) |
| Hosting | GitHub Pages (static) |

See [stable foundation maintenance](docs/foundation-maintenance.md) for the daily
update proposal workflow, release-age policy, CI runtime pins, and Replit host
compatibility holds. The complete version audit is generated from every tracked
package manifest and the lockfile; older dated inventories remain historical.

---

## Where this fits

Mermaid Theme Builder owns how a diagram looks. It's part of a family of projects built on [ReFolDec](https://github.com/OKHP3/refoldec), the theory of folding an idea up into finished work and unfolding it back into parts.

For what a process means, start with [BPMN for Mermaid](https://github.com/OKHP3/mermaid-diagram-bpmn). The [family map](https://github.com/OKHP3/refoldec/blob/main/ECOSYSTEM.md#the-family-map) shows every project and what it owns.

---

## Disclaimer

Not affiliated with Mermaid, Mermaid Chart, Mermaid.ai, Builders FirstSource, or any third-party brand. OverKill Hill P³ is a personal project by Jamie Hill.

## License

MIT — see [LICENSE](LICENSE).

Built by [OverKill Hill P³](https://overkillhill.com/).

---

## Agent Skill

This repo ships a SKILL.md-compatible agent skill at `skills/okhp3-mermaid-theme-builder/`. It packages the theming logic (palette registry, renderer profiles, prompt scaffold generation) into a headless, browser-free format consumable by Claude Code, GitHub Copilot, Cursor, Gemini CLI, VS Code, and OpenAI Codex.

**Skill path:** `skills/okhp3-mermaid-theme-builder/SKILL.md`

**Agent quickstart:** [`docs/agent-quickstart.md`](docs/agent-quickstart.md) maps common requests to exact actions, lists the script signatures, and says what only the app can do.

**Trigger example:**

> "Apply the OverKill Hill P³ palette to this flowchart and make it GitHub-safe"

The skill will detect the diagram family, select the appropriate themeVariables, apply renderer constraints, and return a `%%{init}%%` directive ready to paste.

**Install:** copy the whole folder, not only `SKILL.md`, because the instructions call the scripts. They need Node.js 20 or newer.

```bash
mkdir -p .claude/skills
cp -r skills/okhp3-mermaid-theme-builder .claude/skills/
```

Change `.claude/skills` to the folder your agent reads. Put it in your home folder to use the skill in every project.

| Agent | In a project | For every project |
|---|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | `~/.claude/skills/` |
| [OpenAI Codex](https://learn.chatgpt.com/docs/build-skills) | `.agents/skills/` | `~/.agents/skills/` |
| [GitHub Copilot in VS Code](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) | `.github/skills/` | `~/.copilot/skills/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `.gemini/skills/` or `.agents/skills/` | `~/.gemini/skills/` or `~/.agents/skills/` |
| [Cursor](https://cursor.com/docs/skills) | `.cursor/skills/` or `.agents/skills/` | `~/.cursor/skills/` or `~/.agents/skills/` |

The folders come from each vendor's documentation, read on December 30, 2026. The [skill's README](skills/okhp3-mermaid-theme-builder/README.md) shows how to enforce a theme in CI.

<!-- SKILLS_CATALOG_START -->
<!-- ⚠️ DO NOT EDIT THIS SECTION MANUALLY — regenerated by scripts/gen-skills-readme.py -->
<!-- Generated: 2026-12-31 06:36 UTC | Skills: 10 | Mode: project | Surface: project-skills -->

*Catalog last updated: **December 31, 2026 at 06:36 UTC** &nbsp;·&nbsp; **10** skills indexed*

| Skill | Description | Version | Category |
|---|---|---|---|
| [okhp3-mermaid-architecture](skills/okhp3-mermaid-architecture/SKILL.md) | System and solution architecture diagrams in Mermaid for technical audiences - C4 model (Context/... | 0.4.1 | diagramming |
| [okhp3-mermaid-bpmn](skills/okhp3-mermaid-bpmn/SKILL.md) | BPMN-informed business process modeling in Mermaid. Use whenever the user wants to diagram a busi... | 0.5.1 | diagramming |
| [okhp3-mermaid-core](skills/okhp3-mermaid-core/SKILL.md) | Foundation skill for ALL Mermaid diagram work. Load this first for any task involving Mermaid syn... | 0.5.0 | diagramming |
| [okhp3-mermaid-data](skills/okhp3-mermaid-data/SKILL.md) | Data model and relationship diagrams in Mermaid - entity-relationship (ER) diagrams, class diagra... | 0.4.1 | diagramming |
| [okhp3-mermaid-governance](skills/okhp3-mermaid-governance/SKILL.md) | OverKill Hill P³ Mermaid governance profile manager. Use when establishing a visual and behaviora... | 1.3.1 | developer-tooling |
| [okhp3-mermaid-publish](skills/okhp3-mermaid-publish/SKILL.md) | Rendering, exporting, and publishing finished Mermaid diagrams. Use after a diagram has passed ok... | 0.5.0 | diagramming |
| [okhp3-mermaid-repair](skills/okhp3-mermaid-repair/SKILL.md) | Syntax repair for broken Mermaid diagrams. Use when a .mmd file or fenced Mermaid block fails to ... | 0.7.0 | diagramming |
| [okhp3-mermaid-theme-builder](skills/okhp3-mermaid-theme-builder/SKILL.md) | Apply reusable color palettes and visual governance to Mermaid diagram code. Use this skill when ... | 0.7.10 | diagram-governance |
| [okhp3-mermaid-update](skills/okhp3-mermaid-update/SKILL.md) | Style-preserving update of an existing Mermaid diagram. Use when the user provides an existing .m... | 0.5.1 | diagramming |
| [okhp3-skill-promotion](skills/okhp3-skill-promotion/SKILL.md) | Promote and synchronize a project-local Agent Skill into a portable, reviewable distribution pack... | 0.1.0 | universal |

<!-- SKILLS_CATALOG_END -->
