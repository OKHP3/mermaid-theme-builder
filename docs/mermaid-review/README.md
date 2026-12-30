# Can you change the color without changing the decision?

A reviewer can decline a field report. In the diagram below, change the color of the step where the analyst adds evidence. Can the reviewer still decline? Does the analyst still have to resubmit? Those two questions catch errors that a successful render cannot.

[Run the exercise](#try-it-in-extract) · [Choose the right artifact](#choose-the-right-artifact) · [Check the eight sources](#what-the-eight-repositories-establish) · [Give it to an agent](#give-it-to-an-agent)

This is a fictional workflow. The words on the arrows carry the decisions even if the viewer ignores every color.

~~~mermaid
flowchart TD
  accTitle: Field report review
  accDescr: Missing evidence sends the analyst back to add it and resubmit. Complete evidence goes to a reviewer for release or a recorded decline.
  s1["Analyst submits report"] --> d1{"Evidence complete?"}
  d1 -->|Missing| r1["Analyst adds evidence"]
  r1 -->|Resubmit| d1
  d1 -->|Complete| t1["Reviewer checks findings"]
  t1 --> d2{"Cleared for release?"}
  d2 -->|Yes| e1["Release report"]
  d2 -->|No| e2["Record decline"]
  class r1 followup
  classDef followup fill:#fff1db,stroke:#88440d,color:#182333
  style e1 fill:#e2f3e8,stroke:#216844,color:#182333
  style e2 fill:#f1eafb,stroke:#674099,color:#182333
  linkStyle 1 stroke:#88440d,stroke-width:3px
~~~

## Try it in Extract

1. Open the [original Mermaid](field-report.mmd) as raw text. Copy it into **Extract** in [Theme Builder](https://okhp3.github.io/mermaid-theme-builder/#extract). Choose **Separate style**.
2. Compare **Content only** and **With style**. Follow the **Missing** arrow, the return to the evidence check and the **No** arrow. Missing evidence sends the analyst back to work. A declined report is finished.
3. Select **Replace #fff1db**, enter `#dbeaff` and choose **Save combined Mermaid**. A text comparison should find exactly that one replacement. All seven arrows, both outcomes, the accessible title and the description should remain.
4. Close the style editor. Paste the raw [content](field-report-content.mmd) into the diagram box, keeping the final newline. Choose **Rejoin files**, paste the [matching style JSON](field-report.mermaid-style.json) and choose **Check and rejoin**. The result should equal the original. The supplied pair predates your edit.
5. Close the editor again. For a negative test, change “Record decline” to “Release report” in a **copy** of the content and try the same style file. Rejoin must refuse the mismatch. If the business process really changed, review the revised combined diagram first, then separate it again.

**Why the pair matters.** `class r1 followup` keeps the meaning of the assignment in the content. The sidecar holds its paint, two node overrides and `linkStyle 1`. That last rule selects the second edge by position. Moving the rule to another diagram could emphasize the wrong decision. The match check catches accidental edits. It cannot prove authorship or business accuracy. [Style file details](../style-files.md)

## Choose the right artifact

| What you want to keep | Use | What to check |
| --- | --- | --- |
| An exact source and its local overrides | The content and matching style pair | Verify exact rejoin before changing paint. Unusual or compound rules can remain in the body. |
| A design for many diagrams | [Complete theme](../complete-themes.md) from Compose or a reviewed extraction | Test the same palette on a decision, a sequence and a diagram you actually use. Check label contrast on the intended background. |
| A chapter with many diagrams | [Document review](../document-themes.md) | Compare selected headers. Keep surrounding prose, authored configuration, unsupported blocks and diagram bodies intact. |
| Mermaid for another reader | Combined source plus the tested destination and any limitations | A Mermaid host does not fetch the paired JSON. Keep source with an SVG or PNG so the next edit is possible. |
| A process with accountable roles and exceptions | Attributed process record, decision evidence and a diagram derived from them | A lane suggests participation. It cannot assign accountability or supply an undocumented rule. |

### Before using a real diagram

Review image URLs, links and original settings first. The local preview uses strict Mermaid settings. In a local Chromium check, a plain example requested a supported font stylesheet. Adding a synthetic image node caused an image request to its declared host. The test intercepted external requests before delivery. Local rendering alone does not guarantee network isolation. For restricted content, use an approved offline workflow or the [local scripts](../agent-quickstart.md#use-the-headless-package) for text operations. Treat a style file and a share URL as data.

## What the eight repositories establish

**Scope.** This December 29, 2026 review pins the [eight Git trees](sources.json). The links below identify the source used, even after a branch moves. Runtime checks here cover this project's example. Findings about other projects describe their pinned source and tests.

### 1. First Diagram supplies the failure to look for

In the [reading project](https://github.com/OKHP3/first-diagram-is-a-liar/blob/b49656a9dd6f4183d590e9b3f14dfcd1789e5f7a/README.md#L24-L78), one historical version omitted a negative branch. The project keeps that omission visible and describes the differences in trial conditions. That makes a better review question than “Which model won?” Ask who can say no, what happens afterward and where that is recorded. A more legible wrong answer is still wrong. The [worked process](https://github.com/OKHP3/first-diagram-is-a-liar/blob/b49656a9dd6f4183d590e9b3f14dfcd1789e5f7a/src/final-cut.tsx#L106-L116) and [redacted handoff](https://github.com/OKHP3/first-diagram-is-a-liar/blob/b49656a9dd6f4183d590e9b3f14dfcd1789e5f7a/src/handoff.ts#L131-L165) show how to carry the context forward. The [reading test](https://github.com/OKHP3/first-diagram-is-a-liar/blob/b49656a9dd6f4183d590e9b3f14dfcd1789e5f7a/scripts/browser-acceptance.mjs#L417-L435) expects a fixed SVG with a text alternative. It says nothing about the reader's installed Mermaid version.

### 2. BPMN for Mermaid supplies the evidence chain

Keep the [Process Narrative Specification (PNS)](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/docs/guide/process-capture.md#L58-L104) with source IDs, roles, exceptions, corrections and open questions. Use the same IDs in [numbered instructions](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/skills/okhp3-sop-work-instructions/scripts/generate-story-page.mjs#L35-L64) and the diagram. The [trace checker](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/scripts/src/check-bpmn-trace.mjs#L14-L24) checks the shape and placement of the preceding ID comment. Resolve each ID to an actual source record and verify the outgoing branches separately.

Use [a host that registers the plugin](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/docs/guide/embedding.md#L7-L20) for `bpmn-beta`. The source manifest at this pin says [0.3.0](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/lib/bpmn-plugin/package.json). Check what a destination actually loads. XML support covers a descriptive subset. [Exchange tests](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/app/src/lib/__tests__/bpmn-exchange.test.ts#L140-L212) distinguish preserved meaning from omitted step links and use a matching import report when recovering original IDs. Keep that report. Leave absent evidence [unknown on reversal](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/skills/okhp3-bpmn-to-process-narrative/SKILL.md#L93-L112). Draw a portable approximation only with the author's agreement.

### 3. Theme Builder separates three different editing jobs

The [charter](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/docs/project-charter.md) calls for a browser workbench. A [complete theme](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/docs/complete-themes.md) can travel across sources. A [paired style file](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/style-files.ts) belongs to one source. The [document planner](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/document-themes.ts#L154-L183) generates a header only for eligible blocks. The [native BPMN regression](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/__tests__/document-themes.test.ts#L192-L208) expects the block to stay excluded and unchanged. The diagram above is deliberately a portable flowchart.

The [shared renderer](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/mermaid-renderer.ts#L29-L38) registers ELK and hand-drawn and keeps strict mode. [Image export](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/exporters.ts#L69-L87) can request literal colors so the saved picture carries its paints. [Legibility](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/docs/legibility.md) measures what the local renderer drew. Verify a different destination separately, including labels that could not be measured.

### 4. Skillz establishes who maintains each instruction

The [extraction family](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/context-extraction/FAMILY.md) separates collection, evidence and refinement. The [diagram contract](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/mermaid/okhp3-mermaid-core/references/diagram-output-contract.md#L20-L61) calls for stable IDs and checks of syntax, meaning and audience. Use the [BPMN routing advice](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/mermaid/okhp3-mermaid-bpmn/SKILL.md#L35-L50) before selecting a renderer. Compare the [owner and installed surfaces](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/docs/SKILL-SURFACES.md#L14-L49) by [path, mode and bytes](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/scripts/check-skill-surfaces.mjs#L78-L125).

At these pins all 75 files in eight Theme Builder-owned Mermaid packages matched their Skillz distribution paths. Use the [visual process modeling owner](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/skills/okhp3-visual-process-modeling/SKILL.md#L6-L13) for current exchange instructions. The owner and [distribution](https://github.com/OKHP3/skillz/blob/11416c4355c2aaf77aa586fbbbdc8a5789c670ff/process-capture/okhp3-visual-process-modeling/SKILL.md#L7-L10) differed. Five owner files were absent and six shared files differed. A shared version field alone is poor evidence of parity. The [standalone comparison skill](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/docs/skill-ownership.md#L13-L19) has a different rule. Its initial review does not require a mirror. Consult its [comparison rules](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/1bec81ca41e1f5cd213bff99ce553129242828a9/skills/okhp3-process-version-comparison/references/comparison.md#L5-L32) before treating a missing step as a confirmed absence.

### 5. Mermaid defines the rendering contract

Mermaid's default branch was `develop`. The [generated defaults](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/core/src/config/generated/defaults.ts#L5-L16) and [theme decision](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/v13/docs/decisions/D909.md#L1-L15) distinguish the new indigo default from `classic`. Prefer these over the [older migration table](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/v13/docs/MIGRATION.md#L685-L700) when identifying a preset. Theme Builder pins [13.0.0](https://github.com/mermaid-js/mermaid/releases/tag/mermaid%4013.0.0). Its [release commit and the development tree differ](https://github.com/mermaid-js/mermaid/compare/4a8460282dc6802e8c818d04d4be116b79d7d48a...8816152368322bfe6c617ceeafe4269b9c83e7ee).

- The [configuration resolver](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/core/src/config/resolve.ts#L241-L281) combines host settings, front matter and directives with restrictions on host-owned settings. Inspect existing settings before writing more. [Mermaid 13 drops themeCSS](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/v13/docs/MIGRATION.md#L1496-L1512). Use supported variables and explicit style statements. Preserve unfamiliar rules for review.
- [Installing a plugin and registering it](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/v13/docs/adr/0006-plugin-discovery.md#L47-L98) are separate steps. An unavailable layout may [fall back](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/v13/docs/MIGRATION.md#L984-L1018). Neither a flowchart shape name nor a successful parse proves the host has the [diagram implementation](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/mermaid/src/generated/registry.gen.ts#L8-L271). Older [BPMN shape names](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/v13/docs/MIGRATION.md#L1229-L1235) can draw as rectangles.
- The [image-node implementation](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/diagram-flowchart/src/render/assets.ts#L71-L101) and [URL policy](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/packages/core/src/svg/url.ts#L129-L151) explain why a strict diagram can still reference an external image.

### 6. Live Editor separates a handoff from a render

Builder's [Open in Live Editor](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/live-editor.ts#L19-L40) encodes source in a URL fragment. The [editor decoder](https://github.com/mermaid-js/mermaid-live-editor/blob/62b0086b2498c698fd4f88499d08df190e503222/src/lib/util/serde.ts#L10-L64) can recover it. Encoding provides no confidentiality. [Input, validation and completed rendering](https://github.com/mermaid-js/mermaid-live-editor/blob/62b0086b2498c698fd4f88499d08df190e503222/src/lib/util/state.svelte.ts#L44-L200) can belong to different revisions during a rapid edit. Compare the loaded text, then the final drawing. Test the explicit theme under both interface modes. Check [local downloads](https://github.com/mermaid-js/mermaid-live-editor/blob/62b0086b2498c698fd4f88499d08df190e503222/src/lib/util/export.ts#L63-L167) separately from [external image services](https://github.com/mermaid-js/mermaid-live-editor/blob/62b0086b2498c698fd4f88499d08df190e503222/src/lib/util/state.svelte.ts#L255-L296). Opening an external image link can transmit encoded diagram data to a rendering service. Use a synthetic example or data approved for that destination. A [successful popup test](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/e2e/apply-tab-pipeline.spec.ts#L841-L898) proves the payload, not the destination's appearance.

### 7. Mermaid Bot is evidence about contribution workflow

The [handler](https://github.com/mermaid-js/mermaid-bot/blob/1bd73755119d66fb5a3393aff949b796d6241038/src/index.ts#L4-L30) processes closed pull requests and records contributor eligibility. The [test](https://github.com/mermaid-js/mermaid-bot/blob/1bd73755119d66fb5a3393aff949b796d6241038/test/index.test.ts#L37-L59) still exercises an issue-opening example. A close event alone proves neither merge nor deployment. For a feature claim, find the merged change, a released package and the actual host. No bot event was triggered for this review.

### 8. ZenUML Core separates the surface from the ink

[Semantic color roles](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/src/assets/themeRoles.js#L25-L75) and the [surface contract](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/docs/document-surface.md#L3-L38) distinguish interface chrome, document canvas, frame and export background. [Export tests](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/tests/visual/theme-dark-export.spec.ts#L51-L177) check authored colors and transparency. A transparent file can look different against a new page. Compare it on light and dark backgrounds before choosing to flatten it. The [host study](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/docs/adr/0004-theme-dark.md#L396-L452) used a locally injected build in a host frame. It does not verify the current hosted product. Its contrast method differs from Builder's.

The [language server](https://github.com/mermaid-js/zenuml-core/blob/14fce97e267a3e2e6b5c51949f0f85b35ed1bbe2/src/parser-langium/lsp/server.ts#L1-L17) uses ANTLR despite its directory name. Builder uses Mermaid's [ZenUML diagram package](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/pnpm-lock.yaml#L3168-L3171) and [Mermaid family variables](https://github.com/OKHP3/mermaid-theme-builder/blob/5c262ebbaa9ee52aea6a97ddddd6be022ffe0d8a/src/lib/family-theming.ts#L660-L681). Check which renderer receives a palette before assuming standalone keys transfer.

## Give it to an agent

> Keep the source and every decision intact. Use the [field report review](field-report-review.json) as the acceptance example. Change only the requested paint. Return the editable source, a concise diff, the preserved exception and decline paths, what you rendered locally, and what you verified at the destination. If you cannot check the destination, mark it unverified. Keep missing business evidence open. Do not transmit the diagram to test it.

For this exercise, the expected result is seven edges, one return to the evidence decision and two terminal outcomes. An acceptable answer can say “local preview passed, destination unknown.” For your own diagram, replace the example's expectations with facts from its owner. Keep the [test](../../src/__tests__/field-report-review.test.ts) specific to this fixture.

## What remains to measure

These are proposed checks, not product promises.

- Give the same report to two reviewers before and after styling. Can both reconstruct the missing-evidence loop, identify who decides and distinguish refusal from rework?
- Record the number of correction prompts and unintended content edits for the same tasks with and without a saved theme. Keep conditions and failure examples. The historical comparison cannot supply that measurement.
- With an approved synthetic diagram, compare the downloaded SVG, a destination rendering and the original on both backgrounds. Record the host version, plugin availability, paint changes, warnings and unmeasured labels.

## Follow the evidence

Two repositories advanced during review. Both later trees were checked separately so the original eight pins remain reproducible.

- The [First Diagram research companion](https://github.com/OKHP3/first-diagram-is-a-liar/blob/afe09162005531a88b85c901b26b3184ca15b9cf/docs/mermaid-repository-review/mermaid-ecosystem-source-review-across-eight-repositories.md) links a deeper review of each project. Its [eight file ledgers](https://github.com/OKHP3/first-diagram-is-a-liar/blob/afe09162005531a88b85c901b26b3184ca15b9cf/docs/mermaid-repository-review/coverage-ledgers.zip) matched all 28,118 independently inventoried paths by Git mode, object ID, length and SHA-256.
- BPMN added [a guide to different levels of detail](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/docs/guide/levels.md). Its [importer](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/app/src/lib/exchange/import.ts#L1320-L1349) reports processes combined outside pools and omitted process names. Check those losses before comparing a simplified view to the source.
- A [gap check on December 30](theme-builder-palettes-already-color-native-bpmn-diagrams.md) tested the seven built-in palettes on native `bpmn-beta` and lists statements in this repository that had gone stale.
- A [test of 6,432 diagrams](corpus-theme-check.md) shows where the built-in palettes still leave labels hard to read, with tested fixes for two causes.

[Extraction record](preserving-mermaid-decisions-across-style-changes.md) · [Agent quickstart](../agent-quickstart.md) · [Project boundaries](../project-charter.md)

Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill. It is not affiliated with Mermaid, Mermaid Chart, Mermaid.ai or any third-party brand represented by user-entered colors. See the [full project disclaimer](../agent-quickstart.md#start-with-the-right-route).
