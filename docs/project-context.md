# Project context and release notes for agents

This page holds the background that used to open Section 9 of
[`AGENTS.md`](../AGENTS.md), and the release notes that sat in Section 9.4. They
are dated records. For what is true now, check `package.json`, `CHANGELOG.md` and
the GitHub Pages run. The rules to follow are in `AGENTS.md`.

## Project context snapshot

Foundation release verified 2026-11-02 from repository evidence, PR #131 checks,
GitHub Pages, and Replit Free acceptance. Increment 1 was approved for gated
release on 2026-11-03. Architecture context retains the 2026-10-26 baseline.

- **Identity and purpose, confirmed:** Mermaid Theme Builder is a personal
  OverKill Hill P3 browser tool for applying renderer-aware visual themes to
  Mermaid diagrams and exporting usable Mermaid, Markdown, and prompt-scaffold
  artifacts.
- **Primary users and value, confirmed/inferred:** People authoring Mermaid by
  hand or with AI use the tool to improve color governance, preview rendering,
  and reduce repeated style-correction prompts. This user-value statement is
  inferred from the README, product brief, and implemented workflow.
- **Mission, inferred:** Make Mermaid diagram styling more deliberate and
  portable across renderers without requiring server-side processing.
- **Vision, inferred:** Serve as the visual governance layer in the OKHP3
  Visual Language Stack while remaining a small, static, privacy-respecting
  utility.
- **Current status, confirmed:** The root package is version `0.17.0`, and the
  application source plus CI and GitHub Pages deployment workflows are present.
  Version `0.7.0` was published from `fd03013` after PR #131 passed its required
  checks and Replit Free acceptance. Pages deployment and the live version were
  verified. Versions `0.13.0` to `0.15.0` followed on 2026-12-23 and 24. Release
  tags are made separately. Mermaid is pinned to `13.0.0`. Preview and image exports share
  the ELK and hand-drawn plugins. The registry covers 35 entries. The post-release repeat-install policy
  fix merged in PR #133. Version `0.8.0` packages the owner-approved theme-first
  workspace without changing saved data or export contracts. Its package
  version is not deployment evidence; verify the release tag and Pages run.
  Broader Governance Profiles work and `1.0.0` remain planned.
- **Architecture, confirmed:** The root package is the application. The
  workspace also contains a thin Replit artifact package. Runtime diagram
  processing is browser-only, with local browser persistence and no backend,
  database, login, AI API, or analytics transport for pasted diagram content.
- **Core workflow, confirmed:** paste Mermaid -> detect family -> select or edit
  a palette and renderer profile -> preview original and themed output -> copy
  or export.
- **Known guidance gap:** The project-local `skills/` tree is the canonical
  distribution source for the headless skill package. The `.agents/skills/`
  tree contains agent support packages and a generated catalog. Do not assume
  unrelated skill packages are synchronized. The link-check script scans every
  tracked Markdown file.
- **Maintenance rule:** When the package, runtime, workspace layout, workflow
  names, skill path, or release status changes, update this snapshot and the
  relevant inventory entries using verified repository evidence. Do not treat
  inferred mission or vision statements as implementation guarantees.
- **Technology audit, verified 2026-09-18:** `docs/technology-inventory.md`
  records the deployed root app, the separate `artifacts/mermaid-theme-workbench/`
  package, skill support scripts, runtimes, and action dependencies. The daily
  technology workflow audits all tracked package manifests and lockfile entries.
  `foundation-updates.yml` proposes npm, Node and Python updates. Dependabot
  handles GitHub Actions updates and security fixes. Runtime and Mermaid
  compatibility reviews remain required before release. A local edit is not evidence of hosted activation.
  The current exact-pin proposal workflow is `foundation-updates.yml`; see
  `docs/foundation-maintenance.md`. CI runtime pins are `.node-version` and
  `.python-version`; Replit host selectors are separately verified.
  On 2026-11-02, both hosted maintenance workflows completed successfully.
  The updater proposed zero eligible changes; the audit retained the explicit
  release-age and Replit host migration holds in review issue #83.

## Release notes

Version 0.16.0 adds destination checks to document review. Keep host evidence
separate from local contrast and renderer measurements. Preserve incompatible
blocks and require opt-in when selected host support is unverified. Check the
package, release tag, Pages deployment and Replit checkout independently.

Version 0.15.0 writes one of three kinds of code: for Mermaid 13, for any version
from 10 to 13 (the default), or for a named host. See `resolveMermaidConfigTarget`
in `src/lib/theme-engine.ts` and `docs/mermaid-theming-reference.md`.

Version 0.14.0 adds [document themes](document-themes.md). Check each
eligible block locally before offering a change. Preserve authored configuration,
diagram bodies and surrounding text. Keep reports free of labels, document text
and renderer messages. Verify the tag, Pages and Replit independently.

Version 0.13.0 added the legibility check and guard. Every preview measures
label contrast from the rendered SVG. `src/lib/family-theming.ts` keeps derived
text and fill pairings at WCAG AA, with the helpers in `src/lib/contrast.ts` and
`src/lib/chart-colors.ts`. Rule: colors a palette declares are never rewritten by
the engine; derived family variables are the engine's to keep readable. After any
Mermaid upgrade, run the rendered sweep in `e2e/legibility.spec.ts`,
`pnpm check:older-mermaid` and `pnpm check:real-diagrams`. Run the last one after
any change to the theme engine too, once the skill core is rebuilt. See `docs/legibility.md`. Check release and Pages
status separately.

Version 0.12.0 was published from d9ece8f. Pages run 51126365292 and Replit
main were verified. The 0.12.1 candidate repairs narrow guidance panes.
Version 0.12.0 uses native ZenUML and separate Mermaid 13 and legacy export
settings. See `docs/mermaid-13-review.md` for the compatibility boundaries.
CI targets Node 26.15.1 and Python 3.15.3. Check release and Pages status separately.

Increment 4 (v0.10.1) repairs application-scoped offline caching without changing
theme storage or dependency pins. It preserves sibling caches and bypasses
unversioned development modules. Offline use covers features warmed online, not
every diagram family automatically. See `docs/offline-reliability.md`.

Increment 3 (v0.10.0) adds on-demand cross-diagram comparison and repeat-use
actions without changing storage or dependency pins. PR #139 merged as ded312b
after required checks. Pages run 41790125567 and live v0.10.0-ded312b were verified
on 2026-11-04. See `docs/cross-diagram-preview.md`.

Increment 2 (v0.9.0) was released on 2026-11-04 from PR #137, merge 3e4ef7b. Its
additive `mtb.state.v2` library preserves `mtb.state.v1`, separates drafts from
named saves. Pages run 41787273594 and live v0.9.0-3e4ef7b were verified.
See `docs/complete-themes.md`. Mermaid and other dependency pins are unchanged.
