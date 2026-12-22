# Mermaid 13 compatibility and product review

Reviewed December 22, 2026 for Mermaid Theme Builder 0.12.0. The baseline is
[a94afaa](https://github.com/OKHP3/mermaid-theme-builder/commit/a94afaaff14efeac5195381138f196a05707cf3e).
See the [release record](https://github.com/OKHP3/mermaid-theme-builder/releases)
and [Pages deployments](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/deploy-pages.yml)
for publication status.

Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
Mermaid.ai, or any third-party brand represented by user-entered colors.

## How well does the product deliver?

The [original README](https://github.com/OKHP3/mermaid-theme-builder/blob/d5a8e65/README.md)
promised a short path from Mermaid text to a styled diagram and reusable prompt.
The [product brief](product-brief.md) explains the larger goal of defining a
visual standard once and reusing it. The practical measure is whether an author
can change diagrams, recover a theme, and export without reconstructing the
design each time.

| Outcome | Assessment | Evidence and remaining limit |
|---|---|---|
| Apply a style to existing text | Strong | Apply detects families and offers original, themed, diff, and code views. Image exports share the preview renderer. |
| Reuse the same choices | Strong | [Complete themes](complete-themes.md) retain typography, destination, and output preferences. Backups and workspace recovery have distinct privacy boundaries. |
| Compose and extract | Substantial | Compose generates instructions and reusable settings. Extract reads variables and class definitions. Arbitrary renderer CSS and visual details cannot round-trip through a palette. |
| Keep a style legible across diagram types | Partial | [Comparison](cross-diagram-preview.md) and the [registry](mermaid-capability-registry.md) expose differences. Family-specific controls still vary. |
| Reduce repeat corrections in generated diagrams | Unmeasured | Prompt scaffolds are tested as artifacts. Measuring time or prompt savings requires observing representative authoring sessions. |
| Work privately across devices | Partial | Processing and persistence stay in the browser. Device transfer uses an explicit export. [Offline access](offline-reliability.md) covers previously loaded features. |

## What changed

The [13.0.0 release](https://github.com/mermaid-js/mermaid/releases/tag/mermaid@13.0.0)
and [migration guide](https://mermaid.ai/open-source/config/migration.html)
describe a new modular renderer. We kept the standard npm package, removed the
old ZenUML adapter, and registered the official hand-drawn and ELK plugins at
13.0.0. ELK loads on request. The host keeps strict security, disables automatic
page rendering, and uses SVG text. It does not enable HTML, image labels, or
JavaScript callbacks from pasted diagrams.

- Generic and Mermaid Live output uses `theme: base` for Classic, `theme: neo`
  for Neo, and `handDrawn: true` for sketch outlines. Other named profiles
  retain legacy keys. The local preview always runs Mermaid 13. Check the actual
  host, especially for optional plugins, fonts, and CSS support.
- The preview exposes warnings for skipped settings. Correcting the diagram
  clears them. An explicit accessible title takes precedence over the fallback
  summary. Authors should supply meaningful descriptions for complex diagrams.
- The [registry](mermaid-capability-registry.md) has 35 Builder entries. It
  lists Swimlane separately and groups JSON and YAML. The version display
  reports the renderer and has no palette controls. Support status describes
  this app's coverage, independently of the vendor's syntax maturity.
- Responsive SVG dimensions now use the viewBox for PNG exports. Updated
  typography selectors target the new text elements. Inner and outer clusters
  share a tier when the SVG omits nesting. Check large custom type for clipping.
- Theme storage, palette schema, attribution defaults, and the browser-only
  architecture are unchanged. This work adds no independent BPMN parser.

## Technology decisions

The workspace audit covers the root app, Replit shell, Workbench, and skill
manifests. Run `node scripts/check-technology-versions.mjs --fail-on-errors` for
the current inventory. The reviewed candidate had 79 distinct direct packages,
92 declarations and 358 lockfile resolutions. All Actions tracked the current
major. CI targets Node 26.15.1 LTS, Python 3.15.3, and pnpm 12.30.1. The separate
Workbench also moves to Framer Motion 15.0.3. The test dependency ws uses 8.23.4
for [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr).

The one-day installation minimum and three-day automatic proposal delay stay
in place. Manual review used the newest eligible stable releases. At review,
the newer releases of `@hookform/resolvers`, `@vitejs/plugin-react`, and
`lucide-react` were under one day old. Transitive packages follow their parents'
compatible ranges. A newer major published for a child package is a review item,
not evidence that its parent supports that major.

## Acceptance and follow-up

1. Run two frozen installs, package audit, both typechecks and builds, unit and
   skill suites, formatting, documentation and workflow checks.
2. Exercise all 62 themed gallery entries with the production renderer. Verify
   actual palette colors, both output formats, plugin layouts, accessible
   names, error recovery, keyboard navigation, and warmed offline behavior.
3. Run Chromium against the production base path and the development server.
   Require hosted checks on the reviewed revision. Verify the release, live
   asset version, and public rendering after deployment.
4. Recheck publication age in [issue 83](https://github.com/OKHP3/mermaid-theme-builder/issues/83).
   Test the Replit Node, Python, and Nix selectors on the host before promotion.
   CI results do not establish host compatibility.
5. For the next product review, test representative exports on each actual
   destination, compare a repeated authoring task with and without the
   scaffold, and complete the manual accessibility and keyboard checks in the
   [roadmap](roadmap.md). Keep the 1.0 decision separate.
