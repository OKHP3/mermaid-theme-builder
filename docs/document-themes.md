# Theme a Markdown document

A diagram often explains just one part of a larger story. A reader needs the overview, the handoff and the surrounding text to stay together. The original [product brief](product-brief.md) asked for a style that could travel between diagrams. [Complete themes](governance-profiles.md) saved the settings, and [comparison](cross-diagram-preview.md) tested sample families. Version 0.14.0 brings that workflow to the diagrams in a real document.

Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
Mermaid.ai, or any third-party brand represented by user-entered colors.

## Try it

1. Choose a theme, destination and format in **Apply**. Open **Theme a document**. Paste Markdown there to keep the working copy separate from the normal editor. A Markdown document already in Apply opens as a copy.
2. With an empty editor, choose **Try an example**. The draft and printing example has an overview, a sequence diagram and a pie with its own title.
3. Select **Check diagrams**. With the default theme and destination, the first two blocks should be selected. The pie keeps its existing settings. Choose a line number to find a block. Expand **Preview change** and switch between **Original** and **Themed**.
4. Clear **Include** on the handoff. Save the Markdown. Only the flowchart should gain a header. The sequence, pie, headings, narrative and fence characters should be unchanged.
5. Paste the result back in and check it again. The flowchart should be current. To change the theme, save your text, close the dialog, choose another theme and paste the saved result. The new header replaces the old one once.

Editing invalidates the previous check. **Stop check** cancels the remaining work. **Close** and Escape discard the dialog copy. Save original text to keep editor changes without applying a theme. Nothing in the dialog writes back to Apply or saves its text to browser storage.

For a mixed document with two outcomes named "Hold," try [Two desks, two holds](process-handoff/README.md). Check which process owns each outcome before comparing the colors.

## Check a destination

Change **Document destination** inside the dialog to check another renderer. Your text stays in the editor. Changing the destination clears the selection, previews and previous results. Choose **Check diagrams** again. The choice applies only to this working copy.

For a quick comparison, paste these two blocks, select GitHub and run the check.

````markdown
```mermaid
flowchart LR
  Write --> Publish
```

```mermaid
json
{"stage":"proof"}
```
````

The flowchart can receive a theme. The [recorded GitHub check](renderer-compatibility.md) found that JSON did not render. Choose **Needs attention** to find the affected block, then use the line number to jump to it. The export keeps its original text. Use an image if the destination needs a visual fallback. Switch to **Mermaid 13** and recheck to compare the results.

The first line matters too. For example, Mermaid 12.0.0 and 12.4.1 rendered `architecture-beta` in local checks and rejected `architecture`. The review flags incompatible spellings because a document export leaves the diagram body alone. If the destination needs the older spelling, edit that line and check the document again.

- **Unavailable at destination** keeps the block out of the selection and style brief even when it renders locally.
- **Review before including** requires a decision. A host with unverified support always requires opt-in. A compatible version alone cannot guarantee the appearance of the finished diagram.
- **Mermaid 10 to 13** selects portable settings. A newer family can still need newer syntax. This option makes no claim about a particular host.

## Read the evidence

- **Ready** means the local renderer produced both diagrams and the themed result had measurable labels with no detected failures, missing measurements, clipping of the scan, fewer measured labels or renderer warnings. It does not certify accessibility or visual accuracy.
- **Review** starts unchecked. Inspect the counts, minimum ratio and warnings before opting in. A lower minimum ratio can still meet the [label contrast threshold](legibility.md). Semantic meaning, reading order and background images require human review.
- **Preserved** blocks include preexisting directives, YAML, manually changed document headers, unsupported types, incomplete fences and local render failures. Resolve these in the source before retrying. A `process-map` diagram, or an older `bpmn-beta` one, needs the BPMN for Mermaid plugin, which is separate from Mermaid core. The old `fishbone` alias needs an explicit change to `ishikawa` for Mermaid 13.
- **Save report** exports JSON with source line numbers, families, inclusion, status, local renderer version, format and aggregate measurements. The additive `targetId` and `destination` fields record the selected profile, compatibility reason, minimum version and available host evidence. Missing versions and dates are null. Warnings are counts. The report omits headings, labels, parser messages, source and theme names. It still reveals document structure and the tested canvas colors.
- Sankey exports use the node names from each diagram to assign colors. Reusable briefs omit the node map so the names stay private.
- **Save style brief** exports reusable instructions and one generated header per included family. Review these settings, including any custom seed, before sharing. The brief contains no diagram bodies. Only the user decides whether to send it to an external service.

## Boundaries

The registry includes a source file for each of the 35 families. A separate test renders them individually with Mermaid 13. A second check runs them together as a document. With the default Classic theme in version 0.15.0, 33 blocks were ready, Architecture produced a renderer warning and `info` stayed unchanged. This result describes the supplied examples. Check your own diagrams and destination before publishing.

The scanner recognizes standalone backtick and tilde Mermaid fences with up to three leading spaces, skips fenced examples and standalone HTML comments, and uses nearby headings as navigation hints. It is intentionally a subset of Markdown. Check embedded HTML, container syntax such as nested lists or block quotes, and unusual template languages separately. Clipboard and text editors can normalize line endings. The saved Markdown preserves original lines as received, including CRLF on a whole-document paste where the browser supplies it.

Document theming only changes a generated header. It never adds badges, timestamps or diagram nodes. Each generated header ends with a Mermaid comment carrying a small edit stamp. Keep the comment to allow updates. An edited header is left alone. The stamp detects ordinary edits and provides no authenticity guarantee.

The [Mermaid 13 preview](mermaid-13-review.md) measures labels on the declared solid background or a white fallback. Test transparent exports against the actual host background. Headers for other versions and destinations are checked with the same colors in Mermaid 13. An older header in the original is rendered as supplied and can produce warnings. Verify appearance and syntax at the destination. Recordable checks are in [the browser suite](../e2e/document-themes.spec.ts).
