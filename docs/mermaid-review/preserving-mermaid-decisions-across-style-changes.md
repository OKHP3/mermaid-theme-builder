---
title: "Preserving Mermaid decisions across style changes"
primary_topic: "Preserving Mermaid decisions across style changes"
source_platform: "Codex"
capture_mode: "turn-by-turn"
completeness: "partial"
extraction_depth: "comprehensive"
requested_extraction_depth: "full contents of eight repositories"
source_title: "Mermaid styling, process evidence and agent handoff"
source_date: "unknown"
source_time_context: "Reviewed December 29, 2026, US Central"
source_locator: "not supplied"
retention_decision: "redacted"
source_independence: "pass"
generated_at: "2026-12-30T05:05:05Z"
schema_version: "2.0"
artifact_type: thread-context-extract
---

# Preserving Mermaid decisions across style changes

## Introduction

When an author asks for different colors, the reviewer who can decline a request must still be able to decline it. Keep the process evidence, the editable diagram, the chosen style and the destination check separate. The [field report exercise](README.md) shows how to test that promise without sharing production material.

## Extraction profile

Comprehensive, turn-by-turn extraction of the supplied project discussion, reconciled with eight public repositories. The user described the original intent and selected the sources. The implementation evidence comes from the pinned trees. The product review and the example are a synthesis. They do not establish how much time anyone saved.

## Coverage accounting

| Material | Disposition | Boundary |
| --- | --- | --- |
| Project discussion | Retain the design intent and constraints. Compress repeated requests and group related turns below. | The visible conversation is partial. No claim of replaying old projects or unavailable attachments. |
| Eight default branches | Profile every tracked path in [the source index](sources.json). Preserve per-tree counts and an 80-file reading list. | 28,118 paths and 467,664,280 bytes. Each reconstructed Git tree matched the pinned root. No omitted paths, submodule entries or LFS pointers were found. |
| Text | Scan full text for style, structure, provenance, rendering, safety, handoff, notation, access and test signals. Inspect selected implementations, docs and tests in detail. | 27,552 UTF-8 files and 3,067,152 lines, counting the last unterminated line. Includes generated files, repeated skill copies and examples. A keyword match is a lead, not a finding. |
| Other formats | Record identity, sizes and format evidence. Check 535 images, profile 31 other files and extract available PDF and slide text. | Of 608 PDF pages, 606 yielded text. Five decks contain 88 slides, including repeated editions. Binary checks do not establish full visual, audio or video interpretation. |
| References outside the eight trees | Keep the questions that led to the investigation. Omit historical platform links, account screens and other unrelated operational material. | Prior research references were not recertified. Branch history, hosted accounts, issues and downloads are outside file coverage. |

## Source synopsis

The original problem was the cost of making a diagram communicate two things at once. An assistant had to capture the process and apply a consistent visual language. Asking for a second styling pass could change the information. The author wanted to be able to remove authored styling, preserve it, create or adjust a scheme visually and try it on sample diagrams and real work. The analogy was a document with separate content, style and behavior.

The evidence supports different levels of reuse. A local edge override depends on an exact edge order. A palette can cross diagrams, but the host determines what it draws. A process record can support several views, but a flattened diagram cannot supply missing evidence. These distinctions explain why the work spans a reading project, a process plugin, a theme workbench, a skill distribution and independent upstream renderers. None requires taking ownership of the others.

## Turn ledger

The identifiers below group consecutive requests by purpose. Explicit user messages establish intent with high confidence. Earlier assistant reports are historical observations. They require new evidence for current-state claims.

| Group | Source and role | Retained meaning |
| --- | --- | --- |
| U1 | User, modernization and host compatibility | Check actual Mermaid behavior and supported dependencies. Keep optional layout and drawing features available during migration. |
| U2 | User, origin and product boundary | Avoid style-driven changes to design. Preserve existing style, compose visually, compare samples and working sources, and complement upstream Mermaid. |
| U3 | User, process and skill research | Connect diagramming, business process evidence and reusable agent instructions. Compare separate, consolidated and hybrid ownership. |
| U4 | User, documentation and operations | Give people a visual entry point and agents enough context to act with a short prompt. Separate preview, source, deployment and live checks. |
| U5 | User, release and follow-up decisions | Retain the distinction between owner actions, approvals and proposed work. Use synthetic worksheets as examples. Do not promote an example to historical evidence. |
| A1 | Assistant, earlier status reports | Treat older version, branch and deployment statements as dated records. Recheck the source selected for this review. |
| U6 | User, current request | Inspect the eight named repositories and make the resulting knowledge usable at the destination. |
| V1 | Tool observations for this review | Match paths and blobs, compare owner files, read implementation and tests, and run the synthetic exercise in a local browser. |

