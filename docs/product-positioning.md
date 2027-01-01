# Product Positioning — Mermaid Theme Builder

**Last updated:** 2027-01-01
**Derived from:** Market Research (`docs/market-research.md`), three independent research sessions

> **Research freshness:** This positioning preserves the June proposal. Its
> competitor comparison was corrected on December 31, 2026. Read the
> [October 14, 2026 review](market-research-review-2026-10-14.md) before relying on
> its growth thresholds, naming conclusions, or staged enterprise
> recommendations. The [promotion strategy](promotion-strategy.md) lists the claims
> that public copy may use.

---

## Canonical Positioning Statement

> **Mermaid Theme Builder is a visual governance tool for AI-generated Mermaid diagrams — not a Mermaid editor, not a color picker, and not a replacement for Mermaid Chart or Mermaid Live.**

The one-sentence version:

> *"The Material Theme Builder for Mermaid diagrams — generate a reusable theme contract, apply it across diagram families, and export a prompt scaffold so LLMs consistently produce on-brand diagrams."*

---

## What the Product IS

| Capability | Description |
|---|---|
| **Theme governance layer** | Visual editing of `themeVariables` + `classDef` sets across multiple diagram families simultaneously |
| **Diagram-type awareness** | Per-family theming surface documented; warnings when a theme feature is not supported for a given family |
| **Renderer compatibility checker** | Warns when a chosen style won't survive GitHub, GitLab, Notion, or other target renderers |
| **LLM prompt scaffold generator** | Exports a system-prompt fragment that instructs an LLM to use the current palette, classDef set, and supported `look` + theme combination |
| **Portable theme export** | `%%{init}%%` directive block, Markdown bootstrap, and JSON — all renderer-ready |
| **Static, browser-only** | No backend, no login. The app sends no diagram code unless you open it in Mermaid Live. An image that a diagram links to is fetched from its host |

## What the Product IS NOT

| Not this | Use instead |
|---|---|
| A Mermaid editor | Mermaid Live Editor, Mermaid Chart, VS Code extensions |
| A diagram collaboration platform | Mermaid Chart |
| A rendering engine | Mermaid.js (embedded) |
| An AI diagram generator | Mermaid Chart AI, Eraser, gitdiagram |
| A replacement for any existing tool | It is a companion that governs the styling layer |

---

## OKHP³ Visual Language Stack

