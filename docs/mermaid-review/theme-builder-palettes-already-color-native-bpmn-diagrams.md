---
title: "Theme Builder palettes already color native BPMN diagrams"
primary_topic: "Theme Builder palettes already color native BPMN diagrams"
source_platform: "Git repositories"
capture_mode: "export-excerpt"
completeness: "partial"
extraction_depth: "comprehensive"
requested_extraction_depth: "full contents of eight repositories"
source_title: "Eight Mermaid repositories, gap check"
source_date: "2026-12-30"
source_time_context: "Checked December 30, 2026"
source_locator: "docs/mermaid-review/sources.json"
retention_decision: "public-safe"
source_independence: "pass"
generated_at: "2026-12-30T05:32:04Z"
schema_version: "2.0"
artifact_type: thread-context-extract
---

# Theme Builder palettes already color native BPMN diagrams

## Introduction

A Theme Builder palette already colors native BPMN diagrams, although the app reports them as unsupported. This record shows the test, its limits and the choice it leaves open. It also lists stale statements found while checking the December 29 review of the same eight repositories.

## Extraction profile

- **Requested depth:** the full contents of eight repositories
- **Selected depth:** comprehensive
- **Selection basis:** explicit request
- **Profile changes:** narrowed to gaps after the [earlier review](README.md) was found to cover the same commits
- **Focus areas:** Theme Builder, and where the other seven repositories meet it
- **Must preserve:** commit pins, test conditions, failures and what was not read
- **Safe exclusions:** findings already in the earlier review
- **Coverage rule:** each new finding is listed on its own, and known findings are linked
- **Not carried forward:** upstream code, media, private notes and conversation text
- **Source-independence test:** pass

## Coverage accounting

| Material class | Assessed | Retained | Compressed | Omitted with reason | Missing or unavailable | Notes |
|---|---:|---:|---:|---:|---:|---|
| Tracked files, by path, size and type | 28,118 | 0 | 28,118 | 0 | 0 | Same total as [sources.json](sources.json). Most files were listed, not read line by line |
| Repositories | 8 | 8 | 0 | 0 | 0 | Governing documents and the source that affects Theme Builder were read, some in part |
| Runs in the BPMN theme test | 660 | 638 | 22 | 0 | 0 | The 22 refusals share one cause and are grouped |
| New findings | 9 | 9 | 0 | 0 | 0 | F1 to F9 below |

## Source synopsis

The BPMN plugin is a Mermaid 13 diagram type from a sister project. It reads the shared theme variables that Theme Builder writes for a flowchart: `mainBkg`, `nodeBorder`, `lineColor`, `clusterBkg` and `textColor`. The theme skill does not refuse `bpmn-beta`. It writes a header above the source and leaves the diagram text alone.

The app takes the careful position. [Document review](../document-themes.md) marks `bpmn-beta` as unsupported and leaves the block out, and a regression test protects that. The Reference entry for BPMN 2.0 sends readers to Camunda Modeler and bpmn.io without naming the sister plugin.

So the capability exists in the skill, the app declines it, and until now nobody had recorded how it looks.

## Turn ledger

The sources are Git trees, so batches replace conversation turns.

| Turn | Role | Role confidence | Boundary evidence | Content elements | Summary |
|---|---|---|---|---|---|
| S1 | tool | high | Eight commits in [sources.json](sources.json) | E1 | Inventory of every tracked path, then reading of selected files |
| S2 | tool | high | BPMN commit `b840312`, npm package 0.2.0 | E2, E3 | Browser test of seven palettes on fifteen diagrams |
| S3 | tool | high | Theme Builder commit `7a8f28b` | E4 | Comparison of documents with source |
| S4 | tool | high | Skillz commit `11416c4` | E5 | Comparison of skill copies with their owners |

## Content element ledger

