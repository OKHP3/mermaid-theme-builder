---
title: "Preserving Process Identity Across Mermaid Document Handoffs"
primary_topic: "Preserving process identity across Mermaid document handoffs"
source_platform: "Codex"
capture_mode: "turn-by-turn"
completeness: "partial"
extraction_depth: "comprehensive"
requested_extraction_depth: "entirely reviewing the full contents"
source_title: "Mermaid repository extraction request"
source_date: "2026-12-29"
source_time_context: "Review date in US Central time"
source_locator: "https://github.com/OKHP3/skillz/tree/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction"
retention_decision: "public-safe"
source_independence: "pass"
generated_at: "2026-12-30T05:16:49Z"
schema_version: "2.0"
artifact_type: thread-context-extract
---

# Preserving Process Identity Across Mermaid Document Handoffs

## Introduction

Two parcels can both be on hold without belonging to the same process. The [practice document](two-desks.md) tests whether a reader can still tell them apart after XML import, document theming and delivery to a different renderer. It exposes a limit of visual review: every arrow can survive while its process name disappears.

## Extraction profile

Comprehensive, selected for the request to review the full contents of eight repositories. Shared profile, no change in depth. The [extraction family](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction/FAMILY.md) supplies the distinction between source, evidence and interpretation. Its [thread writer](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction/okhp3-thread-context-extraction/SKILL.md) structures the request and handoff. Git object inspection and runtime checks are separate operations.

## Coverage accounting

The scope is the tracked default-branch tree of each repository at the listed revision on December 29, 2026, Central time. Each path was read, including hidden files, fixtures, archives, generated code and repeated blobs. The file reader compared Git object IDs, computed SHA-256 per file, decoded UTF-8 without NULs, scanned text for relevant topics and reconstructed all eight root trees using Git names and modes. All eight matched.

