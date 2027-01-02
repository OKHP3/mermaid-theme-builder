# OKHP³ Visual Language Stack

**Last updated:** 2026-12-27
**Status:** Pointer. The map lives in ReFolDec.

The one map of how the OKHP³ projects fit together is the [family map](https://github.com/OKHP3/refoldec/blob/main/ECOSYSTEM.md#the-family-map) in the ReFolDec repository. This page used to draw its own version. It now covers only what this repository owns and where to start.

## What this repository owns

Mermaid Theme Builder is the visual governance layer: how a diagram looks, not what it means. It owns:

- **Color palette**: which colors carry which semantic roles across all diagram families
- **Typography**: font family and size hierarchy across title, subgraph, node label, and edge label tiers
- **Look**: Classic, Neo, or Hand-Drawn
- **Renderer profile**: the constraints of the place the diagram will be shown
- **Lifecycle modes**: Apply, Extract, Compose, Update, Repair, and Export. Update and Repair are ways of working, not tabs
- **Output contract**: the structural rules for AI-generated Mermaid code, in [`diagram-output-contract.md`](diagram-output-contract.md)

It is a static browser tool with no backend and no login. See [`governance-profiles.md`](governance-profiles.md) for the Governance Profile concept.

## Choose the right starting point

| You have | Start with |
|---|---|
| A business process or workflow | [BPMN for Mermaid](https://github.com/OKHP3/mermaid-diagram-bpmn) for the structure, then this tool for the styling |
| An existing Mermaid diagram | Apply or Extract |
| A color palette or brand guide | Compose |
| Mermaid code from an AI assistant | Apply, then export the Prompt Scaffold so the next output arrives styled |
| An agent that generates diagrams | The `okhp3-mermaid-theme-builder` skill, with a Governance Profile exported from the live tool |

Use the `okhp3-visual-process-modeling` skill for `process-map` diagrams, or `okhp3-mermaid-bpmn` for a BPMN-informed flowchart. Use `okhp3-mermaid-theme-builder` for palettes, visual governance, and export scaffolding.

## Skill ownership

Each skill package has one owner. The packages under `skills/` in this repository are the owner copies for every package that declares `okhp3/mermaid-theme-builder` as its origin. The Skillz repository keeps the ledger of every copy and the check that reports drift, in [`docs/SKILL-SURFACES.md`](https://github.com/OKHP3/skillz/blob/main/docs/SKILL-SURFACES.md).

## More

- [`visual-guide.md`](visual-guide.md): the picture-first walkthrough for people
- [`agent-quickstart.md`](agent-quickstart.md): where agents start
