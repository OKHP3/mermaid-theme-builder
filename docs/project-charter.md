# Project Charter and Scope Boundaries

Copied from the project's working notes in Notion on December 26, 2026, so this repository doesn't depend on Notion. Edit this file first; the Notion page is the replica.

Audits and status notes from the hub are left out because the repository already holds newer ones. For what the app does today, use the [product brief](product-brief.md), the [roadmap](roadmap.md), and the changelog.

## Thesis

Mermaid Theme Builder is a static, browser-based **visual-governance workbench** for Mermaid diagram-as-code. Paste Mermaid, detect the family, apply a reusable theme, preview, export renderer-aware code, and generate prompt scaffolds so AI assistants stop inventing styles. No login, no backend, no AI API calls.

## What it is and isn't

| It is | It isn't |
| --- | --- |
| A theme and export workbench | A replacement for the Mermaid renderer |
| A renderer-aware governance layer | Mermaid Chart or Mermaid.ai |
| A prompt-scaffold generator | A BPMN engine |
| A reusable theme library | A backend or hosted service |

## Scope firewall

Mermaid Theme Builder is a personal OverKill Hill P³ project by Jamie Hill. It is not associated with any employer. No employer branding, examples, color systems, workflows, screenshots, or references belong in it. It is not affiliated with Mermaid, Mermaid Chart, Mermaid.ai, or any third-party brand represented by user-entered colors. See the [legal notes](legal.md) for the palette policy.

## What belongs on the project page

The project page on overkillhill.com is a tool and feature page, not a story page (ruling of 2026-06-14).

- The origin story, the ecosystem-gap argument, the community-contribution thesis, and the ROY framing belong to the article series.
- The page can point to the articles. It shouldn't retell them.

The article series mapping confirmed on 2026-09-28 is v0.6 Notion, v0.7 Replit, v0.8 Mermaid Theme Builder, and v0.9 BPMN for Mermaid. Article labels are separate from product versions.

## Where the project came from

The project grew out of the ROY and Mermaid diagram experiment behind [The First Diagram Is Usually a Liar](https://overkillhill.com/writings/first-diagram-is-a-liar/). That work showed why visual consistency needs a reusable contract.

The [changelog](../CHANGELOG.md) is the official version history. This table is a short version of it.

| Version | What it added |
| --- | --- |
| 0.1.0, April 2026 | Paste, detect, theme, preview and export. Seven palettes and three export formats |
| 0.2.0, April 2026 | Capability registry, Compose and Examples tabs, Extract, diff view, multi-diagram splitting, share links, light and dark modes |
| 0.3.0, May 2026 | App icon, corrected brand colors, better touch handling, diagram render fixes |
| 0.4.0, May 2026 | Reference tab and links to each tab |
| 0.5.0, May 2026 | Forge UI system, pan and zoom, working deployment |

The agent skill and the renderer profiles came after 0.5.0, on May 22, 2026. Older notes used names such as "Architecture Hardening" for these versions. Those names don't match the changelog, so don't use them.

## Open idea, not decided

In June 2026 a page variant embedded the live app inside the project page, with reload and fullscreen controls, instead of linking out. The current pattern is the link. Adopting the embed needs an owner decision.

## Rule for claims

Older audits describe what was true on their own dates. Don't repeat a capability count, export count, or defect from one as current without a new check.