| ID | Repository and pinned tree | Branch | Paths | Text | Other | Bytes |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| R1 | [OKHP3/mermaid-diagram-bpmn @ b840312f](https://github.com/OKHP3/mermaid-diagram-bpmn/tree/b840312f4aa3003703c1ddcff4eb4cd81114cce4) | main | 1,267 | 1,240 | 27 | 18,512,796 |
| R2 | [OKHP3/mermaid-theme-builder @ 5c262ebb](https://github.com/OKHP3/mermaid-theme-builder/tree/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a) | main | 1,147 | 1,112 | 35 | 12,639,040 |
| R3 | [OKHP3/first-diagram-is-a-liar @ afe09162](https://github.com/OKHP3/first-diagram-is-a-liar/tree/afe09162005531a88b85c901b26b3184ca15b9cf) | main | 885 | 827 | 58 | 130,359,667 |
| R4 | [OKHP3/skillz @ 11416c43](https://github.com/OKHP3/skillz/tree/11416c4355c2aaf77aa586fbbbdc8a5789c670ff) | main | 4,948 | 4,917 | 31 | 45,760,392 |
| R5 | [mermaid-js/mermaid @ 88161523](https://github.com/mermaid-js/mermaid/tree/8816152368322bfe6c617ceeafe4269b9c83e7ee) | develop | 17,427 | 17,381 | 46 | 234,225,947 |
| R6 | [mermaid-js/mermaid-live-editor @ 62b0086b](https://github.com/mermaid-js/mermaid-live-editor/tree/62b0086b2498c698fd4f88499d08df190e503222) | develop | 248 | 244 | 4 | 1,613,277 |
| R7 | [mermaid-js/mermaid-bot @ 1bd73755](https://github.com/mermaid-js/mermaid-bot/tree/1bd73755119d66fb5a3393aff949b796d6241038) | main | 20 | 20 | 0 | 546,437 |
| R8 | [mermaid-js/zenuml-core @ 14fce97e](https://github.com/mermaid-js/zenuml-core/tree/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2) | main | 2,185 | 1,819 | 366 | 26,351,787 |
| Total | Eight matching trees | | 28,127 | 27,560 | 567 | 470,009,343 |

The text pass covered 3,068,338 lines. Counts include the last line without a newline. The other 567 paths include 535 images with format and dimensions identified. Binary coverage is not an interpretation of every image, video, archive member or audio track. Text coverage is not a line-by-line editorial review. The findings below come from closer reading of the linked implementation, tests and records, plus the specific exercises run here.

**Recover the file inventory.** Use the [existing eight ledgers](https://github.com/OKHP3/first-diagram-is-a-liar/blob/afe09162005531a88b85c901b26b3184ca15b9cf/docs/mermaid-repository-review/coverage-ledgers.zip) and [23 path updates](coverage-delta.json). Verify the ZIP digest in the JSON. Within each TSV, index the rows by path and keep only path, mode, object, bytes and SHA-256. Apply the replacements and additions for that repository, using `oid` as the object. There were no removals. This accounts for all 28,127 paths without embedding a second copy of the ledgers. The original archive includes 28,118 paths. It predates the guide and converter changes in R1 and the review files in R3, including the ZIP itself.

## Source synopsis

The request connects four authoring and distribution projects to four upstream projects. R1 defines the exchange boundary, R2 the permitted style edit, R3 the test for lost meaning and R4 the agent delivery contract. R5 and R6 distinguish rendering from passing text to an editor. R7 concerns contributions, not rendering. R8 distinguishes diagram paint from the surface underneath it. These roles suggest separate checks at each transfer. One success cannot stand in for all of them.

## Turn ledger

| Turn | Role and confidence | Boundary | Disposition |
| --- | --- | --- | --- |
| T1 | User, high | Explicit extraction request with eight public repositories | Retain the complete named source set, traceability requirement and request for durable artifacts. |
| T2 | Reviewer, high | Separate observations made for this exercise | Retain the reproducible results; compress operational logs. |

## Content element ledger

All R entries are Git trees selected by T1, owned by their respective publishers. Fidelity is text-extracted for textual material and metadata-only for binary material in this report. The coverage table supplies each source locator.

| Element | Catalog action | Retained evidence or destination |
| --- | --- | --- |
| R1 | Compress | XML losses, reader levels and [conversion exercise](README.md#repeat-the-conversion). |
| R2 | Compress | [Local profile checks](../../e2e/process-handoff.spec.ts) and source preservation. |
| R3 | Compress | Failure example, privacy boundary and baseline inventory. |
| R4 | Compress | Instruction ownership, validation and extraction method. |
| R5 | Compress | Registration and configuration evidence. |
| R6 | Compress | Transfer and render completion criteria. |
| R7 | Compress | Event handler and test mismatch. |
| R8 | Compress | Surface and export comparison. |
| T2-A | Retain | Original [XML](two-desks.bpmn), [Markdown](two-desks.md), [test](../../e2e/process-handoff.spec.ts) and [inventory delta](coverage-delta.json), supplied in full. |
| T2-B | Compress | Local browser and CLI outcomes in [the worksheet](README.md#what-the-test-established). |
| T1-C | Exclude chrome | Interface controls select destinations, not source evidence. |

## Normalization exceptions

Eight repositories are eight sources, not eight conversation turns. No original chat archive or detached attachment was requested. The request is represented in part to keep private workspace context out of a public record. A repeated file remains counted at each tracked path. Historical audits inside a tree are records of earlier states, not new confirmation.

## Value inventory

### R1. Keep the process record alongside the picture

**Observed.** The [importer](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/app/src/lib/exchange/import.ts#L1404-L1415) reports joined processes and omitted names separately. The [writer](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/app/src/lib/exchange/export.ts#L544-L562) groups unpooled material into a process. In this example the original had two process elements and the returned XML had one. Neither a valid diagram nor the ID mapping restored the boundary. The [upstream test](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/app/src/lib/__tests__/bpmn-exchange.test.ts#L106-L118) also distinguishes a single process whose name becomes the title.

**Application.** Use the [levels guide](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/docs/guide/levels.md#L31-L47) to choose detail for the reader. Show the two process names in an overview. On a task view, name the action and its exception. Do not infer the operator's release authority or an L6 system operation from a status label. Keep a plain table for readers who cannot follow an interactive link.

### R2. Separate the source, the style edit and the report

**Observed.** The [planner](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/document-themes.ts#L136-L209) protects authored settings and excludes native BPMN. The [inclusion rule](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/document-themes.ts#L213-L265) combines destination information with local measurement. The [report](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/document-themes.ts#L283-L330) carries status, not the document body. This explains the different selections in the worksheet. Preserving the fourth block exactly also preserved its prior omissions. This fits the [workbench charter](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/docs/project-charter.md): the product does not repair a process model.

### R3. Make the negative route testable

**Stated.** The [historical comparison](https://github.com/OKHP3/first-diagram-is-a-liar/blob/afe09162005531a88b85c901b26b3184ca15b9cf/README.md#L76-L87) preserves a missing negative route. The [handoff code](https://github.com/OKHP3/first-diagram-is-a-liar/blob/afe09162005531a88b85c901b26b3184ca15b9cf/src/handoff.ts#L60-L96) distinguishes a learner's working text from a shareable record. **Application.** Check the destination of “No,” not just whether a No arrow exists. Test the reviewer by switching two IDs with the same label. Keep operational details in the authorized source, and share only a fictional reproduction when possible.

### R4. Check what the recipient actually installed

**Observed at these pins.** The [owner's modeling skill](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/skills/okhp3-visual-process-modeling/SKILL.md#L1-L13) declares 0.7.0. The [distribution](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/process-capture/okhp3-visual-process-modeling/SKILL.md#L1-L13) declares 0.4.0 and does not contain the exchange script used here. These are skill versions, not the plugin's package version. Follow the [ownership record](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/docs/skill-ownership.md#L9-L19) and check the exact tool path before delegating a conversion. The [diagram contract](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/mermaid/okhp3-mermaid-core/references/diagram-output-contract.md#L20-L62) distinguishes syntax, meaning and audience fit. The two identical labels exercise all three.

### R5. Identify the renderer before interpreting a result

**Source finding.** The [development registry](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/mermaid/src/generated/registry.gen.ts#L258-L271) loads ZenUML. It does not register `bpmn-beta`. The [configuration resolver](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/core/src/config/resolve.ts#L1-L20) processes host settings, front matter and directives. This is why the exercise includes a block with authored configuration. The [Builder renderer](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/mermaid-renderer.ts#L29-L43) registers its own extensions. A checkout of Mermaid's development branch does not describe every deployed host. The worksheet used [the app pin](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/package.json).

### R6. Verify the source before the picture

**Source finding.** [Builder's outgoing link](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/live-editor.ts#L19-L40) serializes the diagram in the URL fragment. The [Live Editor decoder](https://github.com/mermaid-js/mermaid-live-editor/blob/62b0086b2498c698fd4f88499d08df190e503222/src/lib/util/serde.ts#L10-L64) supports Base64 and compressed payloads. The [state module](https://github.com/mermaid-js/mermaid-live-editor/blob/62b0086b2498c698fd4f88499d08df190e503222/src/lib/util/state.svelte.ts#L25-L80) tracks input, validation and completed renders separately. **Proposal.** For a synthetic test, compare the loaded text with the intended block, wait for the final drawing and trace both holds. A popup or old preview is insufficient. Do not send a real process through a share link for this test.

### R7. Separate contribution events from delivery evidence

**Source finding.** [Mermaid Bot](https://github.com/mermaid-js/mermaid-bot/blob/1bd73755119d66fb5a3393aff949b796d6241038/src/index.ts#L4-L30) listens for closed pull requests and records contributor eligibility. Its [test](https://github.com/mermaid-js/mermaid-bot/blob/1bd73755119d66fb5a3393aff949b796d6241038/test/index.test.ts#L37-L59) sends an issue event. Neither is evidence that a renderer shipped. For this exercise the [plugin source](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/lib/bpmn-plugin/package.json) said 0.3.0 and a separate [registry check](https://registry.npmjs.org/@okhp3%2fmermaid-diagram-bpmn/latest) returned 0.2.0. The latter is a moving endpoint, observed on the review date. Do not attribute the source tool's result to the npm version.

### R8. Separate the surface from the diagram

**Source finding.** [ZenUML Core's surface contract](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/docs/document-surface.md#L1-L38) separates the outer canvas from the frame. Its [image tests](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/tests/visual/theme-dark-export.spec.ts#L51-L90) distinguish transparency from a supplied backing. **Proposal.** Place the notification export on both the light and dark page where it will be read. Check the text, frame edge and padding separately. A native Mermaid ZenUML preview does not test this standalone library or prove that a transparent file will stay legible.

## Decisions and rationale

- **Stated:** preserve useful findings from all eight projects as artifacts. Each repository contributes a distinct check, including the negative evidence from R7.
- **Inferred:** keep the original XML authoritative for process boundaries. Counting arrows alone accepted the lossy exchange. The diagram and table are reading aids, not replacement records.
- **Proposal:** when a process crosses tools, require an exception trace and a record of conversion losses before review of visual styling. This is not a new product gate or a promise to support another plugin.

## Actionable handoff

| Owner | Action | State and acceptance evidence |
| --- | --- | --- |
| Author | Keep original, conversion notes and destination separate. | Demonstrated locally. Two named processes in the original, one unnamed on return. |
| Reviewer | Run the [worksheet](README.md) with its [four-block input](two-desks.md). | Demonstrated locally. Profiles select one, zero and two blocks respectively. |
| Destination owner | Compare the real viewer with the text fallback. | Unresolved. Record the host, date, engine, plugins, background and outcome for each desk. Do not substitute local results. |

## Reusable methods and assets

Use this comparison row for each outcome: **original process ID / incoming condition / target ID / imported scope / exported scope / reader's interpretation / evidence / unresolved question**. For this example, the intake row is `Intake / No / stop / shared / Process_1 / intake hold / f4 / who releases it?` The returns row is `Returns / after tagging / wait / shared / Process_1 / return hold / f6 / who releases it?`

## Open questions and limits

The exercise does not test a live editor, a remote Markdown renderer, a deployed plugin, a screen reader or reader comprehension. The inventory excludes other branches, commit history, issues, untracked files and external services. It does not license reuse of the upstream material. The [earlier cross-project review](https://github.com/OKHP3/first-diagram-is-a-liar/blob/afe09162005531a88b85c901b26b3184ca15b9cf/docs/mermaid-repository-review/mermaid-ecosystem-source-review-across-eight-repositories.md) has broader project background at earlier pins.

## Rehydration test

**Pass for the handoff.** With just this folder, a reader can identify both processes, locate their outcomes, reproduce the four-block input and explain why the first import report matters. The text fallback works without a source account. Repeating the browser checks requires this project's development environment. Repeating the exchange requires the pinned tool from R1. If it is unavailable, the original and the imported block remain directly comparable.

## Provenance and retention

Public-safe distillation of the supplied scope and eight public Git trees. The conversation capture is partial; the tree inventory is complete at its pins. No private links, raw transcripts, upstream code copies or participant data are included. The practice files are synthetic. Historical evidence is preserved by reference; recommendations are not release decisions.
