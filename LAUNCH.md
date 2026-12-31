# Hard-Launch Materials — v1.0.0

Ready-to-post copy for the v1.0.0 public launch on Hacker News, Reddit, and Product Hunt.
**Do not post until every item in the Launch Checklist below is ticked.**

---

## Launch Checklist

Complete every item before triggering any post.

**The product is ready**

- [ ] Every v1.0.0 box in the [roadmap](docs/roadmap.md#v100--public-release) is checked, and the tag and GitHub release are published. That list is kept only there.
- [ ] `package.json` and the `index.html` description both say 1.0.0, and `node scripts/check-doc-truth.mjs` exits 0
- [ ] All browser tests pass in CI on the tagged commit
- [ ] The live site and the overkillhill.com project page both show v1.0.0

**The launch material matches it**

- [ ] The owner has confirmed the product name
- [ ] README screenshot and the six gallery screenshots are retaken after the version changes (see Gallery Plan below)
- [ ] Every count and version in the copy below matches the live app
- [ ] Hacker News lets the posting account submit a Show HN
- [ ] Optional: demo video retaken so that it shows the new version

**Not required:** directory listings. Someone else decides when they appear, so
they can't hold up a launch. The awesome-diagramming pull request was closed
without a merge, and the agentskills.my form sends nothing.
[DISTRIBUTION.md](DISTRIBUTION.md) tracks each one.

---

## Hacker News — Show HN

**Title:**

```
Show HN: Mermaid Theme Builder – renderer-aware palette enforcement for Mermaid diagrams
```

**Post body:**

```
I built a browser-only governance workbench for Mermaid diagram-as-code.

The problem it solves: Mermaid has many theme variables, each diagram type reads a
different set, and the sites that draw Mermaid run different versions. A theme that
looks right in one place can look wrong in another, and you find out by hand.

What the tool does:

- Palette editor with renderer profiles: you choose your target renderer, and the
  export is profiled to it. A color that does nothing for the diagram on screen says so.

- 35 diagram types recognized, 34 of them themed, each with the variables it reads.

- Exports: init directive, YAML front matter, Markdown, SVG, PNG, theme JSON, palette
  bundle, a CSS page theme, and a prompt scaffold for AI tools.

- Extract tab: paste existing Mermaid code with an embedded theme and the tool
  reverse-engineers the palette variables. Useful for auditing diagrams you didn't
  write.

- SKILL.md agent skill: the governance logic ships as a 10-skill machine-readable
  family for Claude Code, Cursor, GitHub Copilot, and VS Code. The skill knows the
  renderer profiles, so an agent can pick the right export format without opening
  the browser tool.

- Share links: send a theme as a URL. Your diagram text is not included.

Technically: React 19, Vite 8, TypeScript 7.1, Mermaid 13.0.0. Browser-only, no
server or account, and no diagram content is sent anywhere. The hosted site records
anonymous pageviews with Plausible. Fonts load from Google Fonts. MIT licensed.

Live: https://okhp3.github.io/mermaid-theme-builder/
Source: https://github.com/OKHP3/mermaid-theme-builder

Happy to answer questions about the renderer compatibility model or the SKILL.md
approach.
```

---

## Reddit Post

**Target subreddit:** r/mermaidjs (primary), cross-post to r/devtools or r/programming if the mods allow.

**Title:**

```
Mermaid Theme Builder v1.0.0 – renderer-aware palette enforcement, Extract tab, and AI agent skill
```

**Body:**

```
I've been working on a browser-based governance tool for Mermaid diagram theming and
it's finally at v1.0.0.

**The problem it solves**

Each Mermaid diagram type reads a different set of theme variables, and hosts run
different Mermaid versions. You usually learn which variables matter by trial and
error.

**What it does**

- **Renderer-aware export**: pick your destination (GitHub, Obsidian, GitLab,
  mermaid.live, and others) and get code profiled for it. Also SVG, PNG, theme JSON,
  a CSS page theme, and a prompt scaffold for AI tools.

- **34 themed diagram types**: flowchart, sequence, class, state, ER, gitGraph,
  Gantt, mindmap, timeline, kanban, and more, each with the variables it reads.

- **Extract tab**: paste Mermaid code that already has a theme embedded and the tool
  pulls out the palette variables. Good for auditing diagrams you inherited.

- **SKILL.md agent skill**: ships as a 10-skill machine-readable family. Drop it
  into Claude Code, Cursor, GitHub Copilot, or VS Code and your agent knows the
  renderer profiles without you explaining them.

- **7 built-in palettes** (4 utility, 3 brand), importable custom palettes, shareable
  URL state, dark/light/system mode, pan/zoom canvas, PWA installable.

**Links**

Live app: https://okhp3.github.io/mermaid-theme-builder/
GitHub: https://github.com/OKHP3/mermaid-theme-builder
Project page: https://overkillhill.com/projects/mermaid-theme-builder/

Browser-only, MIT, no login required. Happy to hear what renderer quirks you've run
into.
```

---

## Product Hunt Listing

### Tagline (≤60 characters)

```
Renderer-aware palette governance for Mermaid diagrams
```

*(55 characters — fits)*

Alternative options if the above is rejected:
```
Mermaid theming that knows your renderer's limits    (52 chars)
Brand palette enforcement for Mermaid diagram-as-code (53 chars)
```

### Description (≤260 characters for the short field)

```
Browser-only governance workbench for Mermaid. Pick your renderer (GitHub, Obsidian, GitLab, mermaid.live), apply a brand palette, and export profiled code. 34 themed diagram types, AI agent skill. MIT, no login.
```
*(212 characters)*

### Full Description (long-form listing body)

```
Mermaid Theme Builder is a browser-only visual governance workbench for Mermaid
diagram-as-code. It solves a specific problem: each diagram type reads different
theme variables and hosts run different Mermaid versions, so a theme that looks
polished in one place can look wrong in another.

**Core capabilities**

→ Renderer-aware export: choose your destination (GitHub, Obsidian, GitLab,
  mermaid.live, and others) and get code profiled for it, plus SVG, PNG, theme JSON,
  a CSS page theme, and a prompt scaffold.

→ 34 themed diagram types: flowchart, sequence, class, state, ER, gitGraph,
  Gantt, pie, mindmap, timeline, kanban, C4, and more, each with the variables it reads.

→ Extract tab — paste existing Mermaid code and pull out the embedded palette
  variables. Useful for auditing diagrams you inherited or themes from other tools.

→ SKILL.md agent skill — 10-skill machine-readable family for Claude Code, Cursor,
  GitHub Copilot, and VS Code. Your agent can apply brand governance to new diagrams
  without opening the browser tool.

→ 7 built-in palettes (4 utility + 3 brand), importable custom palettes, shareable
  theme links, dark/light/system mode, pan/zoom
  canvas, PWA installable.

**Technical**
React 19, Vite 8, TypeScript 7.1, Mermaid 13.0.0. Browser-only, no server or
account, and no diagram content is sent anywhere. The hosted site records anonymous
pageviews with Plausible. MIT licensed.
```

### Maker's First Comment

```
Hey Product Hunt 👋

I'm Jamie, the builder behind Mermaid Theme Builder.

The tool started as a personal frustration: I was trying to enforce a brand palette
across Mermaid diagrams in a GitHub-hosted docs site, and I kept discovering that
theme variables I set did nothing for the diagram on screen. So I built a reference
for which colors each diagram type reads, then wrapped a UI around it.

A few things that might be interesting if you dig in:

**What each color controls:** the Reference tab shows which colors each diagram type
reads, measured from Mermaid. A separate matrix covers what each destination supports.

**The SKILL.md export:** if you use Claude Code, Cursor, or GitHub Copilot, you can
drop the skill file into your project and your agent will know the renderer profiles.
This means you can say "apply our brand palette to this diagram for GitHub" and get
correct output without specifying which variables matter.

**The Extract tab:** this one's underrated. Paste Mermaid code from anywhere and
the tool reconstructs the palette. Good for reverse-engineering someone else's theme
or auditing diagrams before a brand refresh.

I'd love to hear two things from you:
1. Which Mermaid renderers are you actually using? (GitHub, Notion, Obsidian, etc.)
2. Are there diagram families the tool handles poorly that you'd want prioritized?

Links:
• Live: https://okhp3.github.io/mermaid-theme-builder/
• Source: https://github.com/OKHP3/mermaid-theme-builder
• Docs: https://overkillhill.com/projects/mermaid-theme-builder/
```

### Gallery Plan

Capture screenshots in this order. Each should be at 1280×800 or 1440×900.

| # | Tab/State | What to show | Caption |
|---|-----------|--------------|---------|
| 1 | Apply tab | Palette picker open, a brand palette selected, code panel showing init directive for GitHub renderer | "Renderer-aware export: pick GitHub, Obsidian, or mermaid.live and get profiled code" |
| 2 | Apply tab | Export preview pane open | "Export preview: see exact output before you copy" |
| 3 | Compose tab | Live diagram rendering with a custom palette applied | "Live branded preview: theme a flowchart, sequence, or ER diagram in real time" |
| 4 | Extract tab | Existing Mermaid code pasted, palette variables extracted | "Extract: reverse-engineer any Mermaid theme from code you didn't write" |
| 5 | Reference tab | What each color controls, open | "See which colors each diagram type reads" |
| 6 | Compose tab | Compare samples, open | "One theme, 34 diagram types: change a color and they all follow" |

**Video / GIF**
File: `docs/demo-apply-tab-loop.mp4` (1280×720, H.264, ~21 s, ~671 KB)

A screen recording showing: paste diagram code → Flowchart family auto-detected → GitHub renderer selected → format toggled %%{init}%% ↔ YAML → export preview opened → Copy clicked with "Copied!" flash.
Captured programmatically via Playwright + ffmpeg (`scripts/record-demo.mjs`).
Recapture after bumping to v1.0.0 so the version badge in the UI is correct (see Task #655).

---

## Platform-Specific Notes

### Hacker News
- Post between 09:00–11:00 US Eastern on a weekday (Tuesday–Thursday perform best).
- Do not submit to `/newest` — submit directly to the front page with the `Show HN:` prefix.
- The first comment window matters: watch the thread for 2–3 hours after posting and reply to questions promptly. HN rewards responsiveness.
- Avoid submitting the same URL twice; if the first submission doesn't gain traction, wait 30 days before trying again.

### Reddit (r/mermaidjs)
- Check the subreddit rules before posting — some subs require flair or prohibit self-promotion without prior community contributions.
- If r/mermaidjs is too small, consider r/devtools, r/programming (self-promotion rules are strict — read them), or r/ClaudeAI / r/cursor (SKILL.md angle is relevant there).
- Post at peak sub hours; for developer subs this is typically 10:00–14:00 US Eastern.

### Product Hunt
- Schedule the launch for 12:01 AM Pacific Time on a Tuesday or Wednesday.
- Have five or more supporters ready to upvote and leave genuine comments at launch — initial velocity matters for ranking.
- Post the gallery screenshots and the maker comment within the first hour.
- Tag: `Developer Tools`, `Open Source`, `Productivity`.
- Hunter: post as yourself (OKHP3/Jamie Hill); do not use a separate hunter account.