| Element | Turn | Type | Owner | Fidelity | Source locator | Destination reference | Catalog action |
|---|---|---|---|---|---|---|---|
| E1 | S1 | file | tool | metadata-only | [sources.json](sources.json) | Linked, not copied | retain |
| E2 | S2 | diagram | user | referenced-not-supplied | [BPMN examples](https://github.com/OKHP3/mermaid-diagram-bpmn/tree/b840312f4aa3003703c1ddcff4eb4cd81114cce4/app/examples) | Linked at the tested commit | retain |
| E3 | S2 | generated_file | tool | verbatim | Test output | [bpmn-theme-check.json](bpmn-theme-check.json) | retain |
| E4 | S3 | file | user | text-extracted | Paths in the value inventory | F3 to F7 | retain |
| E5 | S4 | file | user | text-extracted | [Skill surfaces](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/docs/SKILL-SURFACES.md) | F4 and F8 | retain |

## Normalization exceptions

- Three repositories moved during the work. Theme Builder advanced to `7a8f28b`, BPMN to `4b31f5d` and First Diagram to `1ebcc8f`. The BPMN test used `b840312`. The later BPMN change added documents and a check script, with no plugin code.
- BPMN plugin 0.3.0 was built from source because npm had only 0.2.0 on December 30, 2026.

## Value inventory

| ID | Finding | Claim class | Source support |
|---|---|---|---|
| F1 | All seven built-in palettes color `bpmn-beta`. On each palette's own background, no label fell below 4.5:1. The lowest was 9.36:1 | observed | [bpmn-theme-check.json](bpmn-theme-check.json) |
| F2 | On a page of the opposite brightness, labels outside shapes become unreadable, down to 1.05:1. The GitHub header has a mid-tone correction for a flowchart, but `bpmn-beta` doesn't get it | observed | Same file, and the two skill outputs compared |
| F3 | The BPMN 2.0 entry in `src/data/mermaid-capabilities.ts` recommends other tools and does not name the sister plugin | observed | `CAPABILITY_GAPS`, entry `bpmn` |
| F4 | `docs/legibility.md` and TD-23 said the Skillz copy of the theme skill was older. The two folders are now identical. Both lines are corrected with this record | observed | File comparison with Skillz `11416c4` |
| F5 | `okhp3-mermaid-bpmn` says in one place that `process-examples/` holds three processes and in another that it is empty. It holds three | observed | `skills/okhp3-mermaid-bpmn/SKILL.md`, lines 89 and 102 |
| F6 | ADR-0003 names `@mermaid-js/mermaid-zenuml` and ADR-0005 names pnpm 10.x. The repository now uses Mermaid 13's own ZenUML package and pnpm 12.30.1 | observed | `docs/adr/`, `package.json` |
| F7 | The change log has two `[Unreleased]` headings, and versions 0.15.0, 0.16.0 and 0.16.1 have no Git tag | observed | `CHANGELOG.md`, tag list |
| F8 | Skillz distributes `okhp3-visual-process-modeling` 0.4.0 while its owner is at 0.7.0. The older copy cannot open or save `.bpmn` files | observed | `metadata.version` in both files |
| F9 | The BPMN README's CDN example asks for plugin 0.3.0, which npm did not have on December 30, 2026 | observed | npm registry |

### The BPMN test

Fifteen diagrams, seven palettes, three header formats and two plugin versions were rendered with Mermaid 13.0.0 in headless Chromium. A run without a theme was the baseline. Contrast came from the app's own `measureSvgLegibility`.

| Palette | Lowest label contrast on its own background | White page | Dark page `#0d1117` |
|---|---:|---|---|
| Ocean Depth | 9.36 | Reads | Fails |
| Forest Sage | 9.67 | Reads | Fails |
| Violet Mist | 9.62 | Reads | Fails |
| Glee-fully | 12.78 | Reads | Fails |
| AskJamie | 12.52 | Reads | Fails |
| Slate Ember | 14.03 | Fails | Reads |
| OverKill Hill | 13.43 | Fails | Reads |

- "Fails" means some labels outside shapes were below 4.5:1. With plugin 0.3.0 that was 106 of 229 labels. Labels inside shapes still read.
- The diagram with no theme fails on the dark page too. This is a property of a transparent SVG, not of the palettes.
- The three header formats gave the same counts, and so did the two plugin versions on the fourteen diagrams both accept.
- Plugin 0.2.0 refused `15-order-to-cash.mmd` in all 22 runs. It uses lanes inside a subprocess, which 0.3.0 added.

### Retest on plugin 0.4.0

On December 31, 2026 the test was repeated with plugin 0.4.0 from npm, whose diagrams start with `process-map`. All sixteen examples rendered with every palette and header. On each palette's own background no label fell below 4.5:1, and the lowest was again 9.36:1. On a page of the opposite brightness 112 of 243 labels fell below it, with or without a theme. F1 and F2 therefore hold for the published plugin and the new first word.

Since that date Apply, Extract and document review name the plugin and link to it. On the same day the owner chose to offer palettes for these diagrams as a header to copy, which Apply now does. Theme Builder still doesn't draw them, and document review still leaves them alone. Publishing plugin 0.3.0 is no longer needed, because npm has 0.4.0.

### Retest on plugin 0.4.1

Plugin 0.4.1 reached npm on December 31, 2026 with a darker outline for pools and lanes. On January 1, 2027 the same sixteen diagrams were drawn with it. The label counts match 0.4.0: none below 4.5:1 on a palette's own background, with 9.36:1 as the lowest. The outlines now pass 3:1 on every palette's own background. In 0.4.0 four palettes were at 1.48 to 1.57, from a separate measurement on December 31 that is not in the results file. On a white page, Slate Ember's outlines still miss it, at 2.87.

| Palette | Lowest pool or lane outline on its own background |
|---|---:|
| Violet Mist | 3.54 |
| Ocean Depth | 3.59 |
| Forest Sage | 3.67 |
| Glee-fully | 3.78 |
| OverKill Hill | 4.60 |
| AskJamie | 5.11 |
| Slate Ember | 6.17 |

## Decisions and rationale

- **Offer the palette as a header, decided December 31, 2026.** Apply writes the header alone, and the plugin's own hosts draw the result. Before that the exclusion was deliberate.
- **No correction for a page of the other brightness.** The plugin uses one ink for labels inside and outside the shapes, so a middle tone for both pages would weaken the labels inside. Apply says which page the theme is made for instead.
- **Keep the claim narrow.** Color and label contrast passed. That says nothing about notation quality or process accuracy.
- **Correct only two stale lines here.** The skill text needs a version bump and a mirror. The ADRs are historical records. Tags and packages are releases.

## Actionable handoff

- **Current state:** the test is done and the results are saved. App behavior is unchanged.
- **Resume point:** nothing is open here about palettes.
- **Required context:** this file and [document themes](../document-themes.md)

| Action | Owner | Status | Dependencies | Evidence or acceptance condition |
|---|---|---|---|---|
| Decide on palettes for `process-map` in Apply | user | done | None | Yes, as a header to copy, December 31, 2026 |
| Say which page a theme is made for | agent | done | The decision above | Apply shows it beside the header |
| Name the sister plugin in the BPMN 2.0 entry | agent | done | None | The entry links to BPMN for Mermaid and still says it is outside Mermaid core |
| Fix the empty folder sentence in `okhp3-mermaid-bpmn` | agent | done | Version bump, then the Skillz mirror | Both copies match |
| Merge the two `[Unreleased]` headings | agent | done | Open pull requests that edit the change log | One heading, no lost entries |
| Update the Skillz copy of `okhp3-visual-process-modeling` | agent | done | Work in the Skillz repository | The surface check reports a match |
| Tag past versions | user | proposed | Release approval | Tags agree with the source. npm is ahead of plugin 0.3.0 already |

## Reusable methods and assets

To repeat the test:

1. Install `mermaid@13.0.0` and `@okhp3/mermaid-diagram-bpmn@0.2.0` in a scratch folder. Build 0.3.0 from the BPMN repository if npm still lacks it.
2. Run `applyTheme(source, paletteId, { renderer })` from `skills/okhp3-mermaid-theme-builder/scripts/apply-theme.mjs` on each BPMN example.
3. In a browser page, register the plugin with `mermaid.registerPlugins`, render, and add the SVG to the document.
4. Set the page background, then call `measureSvgLegibility` from `src/lib/legibility.ts`. Use the palette background, white and `#0d1117`.
5. Compare the counts with [bpmn-theme-check.json](bpmn-theme-check.json).

## Open questions and limits

- Outline and line contrast was not measured in the drawing. The declared `nodeBorder` and `lineColor` of every palette reach at least 3.6:1 against the palette's page, node and pool colors. Pool and lane frames use a derived color. The results file has their contrast for plugin 0.4.1 only.
- Only Chromium was used. No host other than a local page was tested, so support in Mermaid Live, GitHub or Notion is unknown. A host must register the plugin before it can draw `bpmn-beta`.
- Custom palettes were not tested.
- Finding F2 was checked with one palette by comparing text output. The measured counts agree for all seven.

## Rehydration test

| Test | Result | Evidence or gap |
|---|---|---|
| A reader can explain the objective without the source platform | pass | Introduction |
| Decisions and consequential rationale are recoverable | pass | Decisions and rationale |
| Current state and next action are unambiguous | pass | Actionable handoff |
| Retained assets are available or missing assets are explicitly cataloged | pass | Results are saved here, and inputs are linked at a fixed commit |
| No source account, thread, project, canvas, or connector is a runtime dependency | pass | Public repositories and npm are enough |

- **Overall source-independence result:** pass
- **Blocked capability, if any:** none

## Provenance and retention

- **Capture boundary:** default branches of eight public repositories. History, issues, other branches and hosted accounts are outside it.
- **Completeness:** partial. Every path was inventoried, but most files were not read in full.
- **Source time context:** checked December 30, 2026
- **Retention decision:** public-safe
- **Source caveats:** prepared with the Skillz [thread context extraction contract](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction/okhp3-thread-context-extraction/SKILL.md), adapted from conversations to Git trees
