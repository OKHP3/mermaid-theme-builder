# Theme a Markdown document

A diagram often explains just one part of a larger story. A reader needs the overview, the handoff and the surrounding text to stay together. The original [product brief](product-brief.md) asked for a style that could travel between diagrams. [Complete themes](governance-profiles.md) saved the settings, and [comparison](cross-diagram-preview.md) tested sample families. Version 0.14.0 brings that workflow to the diagrams in a real document.

Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
Mermaid.ai, or any third-party brand represented by user-entered colors.

## Try it

1. Choose a theme, destination and format in **Apply**. Open **Theme a document**. Paste Markdown there to keep the working copy separate from the normal editor. A Markdown document already in Apply opens as a copy.
2. With an empty editor, choose **Try an example**. The draft and printing example has an overview, a sequence diagram and a pie with its own title.
3. Select **Check diagrams**. With the default theme and Mermaid 13 settings, the first two blocks should be selected. The pie keeps its existing settings. Choose a line number to find a block. Expand **Preview change** and switch between **Original** and **Themed**.
4. Clear **Include** on the handoff. Save the Markdown. Only the flowchart should gain a header. The sequence, pie, headings, narrative and fence characters should be unchanged.
5. Paste the result back in and check it again. The flowchart should be current. To change the theme, save your text, close the dialog, choose another theme and paste the saved result. The new header replaces the old one once.

Editing invalidates the previous check. **Stop check** cancels the remaining work. **Close** and Escape discard the dialog copy. Save original text to keep editor changes without applying a theme. Nothing in the dialog writes back to Apply or saves its text to browser storage.

## Read the evidence

- **Ready** means the local renderer produced both diagrams and the themed result had measurable labels with no detected failures, missing measurements, clipping of the scan, fewer measured labels or renderer warnings. It does not certify accessibility or visual accuracy.
- **Review** starts unchecked. Inspect the counts, minimum ratio and warnings before opting in. A lower minimum ratio can still meet the [label contrast threshold](legibility.md). Semantic meaning, reading order and background images require human review.
- **Preserved** blocks include preexisting directives, YAML, manually changed document headers, unsupported types, incomplete fences and local render failures. Resolve these in the source before retrying. The external `bpmn-beta` plugin is separate from Mermaid core. The old `fishbone` alias needs an explicit change to `ishikawa` for Mermaid 13.
- **Save report** exports JSON with source line numbers, families, inclusion, status, local renderer version, format and aggregate measurements. Warnings are counts. The report omits headings, labels, parser messages, source and theme names. It still reveals document structure and the tested canvas colors.
- **Save style brief** exports reusable instructions and one generated header per included family. Review these settings, including any custom seed, before sharing. The brief contains no diagram bodies. Only the user decides whether to send it to an external service.

## Boundaries

The registry includes a source file for each of the 35 families. A separate test renders them individually with Mermaid 13. A second check runs them together as a document. With the default Classic theme, 31 blocks were ready, Kanban had unmeasured labels, Architecture produced renderer warnings, Ishikawa kept its existing directive and `info` stayed unchanged. This result describes the supplied examples. Check your own diagrams and destination before publishing.

The scanner recognizes standalone backtick and tilde Mermaid fences with up to three leading spaces, skips fenced examples and standalone HTML comments, and uses nearby headings as navigation hints. It is intentionally a subset of Markdown. Check embedded HTML, container syntax such as nested lists or block quotes, and unusual template languages separately. Clipboard and text editors can normalize line endings. The saved Markdown preserves original lines as received, including CRLF on a whole-document paste where the browser supplies it.

Document theming only changes a generated header. It never adds badges, timestamps or diagram nodes. Each generated header ends with a Mermaid comment carrying a small edit stamp. Keep the comment to allow updates. An edited header is left alone. The stamp detects ordinary edits and provides no authenticity guarantee.

The [Mermaid 13 preview](mermaid-13-review.md) measures labels on the declared solid background or a white fallback. Test transparent exports against the actual host background. Legacy destinations receive their own settings, with a local Mermaid 13 equivalent for the proposed preview. An older header in the original is rendered as supplied and can produce warnings. Verify appearance and syntax at the destination. Recordable checks are in [the browser suite](../e2e/document-themes.spec.ts).
