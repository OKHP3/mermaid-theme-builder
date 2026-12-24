# OKHP³ Visual Language Stack

**Last updated:** 2026-12-23
**Status:** Active positioning reference

---

## Overview

The OKHP³ Visual Language Stack is a set of related tools and frameworks that together cover the full lifecycle of structured visual communication — from capturing intent, to generating notation, to enforcing governance, to rendering reliably across environments.

Each layer in the stack is independent. You can use any layer without adopting the others. But when used together they form a coherent pipeline from raw intent to governed, brand-consistent visual output.

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart TD
  subgraph argument [Why: the argument]
    liar[The First Diagram Is Usually a Liar<br/>article, field guide, evidence]
  end
  subgraph meaning [What the process means]
    bpskill[BP-SKILL process skills<br/>capture and narrative]
    pns[Process Narrative Specification]
    bpmn[BPMN for Mermaid<br/>bpmn-beta plugin and playground]
  end
  subgraph look [How it looks]
    mtb[Mermaid Theme Builder<br/>themes, destinations, legibility]
  end
  subgraph agents [How agents do the work]
    skillz[Skillz<br/>catalog and distribution of skills]
  end
  dest([Your docs, repos and wikis])
  liar -. explains .-> bpskill
  bpskill --> pns --> bpmn
  bpmn -- diagram source --> mtb
  mtb -- styled source --> dest
  skillz -. distributes .-> bpskill
  skillz -. distributes .-> mtb
```

ReFolDec, the recursive decomposition theory behind the stack, sits upstream of all four and is described below. The picture-first walkthrough for people is [`visual-guide.md`](visual-guide.md). Agents start at [`agent-quickstart.md`](agent-quickstart.md).

---

## Layer Descriptions

### ReFolDec

Recursive folding and decomposition — the upstream transformation theory that governs how complex structures are broken down, represented, and reconstructed. ReFolDec provides the conceptual grammar that other layers in the stack draw on when parsing, simplifying, or recomposing structured representations.

In the context of Mermaid diagrams, ReFolDec thinking applies when you need to take a complex system description and decide which level of abstraction to express, which elements to collapse into a single node, and which boundaries to render explicitly.

### skillz

The agent-skill execution substrate. skillz defines a flat, portable skill package format that allows AI agents to apply domain-specific knowledge — theming a Mermaid diagram, generating a governed output, enforcing a diagram output contract — as a reusable, versioned, and composable capability.

Mermaid Theme Builder ships as a skillz-compatible skill package (`okhp3-mermaid-theme-builder`). When loaded by an agent, the skill instructs the agent how to detect diagram families, select renderer profiles, apply governance profiles, and export contract-compliant output — without requiring any special tool infrastructure.

See `skills/okhp3-mermaid-theme-builder/SKILL.md` for the current skill definition.

### BPMN for Mermaid

A sibling OKHP³ project. BPMN for Mermaid covers the process structure and workflow modeling layer — how to express business processes, decision flows, approval chains, and handoff sequences using Mermaid notation with explicit BPMN-like semantics.

Because standard Mermaid flowcharts can approximate BPMN-like visuals but do not implement BPMN 2.0 semantics (event types, gateways, pools, lanes, message flows, execution meaning), BPMN for Mermaid provides the structural and notational conventions that close that gap as far as text-based diagramming allows.

For process and workflow diagrams, start in BPMN for Mermaid to establish the structure, then pass the resulting Mermaid code through Mermaid Theme Builder for governance and styling.

Use the `okhp3-visual-process-modeling` skill for `bpmn-beta` diagrams, or `okhp3-mermaid-bpmn` for a BPMN-informed flowchart, when the goal is process structure or workflow notation. Use the `okhp3-mermaid-theme-builder` skill when the goal is visual governance, palette application, or export scaffolding.

### Mermaid Theme Builder

The visual governance, palette, and style-contract layer. Mermaid Theme Builder governs:

- **Color palette** — which colors are used for which semantic roles across all diagram families
- **Typography** — font family and size hierarchy across title, subgraph, node label, and edge label tiers
- **Look** — Classic, Neo, or Hand-Drawn rendering style
- **Renderer profile** — which constraints apply to the target rendering environment (GitHub, Notion, M365 Loop, Obsidian, Confluence, etc.)
- **Lifecycle modes** — Apply, Extract, Compose, Update, Repair, and Export stages of the diagram governance workflow
- **Output contract** — the structural rules that govern AI-generated Mermaid code

Mermaid Theme Builder is a fully static browser tool — no backend, no login, nothing transmitted. See `docs/governance-profiles.md` for the Governance Profile concept.

---

## How the Layers Relate

| Question | Which layer answers it |
|---|---|
| How should I decompose and represent this system? | ReFolDec |
| Which skill should my AI agent load to do Mermaid work? | skillz |
| How should I express this business process in Mermaid notation? | BPMN for Mermaid |
| What colors, typography, and look should this diagram use? | Mermaid Theme Builder |
| Will this diagram render correctly in GitHub / Notion / Loop? | Mermaid Theme Builder — renderer profiles |
| How do I get my AI to generate consistently styled diagrams? | Mermaid Theme Builder — Prompt Scaffold export |

---

## Choose the Right Starting Point

**Starting from a business process or workflow?**
Use BPMN for Mermaid to structure the notation, then Mermaid Theme Builder to apply the governance profile.

**Starting from an existing Mermaid diagram?**
Use Mermaid Theme Builder in Apply or Extract mode directly.

**Starting from a color palette or brand guide?**
Use Mermaid Theme Builder Compose mode to build the governance profile first.

**Starting from AI-generated Mermaid output?**
Paste into Mermaid Theme Builder Apply tab, then export the Prompt Scaffold so future AI output arrives pre-governed.

**Building a reusable AI agent that generates diagrams?**
Load the `okhp3-mermaid-theme-builder` skill into your agent. Export a Governance Profile from the live tool, then inject it into the skill as the active palette and renderer target.

---

## Versioning

Each layer versions independently. Compatibility between layers is maintained through the shared output contract (`docs/diagram-output-contract.md`). Any tool in the stack that produces Mermaid code should produce code that satisfies the diagram output contract.

| Layer | Where its current version is recorded |
|---|---|
| Mermaid Theme Builder | `package.json` and `CHANGELOG.md` in this repository |
| okhp3-mermaid-theme-builder skill | `skills/okhp3-mermaid-theme-builder/SKILL.md` |
| BPMN for Mermaid | That repository |
| skillz | That repository |

## Skill ownership

Each skill package has one owner. The packages under `skills/` in this repository are the owner copies for every package that declares `okhp3/mermaid-theme-builder` as its origin. The Skillz repository keeps the ledger of every copy across the stack and a check that reports drift between a copy and its owner. The ledger was proposed in `OKHP3/skillz` pull request 352 as `docs/SKILL-SURFACES.md`.