Mermaid Theme Builder is the visual governance layer in the OKHP³ Visual Language Stack. The [family map](https://github.com/OKHP3/refoldec/blob/main/ECOSYSTEM.md#the-family-map) in the ReFolDec repository shows every project and what it owns.

Each tool is independent. You can use Mermaid Theme Builder without adopting any other.

**Where this product fits:** Mermaid Theme Builder is the last mile before rendering. It does not create diagrams, interpret processes, or understand business logic. It takes any Mermaid code from any source — including AI assistants — and governs its visual output.

**BPMN for Mermaid** is the sibling project for the process structure and workflow modeling layer. When a diagram represents a business process or approval flow, start there for notation conventions, then pass the output through Mermaid Theme Builder for styling.

**Stage 2** of the product roadmap (LLM workflow integration — MCP server, CLI lint) connects this tool to the skillz execution layer, allowing AI agents to load the `okhp3-mermaid-theme-builder` skill and apply governance profiles programmatically.

See `docs/okhp3-visual-language-stack.md` for what this repository owns and where to start.

---

## Target Audience

| Segment | Pain | How Mermaid Theme Builder helps |
|---|---|---|
| **Enterprise architects** | ChatGPT/Claude generates diagrams that never match brand colors | Export a prompt scaffold that embeds the brand palette |
| **Technical writers** | Diagrams across docs are inconsistent; each engineer uses a different palette | Share a theme link or a `.theme.json` file as a team standard |
| **Product managers** | Confluence/Notion diagrams look amateur | Apply a curated palette in 30 seconds without touching Mermaid syntax |
| **Consultants** | Client deliverables need consistent branding across 15+ architecture diagrams | Generate all diagrams from one Apply tab session with a named palette |
| **AI power users** | Generate 10+ Mermaid diagrams per week; restyling each is friction | One prompt scaffold — every subsequent LLM diagram arrives pre-styled |

---

## Competitive Differentiation

Read from product documentation on December 31, 2026. No rival was installed or tested. "Not found" means that the pages we read do not mention it.

| Feature | Mermaid Chart | Mermaid Studio | mermaid.design | **Mermaid Theme Builder** |
|---|---|---|---|---|
| Visual theme editor | Not found. Mermaid AI writes styling from a description | Yes, with a generator | Yes | Yes |
| Portable theme export | Not found | Front matter and JSON | Front matter and JSON | Front matter, directive, JSON and page CSS |
| Diagram types themed | Not stated | All it supports except C4 | Those in Mermaid 12 | 34 |
| Destination profiles | Not found | Not found | Not found | Eight, with warnings. Some share the same code |
| Contrast check | Not found | An estimate for flowchart colors | Not found | Measured on labels in the preview. It reports any it can't measure |
| Checks a repository for theme drift | Not found | Not found | Not found | `check-drift.mjs` locally, or the [GitHub Action](theme-check-action.md) |
| Help for AI assistants | Agent skill and MCP server, neither for themes | MCP server, no theme tool found | Not found | Prompt scaffold and agent skill |
| Account | Required | IDE plugin | None | None |
| Price of making your own theme | Not applicable | Paid edition | No price stated | Free, MIT licensed |

Sources: [Mermaid Chart themes](https://mermaid.ai/docs/style-and-customize/apply-a-theme), [custom styles](https://mermaid.ai/docs/style-and-customize/create-custom-styles) and [agent skill](https://mermaid.ai/docs/guides/mermaid-api-skill); [Mermaid Studio custom themes](https://mermaidstudio.dev/docs/features/custom-themes/) and [editions](https://mermaidstudio.dev/docs/editions/); [mermaid.design export](https://mermaid.design/docs/export-and-share).

---

## What Is Hard to Copy

Visual theme editing is no longer rare. Three things are still less common, and each one is upkeep more than invention:

1. **Knowing what each diagram type reads.** The app measures which colors work in each type and says when a setting does nothing.

2. **Keeping a theme after the first day.** The drift check compares every diagram in a repository with the team theme and can repair the ones that lost it.

3. **Dated evidence for each destination.** The [compatibility page](renderer-compatibility.md) says what was drawn, where and when, and which rows nobody has checked.

None of this proves demand. The [promotion strategy](promotion-strategy.md) puts ten real users ahead of any launch.

---

## Stage Strategy (Research-Recommended)

### Stage 1 — Narrow, Defensible Wedge (current)
- Theme Bundle artifact: themeVariables JSON + per-family classDef library + LLM prompt template
- Renderer parity matrix published publicly
- **Threshold to advance:** 500+ weekly theme-export users or 1+ inbound enterprise/docs-team conversation

### Stage 2 — LLM Workflow Integration
- MCP server and/or prompt scaffold snippets for Claude, ChatGPT, Cursor, Copilot
- Shipped: `check-drift.mjs` in the agent skill checks files against a team theme, and a [GitHub Action](theme-check-action.md) runs it in pull requests
- Connects to the skillz layer — agents load `okhp3-mermaid-theme-builder` and apply governance profiles programmatically
- **Threshold to advance:** Integration adopted by 1+ documentation platform team or cited in 1+ Mermaid GitHub thread as the recommended AI workflow approach

### Stage 3 — Enterprise Governance Plane
- SSO-gated central themes
- Figma variables to Mermaid themeVariables sync
- Shipped: a pre-commit recipe in the skill README. Still open: a pull request bot with theme previews
- Pricing analog: Mermaid Studio and Mermaid Chart paid tiers. Check current prices first

**Everything else in Stages 2 and 3 is deliberately out of scope for v1.0.** The "permanently out of scope" list in `docs/roadmap.md` holds for v1.0.

---

## Positioning Analogs to Use in Copy

| Use | Avoid |
|---|---|
| Material Theme Builder (m3.material.io) | jQuery UI ThemeRoller (legacy/sunset) |
| tints.dev (Tailwind palette generator) | Generic "color picker" framing |
| Bootstrap theme builders (bootstrap.build) | |

> *"If Material Theme Builder is what you use before writing any Material component, Mermaid Theme Builder is what you configure before generating any Mermaid diagram."*

---

## Naming

The display name is an open decision for the maintainer. Whatever it is, every listing says that the project is independent and not affiliated with Mermaid, Mermaid Chart, or Mermaid.ai.
