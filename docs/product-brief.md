# Product Brief: Mermaid Theme Builder v0.16.0

**Project:** Mermaid Theme Builder
**Owner:** Jamie Hill / OverKill Hill P³
**Status:** Active. `main` deploys to GitHub Pages. Release tags are made separately
**Last updated:** 2026-12-24

---

## What it is

**Change the style without asking anyone to redraw the diagram.**

Jamie Hill started Mermaid Theme Builder after noticing how often a request for more consistent colors changed a diagram that already explained the process correctly. He wanted diagrams from different AI assistants and different authors to look like parts of the same publication. The author should be able to approve the content once and keep it through the next visual revision.

The design borrows from the separation of HTML and CSS. Keep a diagram as Mermaid text, maintain its visual choices independently, and bring them together for preview or publication. The Builder is an independent fan project made in appreciation of Knut, Andrew and the Mermaid team. Mermaid supplies the notation and renderer. The Builder helps authors choose, inspect and reuse a visual style.

The app has no accounts and sends no diagram content anywhere. The hosted site records anonymous pageviews with Plausible.

**Stack context:** Mermaid Theme Builder is the visual governance layer in the OKHP³ Visual Language Stack. Sibling projects include BPMN for Mermaid (process structure and workflow modeling), skillz (agent-skill execution substrate), and ReFolDec (recursive decomposition theory). See `docs/okhp3-visual-language-stack.md` for the full stack reference.

---

## The problem it solves

Consider a draft that returns to its author when a review fails. The return arrow, its direction, the condition on it and the person responsible all carry meaning. A request to change orange to blue should never turn that loop into a one-way approval.

The [original essay](https://overkillhill.com/writings/first-diagram-is-a-liar/), [Diagram Truth workbench](https://overkillhill.com/projects/diagram-truth/) and [project archive](https://github.com/OKHP3/first-diagram-is-a-liar) explain why this matters. A polished diagram still needs an author to check what it claims. A file comparison can establish what changed in the text. Only someone who understands the process can judge whether the text describes it faithfully.

Mermaid Theme Builder gives you:

1. **An independent design.** Start from scratch with neutral defaults or choose a preset. Adjust colors and typography visually. Try the theme on samples and on a copy of the diagram in Apply.
2. **Two kinds of reuse.** Save a complete theme for a collection of diagrams. Keep diagram-specific rules in a [paired style file](style-files.md) when they refer to particular classes, nodes or edges.
3. **A publishing step.** Preview the result, review the chosen renderer, and combine the parts into ordinary Mermaid. The optional prompt scaffold can carry a style into a later request without copying the working diagram.

---

## Core workflow and lifecycle modes

```
Compose -> Apply -> Repair (if needed) -> Export
```

The full lifecycle covers six modes:

| Mode | What you do |
|---|---|
| **Compose** | Build or edit a governance profile — palette, typography, look, renderer target |
| **Apply** | Apply the profile to any Mermaid diagram — paste code, preview, compare |
| **Extract** | Pull a profile from existing styled Mermaid code |
| **Update** | Re-apply a changed profile to previously styled diagrams |
| **Repair** | Fix syntax issues in Mermaid code before or after theming |
| **Export** | Package the profile as Styled Code, Markdown, Prompt Scaffold, SVG, PNG, theme JSON, palette bundle, or a `.css` page theme |

See `docs/governance-profiles.md` for the full lifecycle mode definitions.

---

## Non-goals (V1)

- No backend
- No login or user accounts
- No AI API calls
- No payment or cloud storage
- No file upload
- No fork of Mermaid
- No analytics that capture diagram content

---

## Built-in themes

### Brand presets (OKHP3 ecosystem)

| Palette | Site | Use case |
|---|---|---|
| OverKill Hill P³ | overkillhill.com | Technical, architectural, systems, executive-facing |
| AskJamie | askjamie.bot | Support flows, helpdesk, user-assistance |
| Glee-fully | glee-fully.tools | Personal productivity, consumer-facing, approachable |

### Utility palettes

- Ocean Depth — corporate blue
- Forest Sage — nature/sustainability
- Slate Ember — dark industrial
- Violet Mist — soft creative

---

## Diagram Inventory / Capability Registry

Mermaid Theme Builder includes a full Diagram Inventory accessible from the Reference tab. The registry answers four questions for every tracked diagram type:

1. **Does Mermaid support it?:** Support Status: Native, Partial, Emulatable, Gap, or External
2. **How safely can Theme Builder theme it?:** Theme Confidence: High, Medium, Generic Only, Low, or N/A
3. **Is the notation formally compliant?:** Notation Compliance: Mermaid-native, Approximation only, Not supported, or External tool recommended
4. **What example should I start from?:** Each entry links to the OverKill Mermaid Example Pack

### Mermaid families tracked (35)
Flowchart, Sequence, Class, State, ER, Journey, Gantt, Pie, Quadrant, Requirement, Git Graph, C4, Mindmap, Timeline, ZenUML, Sankey, XY Chart, Block, Packet, Kanban, Architecture, Radar, Treemap, Venn, Ishikawa, Wardley, Tree View, Event Modeling, Cynefin, Railroad, Swimlane, Use Case, Agentflow, JSON and YAML, Mermaid Version.

A theme styles 34 of them. `info` only prints the version.

### Capability gaps tracked (10)
BPMN 2.0, ArchiMate, SysML, Value Stream Map, Service Blueprint, OKR Alignment Map, Data Flow Diagram, Decision Tree, Org Chart, Threat Model DFD.

Gaps are tracked for honest reference only. **Mermaid Theme Builder does not implement unsupported formal notations.** BPMN 2.0 is a high-leverage gap but outside V1 implementation scope. Full new Mermaid diagram type creation is a separate upstream contribution lane. For BPMN-like process diagrams, see the BPMN for Mermaid sibling project.

### Style strategy summary

| Strategy | Meaning |
|---|---|
| **Full** | All themeVariables apply reliably |
| **Partial** | Most apply; some colors are managed internally |
| **Limited** | Background/text apply; diagram-specific colors do not |

---

## Attribution model

- Metadata comments are included by default in all exports
- An optional attribution badge node can be injected into flowchart diagrams only
- All exports include a non-affiliation disclaimer

---

## Canonical disclaimer

> Mermaid Theme Builder is a personal OverKill Hill P³ project by Jamie Hill. It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart, Mermaid.ai, or any third-party brand represented by user-entered colors.

---

## Success criteria (v0.5.0 — completed)

- [x] Full BFS/employer brand firewall in place
- [x] Three OKHP3 brand presets with accurate colors
- [x] 27-type capability registry (10 gap entries)
- [x] Capability note shown for non-full diagram types
- [x] Three export formats working with metadata
- [x] Live side-by-side preview with pan/zoom
- [x] Fully static — no network calls except Mermaid dependency load at build time
- [x] Attribution badge injectable for flowchart only
- [x] OKH Forge UI System (design token layer)
- [x] Renderer parity matrix (Reference tab)
- [x] Class browser (Reference tab)
- [x] Example library (26 entries, Examples tab)
- [x] skillz-compatible SKILL.md package (v0.5.0)

---

## Roadmap summary

See `docs/roadmap.md` for shipped and planned work and `docs/okhp3-visual-language-stack.md` for stack positioning.
