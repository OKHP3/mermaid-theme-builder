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

| Early milestone | What it established |
| --- | --- |
| V0.1, Foundation | Paste, detect, palette, preview, export, and the prompt scaffold |
| V0.2, Brand System | Three brand palettes, family-specific theming, Extract mode |
| V0.3, Architecture Hardening | React, Vite, and TypeScript monorepo, Compose tab, five-tier typography |
| V0.4, Renderer Intelligence | Renderer profiles, parity matrix, Look API, light and dark modes, diff view |
| V0.5.0, May 2026 | Capability registry, agent skill, test suite, multi-diagram splitting, shareable URLs |

## Open idea, not decided

In June 2026 a page variant embedded the live app inside the project page, with reload and fullscreen controls, instead of linking out. The current pattern is the link. Adopting the embed needs an owner decision.

## Rule for claims

Older audits describe what was true on their own dates. Don't repeat a capability count, export count, or defect from one as current without a new check.