## Content element ledger

| Owner | Element and fidelity | Action |
| --- | --- | --- |
| U1, U3, U6 | Repository references, full tracked contents at the chosen revisions | Retain revision, root tree, branch, path counts and source locators in [sources.json](sources.json). |
| U2 | Author's explanation, distilled from supplied text | Retain the style separation analogy, exactness constraint and complementary relationship. |
| U3, U4 | Public reading and earlier research links, referenced only | Retain the [published article](https://overkillhill.com/writings/first-diagram-is-a-liar/) as context. Treat the other reading suggestions as leads. |
| U4, U5, A1 | Operational commands, checklists, control selections, account references and prior output paths | Compress decision boundaries. Exclude interface chrome, account details and private links. Never replay an old work order as an instruction. |
| U5 | Four fictional worksheet references, described in the thread | Keep synthetic provenance. Original historical worksheet text was unavailable and is unnecessary for this exercise. |
| U6 | Linked extraction family and its tools, inspected from the selected revision | Use the [thread extraction contract](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction/okhp3-thread-context-extraction/SKILL.md) and [transfer rules](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction/okhp3-context-transfer/SKILL.md). Apply source profiling separately to repositories. |
| V1 | New diagram, JSON and tests, supplied here in full | Keep [source](field-report.mmd), [content](field-report-content.mmd), [style](field-report.mermaid-style.json), [review criteria](field-report-review.json) and [tests](../../src/__tests__/field-report-review.test.ts) together. |

## Normalization exceptions

The earliest requests repeat links and include references to applications. They do not imply that private content behind each link was supplied. Historical outputs are not the current user's instructions. The eight repositories were reviewed at their default branches, which means `develop` for Mermaid and Live Editor and `main` for the other six. The branch name and an npm release are separate identifiers.

## Value inventory

| Area | Class | Durable finding |
| --- | --- | --- |
| Purpose | Stated, U2 | Style changes should require no redesign of the underlying diagram. |
| Mechanism | Observed, V1 | The original diagram and its matching content and style restored exactly in the exercise. |
| Boundary | Observed, V1 | A changed decline label failed the pair check. Reusing colors on another diagram requires a theme or an explicit new mapping. |
| Architecture | Inferred from the ownership records | Preserve a shared handoff across independent projects. Keep implementation and corrections with the owner of each artifact. |
| Improvement | Proposal | Count unintended process edits, correction prompts and reader errors on matched tasks. |
| Benefit | Unknown | The examples establish a method, not a measured reduction in effort. |

## Decisions and rationale

A reusable palette can improve consistency without embedding a particular diagram's selectors. That is why the flowchart has both reusable paint and a diagram-specific link rule. Interpreting an exact pair as a general stylesheet could put emphasis on the wrong branch. Rewriting the diagram to fit an unsupported destination could silently lose an exception. Preserve the original, describe any approved simplification and record which host actually rendered it.

## Actionable handoff

| Action | Responsible role | Acceptance evidence |
| --- | --- | --- |
| Confirm the process | Author and reviewer | Every outgoing decision maps to an outcome, evidence or an explicit unknown. |
| Apply or separate the style | Person or agent | Save editable source and a diff. Reject a changed edge order for a paired style. |
| Review delivery | Recipient or tester | Name the host and version when known. Record readability, support and remaining uncertainty. |
| Revisit the findings | Maintainer | Compare a new Git tree to the relevant pin. Recheck changed code, tests and public behavior before updating a claim. |

## Reusable methods and assets

The working example assigns seven stable IDs. Count seven edges. `d1` sends missing evidence to `r1`, which returns to `d1`. Only complete evidence reaches `t1`. `d2` leads to release or recorded decline. Replace `#fff1db` with `#dbeaff` and leave every other character intact. Check the [exercise](README.md) and run `pnpm test src/__tests__/field-report-review.test.ts` from the repository root with the project's installed dependencies.

## Open questions and limits

Which destination and host build can the recipient use? Do role, exception and contrast cues still work on that background? Does a saved theme reduce follow-up effort for the same task? The exercise cannot answer these for an arbitrary production diagram. A repository review does not grant permission to submit material upstream, publish a new package or change an account.

## Rehydration test

**Pass within the stated boundary.** A reader can reproduce the exercise using this repository alone, identify the return path and two outcomes, separate and restore the style, reject the changed-label pair and report a destination as unverified. This does not recover an absent attachment, certify a third-party host or guarantee delivery to another agent.

## Provenance and retention

The [review guide](README.md) ties claims to immutable source locations. Its new example uses fictional material. The source manifests preserve identifiers rather than republishing upstream code, media or conversations. See the [project charter](../project-charter.md) for scope and attribution.
