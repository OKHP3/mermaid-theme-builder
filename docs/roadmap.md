# Roadmap

## Revitalization status (2026-12-31)

Version 0.17.0 names diagram classes after the ReFolDec roles and renames old classes in saved diagrams on request. It also adds an interactive visual guide, separate content and style files in Extract, and a preview of the current diagram in Compose. Diagrams inside other diagrams take the theme, Microsoft Loop accepts the exports, and a shared theme can no longer put a script in an SVG download. See the [changelog](../CHANGELOG.md).

Version 0.16.1 fills the reference files of the Mermaid skill family, brings the core skill to all 35 diagram types and tests both against Mermaid.

Version 0.16.0 checks a document against the chosen destination. Recheck the same text for another renderer, inspect flagged blocks and keep incompatible diagrams unchanged. See [document themes](document-themes.md).

Version 0.15.0 keeps diagram settings when a theme is applied, writes SVG files that work outside browsers, themes every Mermaid 13 diagram type that has colors, and adds page themes and a color reference. See the [changelog](../CHANGELOG.md).

Version 0.14.0 brings reuse to whole Markdown documents. Authors can preview a switch, protect existing configuration, measure legibility, and take the style brief to another document. See [document themes](document-themes.md) for acceptance criteria and limits. Next, verify representative outputs in destination hosts and observe whether authors need fewer correction prompts.

Version 0.13.0 added a measured legibility check, a legibility guard in the theme engine, and color vision simulation. A browser sweep of every built-in theme and gallery example found 1,135 of 8,436 labels below WCAG AA in 0.12.1. The guard brought that to 10, all in one example that hard-codes its own label colors. See [legibility check and guard](legibility.md). Tag and Pages status establish release, not this note.

The 0.12.1 patch keeps destination controls and syntax guidance readable in narrow source panes. It retains the 0.12.0 renderer and stored themes.

Version 0.12.0 brings Mermaid 13 to Compose, Apply, Extract, and image downloads. It adds renderer warnings and gallery checks while keeping existing saved themes and older destination formats. See [compatibility and release tasks](mermaid-13-review.md).

- Foundation modernization: v0.7.0, followed by the reviewed pin refresh in PR #134.
- Increment 1: theme-first workspace, released as v0.8.0.
- Increment 2: complete saved themes and recoverable local library, released as
  [v0.9.0](https://github.com/OKHP3/mermaid-theme-builder/releases/tag/v0.9.0).
  Pages run 41787273594 and live revision 3e4ef7b were verified.
  See [complete themes](complete-themes.md).
- Increment 3: cross-diagram preview and repeat-use polish, released as
  [v0.10.0](https://github.com/OKHP3/mermaid-theme-builder/releases/tag/v0.10.0).
  Pages run 41790125567 and live revision ded312b were verified.
  See [preview behavior](cross-diagram-preview.md).
- Increment 4: bounded offline-cache repair, released as
  [v0.10.1](https://github.com/OKHP3/mermaid-theme-builder/releases/tag/v0.10.1).
  See [offline boundaries](offline-reliability.md).
- Mermaid 12.3 compatibility upgrade: released as
  [v0.11.0](https://github.com/OKHP3/mermaid-theme-builder/releases/tag/v0.11.0).
  Pages run 41857506348 and live revision e82740f were verified.
  See [compatibility review](mermaid-12-3-review.md). Theme schemas are unchanged.
- Increment 5: theme-management keyboard safety, released as
  [v0.11.1](https://github.com/OKHP3/mermaid-theme-builder/releases/tag/v0.11.1). See [keyboard behavior and boundaries](theme-keyboard-safety.md).
- Follow-on improvements are authorized when viable, with separate scope and validation.
  This does not satisfy or waive the v1.0 gates below.

The dated sections below retain the earlier roadmap history. Release tags and
Pages runs, not this document alone, establish deployment.

The original revitalization has three formal increments. Follow-on numbers are
not a promise of six releases. Current open work includes the
[v1.0.0 gates](#v100--public-release), dependency review in issue #83, and the embedded-distribution review in issue #98.
Existing Replit tasks remain a separate administrative record, not automatically
Done because a related GitHub change shipped. No v1.0 readiness claim is made.

> **Status as of 2026-08-05:** Tags: `v0.5.0` (2026-05-12), `v0.6.0` (2026-08-04), `v0.6.1` (2026-08-05). The live app's Reference tab catalogs 31 diagram families and a 10-skill Agent Skills catalog.

## v0.1.0 — Foundation (Shipped 2026-04-23)

- Static React + Vite + Tailwind CSS v4 app, no backend
- 15 diagram family auto-detection
- 7 built-in palettes (3 OKHP3 brand + 4 utility)
- Live side-by-side preview (Original / Themed)
- Three export formats: Styled Code, Markdown Bootstrap, Prompt Scaffold
- Two-way live color editor
- Attribution system (metadata comments + badge)
- MIT license, README, GitHub Pages deployment

---

## v0.2.0 — Capability Registry + Persistence (Shipped 2026-04-25)

- **Diagram Capability Registry** — 27 families tracked with support levels, confidence, compliance, and example files
- **10 capability gap entries** — honest "not supported" tracking for BPMN 2.0, ArchiMate, SysML, VSM, etc.
- **OverKill Mermaid Example Pack** — 26-entry example library with inlined `.mmd` content
- **Examples tab** — browse brand-matched examples per palette
- **`CapabilityNote`** — inline note for non-full-support diagram types
- **Render-safety warnings** — init directive conflicts, non-printable chars, long labels
- **localStorage persistence** — palette edits survive reload
- **URL-encoded palette sharing** — hash-fragment encoding
- **Import/export palette** as JSON; export all as bundle; export as CSS custom properties
- **Dark/light/system mode toggle**
- **Keyboard shortcut** `Ctrl+Shift+C` to copy Styled Code
- **Diagram family override** — manual selector
- **Compose tab** — build and edit custom palettes
- **Diff view** — three-mode Original / Themed / Diff
- **Multi-diagram paste splitting**
- **Extract mode** — reverse-engineer theme from existing `%%{init}%%`
- **Family-specific theming overlays** (sequence, ER, etc.)
- **Prompt Scaffold v2** — classDefs, YAML frontmatter, repair templates
- **Documentation suite** — AGENTS.md, PRODUCT_BRIEF, BRAND_PRESETS, ATTRIBUTION, LEGAL, MERMAID_CAPABILITY_REGISTRY, MERMAID_THEMING_REFERENCE, RELEASE_CHECKLIST, THEME_METADATA, DEPLOYMENT
- **`MERMAID_VERSION_VERIFIED`** governance constant
- **PWA manifest + service worker**

---

## v0.3.0 — App Icon + Palette Corrections (Shipped 2026-05-05)

- **Custom app icon** — "Forked Flow" SVG + PNG rasters (`scripts/generate-icons.mjs`)
- **Corrected OKHP3 palette hex values** — accurate colors for OverKill Hill, AskJamie, Glee-fully
- **Touch compatibility** improvements for mobile preview interactions
- **Diagram render fixes** — requirements, sequence, fishbone, comma parsing

---

## v0.4.0 — Reference Tab + URL Routing (Shipped 2026-05-05)

- **Reference tab** — `DiagramInventory` + `ClassBrowser` as a standalone tab
- **URL routing** — tab state encoded in URL hash
- **Filterable/searchable DiagramInventory** — All / Native / Beta+Partial / Experimental / Gaps filter tabs
- **`ClassBrowser`** — collapsible CSS class reference panel

---

## v0.5.0 — Forge UI System + Pan/Zoom + CI/CD (Shipped 2026-05-12)

- **OKH Forge UI System v0.1.0** — structured design token layer (8 sections, canonical `--okh-forge-*` tokens, utility classes)
- **`docs/design-system.md`** — design system reference
- **Pan and zoom on all diagram previews** — drag-to-pan, scroll zoom, pinch zoom, control toolbar
- **GitHub Pages CI/CD fixed** — pnpm/action-setup@v6 wired correctly; actions upgraded to current versions
- **5 security CVEs resolved** — mermaid upgraded to 11.15.0; uuid override `^11.1.1`

---

## v0.6.0 — P0 Capability Fixes + Documentation Truth Sync (Shipped 2026-08-04)

**Status:** Shipped. Tag: `v0.6.0`.

### Shipped

- **Extract tab restored** — dedicated Extract nav tab re-registered; `#extract` URL resolves
- **Renderer-aware output format toggle** — `%%{init}%%` / YAML frontmatter pill in Apply ExportToolbar; defaults per renderer; persisted
- **Stroke/border width control** — "Node border width" button group in Compose Look section (Default / 1–4 px)
- **YAML frontmatter generation** — `buildFrontmatter()` aligned with `buildInitDirective` for look, family, typography
- **8-renderer README** — m365-loop / Microsoft Loop added to the README parity matrix table
- **Skills catalog (README)** — auto-generated README catalog block regenerated to 10 skills; `okhp3-mermaid-governance` v1.1.0 and `okhp3-skill-promotion` v0.1.0 appear. Note: `src/data/skills-catalog.ts` (app Reference tab) registration of `okhp3-skill-promotion` completed in v0.6.1.
- **Documentation truth sync** — README family count, Exports section, Tabs table, and renderer count all match the live app
- **Neutral Enterprise retired** — removed from planning documents (was never in code)

### Governance Profile

- [x] **Named governance profile export** - bundle palette + look + typography + renderer target + classDef overlay as a single named, shareable artifact (`.theme.json` already exists; formalize the bundle concept) (shipped in v0.9.0 as complete saved themes; checked 2026-12-23)
- [x] **Governance profile concept documentation** - shipped (`docs/governance-profiles.md`). File existence confirmed 2026-08-04.
- [x] **Diagram output contract documentation** - shipped (`docs/diagram-output-contract.md`). File existence confirmed 2026-08-04.
- [x] **OKHP3 Visual Language Stack reference** - shipped (`docs/okhp3-visual-language-stack.md`). File existence confirmed 2026-08-04.

### Palette

- [x] **User palette CRUD** - save, rename, delete, reorder user-created palettes (persist in localStorage) (shipped in v0.9.0 as saved themes; checked 2026-12-23)
- [x] **"Copy share link" button** - surface URL-encoded palette sharing prominently in palette editor UI (encoding already exists in persistence.ts) (shipped as Share Via URL; checked 2026-12-23)
- [ ] 3 to 5 additional community palettes (not brand-locked)

### Export

- [x] **Export preview pane** - read-only code pane showing all three export formats before copy/download (shipped; it shows the themed code, not all three export formats; checked 2026-12-23)
- [x] **Family-specific Prompt Scaffold templates** - per-family scaffold sections (flowchart, sequence, class, ER) (shipped; checked 2026-12-23)

### Mermaid 11.14-11.15 Coverage

- [x] **Event Modeling example** - add example `.mmd` for the new 11.15 diagram type; update capability registry `examplePending` to false (shipped; checked 2026-12-23)
- [x] **Look mode per-family warnings** - show a warning in Apply tab when `look: handDrawn` or `look: neo` is unsupported for the detected diagram family (shipped; checked 2026-12-23)
- [x] **Renderer compatibility warnings** - surface "CSS injection blocked on GitHub" and "classDef unsupported for sequence/Gantt" as contextual warnings in the export bar (shipped; checked 2026-12-23)
- [x] **Microsoft Loop / M365 Copilot renderer profile** - registered in renderer-parity.ts; surfaced in renderer selector and Reference tab parity matrix (shipped; checked 2026-12-23)
- [ ] **Timeline direction** - document `LR`/`TD` direction support in capability notes and expose in family-specific overrides
- [x] **Root-level `htmlLabels`** - emit at root config level in `%%{init}%%` exports (11.13+ migration: deprecated `flowchart.htmlLabels`) (shipped; checked 2026-12-23)

### Testing

- [x] **Playwright smoke tests** - confirmed shipped and actively growing: `e2e/` has 25+ spec files and a wired `test:e2e` script as of 2026-08-04, well beyond the original "core pipeline" smoke-test scope

### v1.0.0 evaluation

v1.0.0 is not earned yet. The open gates are listed under [v1.0.0](#v100--public-release).

---

## v0.6.1 — Privacy Fix, Length Safety, Skills Truth Sync (Shipped 2026-08-05)

**Status:** Shipped. Tag: `v0.6.1`.

### Shipped

- **GA4 analytics removed** — measurement ID `G-VJ1BKXS27H` removed; `usePageTracking` hook deleted; zero outbound network requests during normal use
- **Privacy copy corrected** — README updated to accurately reflect no data collection
- **DECISIONS_NEEDED.md** — standing process record for ambiguous product decisions; analytics policy resolved as Option A (no analytics)
- **Windows portability** — `preinstall`, `run-e2e`, and `start-e2e-server` scripts rewritten in cross-platform MJS; `playwright.config.ts` rewrote Chromium detection and path handling using `path.delimiter` / `path.sep`
- **Init-directive length warning** — Mermaid parser-level ceiling confirmed absent (measured across 8.14.x / 10.5.x / 11.x); `initDirectiveSafeLength` field added to all 8 renderer profiles; `checkInitDirectiveLength()` utility wired into Apply tab `exportAdvisories`; 28 unit tests
- **Skills catalog reconciled** — `src/data/skills-catalog.ts` (app Reference tab) updated to register all 10 skills; `okhp3-skill-promotion` v0.1.0 added; stale README drift notes removed
- **Version truth sync** — `package.json` → 0.6.1; `TOOL_VERSION` → 0.6.1; `okhp3-mermaid-theme-builder` skill version → 0.6.1; `docs/attribution.md` updated; `CHANGELOG.md [0.6.0]` overstatement corrected
- **PWA claim** — README updated to "installable as a PWA" (service worker + manifest confirmed present at `public/sw.js` + `public/manifest.webmanifest`)

---

## v0.7.0 - Mermaid 12 compatibility

Owner approved this release scope on October 26, 2026, gated on required checks
and Replit preview acceptance. It covers the renderer migration, explicit
Classic/Dagre defaults, security dependency corrections, and limited use case
beta detection. See [upgrade evidence](mermaid-12-review-2026-10-26.md).
The package version alone does not prove release, deployment, or Replit parity.

## Governance Profiles expansion - planned, version unassigned

The broader work formerly penciled in for v0.7.0 remains planned. The
compatibility release does not complete or cancel those requirements.

---

## v0.8.0 - Theme-first workspace, Increment 1

Owner approved Increment 1 for gated merge and release on November 3, 2026.
The scope includes named-theme actions, a larger preview, focused mobile views,
destination-aware guidance, and keyboard-contained theme saving. Existing
storage contracts, imports, exports, and hash routes are preserved. Profile
migration and the three-slot storage limit are not changed.

The package version alone does not prove release, deployment, or Replit parity.

## Editor, accessibility, and layout tier tokens - planned, version unassigned

**Status:** Planned

- [ ] **Layout tier tokens** — `:::zone.primary`, `:::zone.system`, `:::lane.human`, `:::lane.automated` as semantic classDef additions; encodes structural role, not just color tier (see `docs/governance-profiles.md`)
- [ ] **Syntax-highlighted code editor** — CodeMirror or Monaco micro-bundle for the paste area
- [ ] **Auto-load brand example on palette switch** — pre-fill Apply tab with matching example when no code is present
- [x] **WCAG 2.1 AA audit** — axe-core review + remediation of critical/serious violations; see `docs/accessibility-audit.md` (2026-08-24)
- [ ] Configurable Prompt Scaffold sections — select which sections to include

---

## v1.0.0 — Public Release

**Status:** Planned

**Goals:** Polish, publish, and make the site properly discoverable.

**Readiness review:** [`docs/equilibrium-review-v1-readiness.md`](equilibrium-review-v1-readiness.md)
and its [machine-readable record](equilibrium-review-v1-readiness.json), completed
2026-09-07. Decision: **defer-for-evidence** for `v1.0.0`; continued `v0.6.2`
use is approved only with explicit renderer, accessibility, safety, and
non-sensitive-use limits.

These boxes are the only list of v1.0.0 gates. Other files link here and don't
repeat it. A test stops the version from reaching 1.0.0 while a box is open.

**Done**

- [x] **Analytics settled:** Plausible counts one page view with no cookies, query string, hash, diagram or palette data. The owner's look at the Plausible dashboard is a follow-up, not a gate. See [the decision](../DECISIONS_NEEDED.md) (2026-08-24).
- [x] **Accessibility, automatic scans:** axe-core finds no Critical or Serious WCAG 2.1 A or AA problem. See the [accessibility audit](accessibility-audit.md) (2026-08-24).
- [x] **Accessibility, keyboard, zoom and high contrast:** the theme picker, menus and dialogs work from the keyboard, each Tab stop shows its focus, and every tab fits at 400% zoom. See the [accessibility audit](accessibility-audit.md) (2026-12-31).
- [x] **Search files:** `robots.txt` and `sitemap.xml` ship with the site (checked 2026-12-23).
- [x] **Hostile input:** tests show that hostile diagrams, imported palettes, share links and saved data can't run code or break an export. They cover known attack shapes in Chromium. See gate S in the [readiness review](equilibrium-review-v1-readiness.md#10-status-addendum-2026-12-31) (2026-12-31).

**Open**

- [ ] **Accessibility, screen reader:** a person completes the [short screen reader script](accessibility-audit.md#screen-reader-script) and records the result.
- [ ] **Release checks:** pushing a version tag runs typecheck, unit tests and the build on that commit. The workflow is built, with the browser tests and the link check too, and the first real tag is its first full run. A [rehearsal](https://github.com/OKHP3/mermaid-theme-builder/actions/runs/53164105594) without a tag passed on 2027-01-01. It ran the extended workflow from pull request #218, which was not merged yet. See CLM-13 in the readiness review.
- [ ] **Release cadence:** every version from 0.17.0 on has a Git tag and a GitHub release with its changelog notes. Earlier gaps stay as they are: 0.12.1, 0.13.0, 0.15.0, 0.16.0 and 0.16.1 have neither, and 0.6.2, 0.6.3 and 0.6.4 have a tag but no release. A tag on one of those old commits would run the release workflow stored in that commit. That one runs no tests, and it can replace the README screenshot with an old one. The changelog already says what each version changed.
- [ ] **Second readiness review:** repeat the review on the release candidate. The evidence for the core journeys (gate C) and for palettes and saved profiles (gate E) is [ready](equilibrium-review-v1-readiness.md#11-status-addendum-2027-01-01). Results from other Mermaid hosts (gate D) are still missing. An earlier [addendum](equilibrium-review-v1-readiness.md#10-status-addendum-2026-12-31) has tests for network requests and for updating an installed app.

---

## Version Policy

**Cadence:** Tag a new version after every sprint that ships at least one user-visible feature or behavior change. Do not leave the repo 700 commits ahead of the last tag.

**Rule for agents:** Before marking a task that touches user-visible behavior as complete, check whether a version bump is warranted. If yes, update `package.json`, add a `CHANGELOG.md` entry, commit, tag, and push the tag to GitHub. A GitHub release is required for any tag that crosses a minor version boundary (e.g. v0.5.0 → v0.6.0).

**Earning versions:**

- `v0.x.y` patch: bug fixes and internal refactors with no user-visible behavior change.
- `v0.x.0` minor: any shipped user-visible feature or capability, however small.
- `v1.0.0`: earned only when all v1.0.0 gates in the roadmap pass (the boxes under [v1.0.0](#v100--public-release)). Do not tag v1.0.0 until every box is checked.

This policy is enforced in `AGENTS.md` Section 9.

---

## Permanently out of scope

These will never be added regardless of version:

- Backend, server-side processing, or API calls
- User accounts or login
- Cloud storage for user diagrams
- AI API calls or LLM integration
- Payment or subscriptions
- File upload (beyond JSON palette import)
- Fork of Mermaid.js source code
- Analytics that capture or transmit pasted diagram content

---

## Detailed Planning Documents

- [v0.5–v0.7 Detailed Release Plan](release-plan.md)

---

## Requests and suggestions

Open an issue at [github.com/OKHP3/mermaid-theme-builder](https://github.com/OKHP3/mermaid-theme-builder) or reach out via [overkillhill.com](https://overkillhill.com).
