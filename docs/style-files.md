# Keep the diagram. Change its style.

A writer has checked the wording, arrows and revision loop with the people who do the work. The next request is to change the colors. Reuse the approved Mermaid source and put the visual choices in a separate file.

Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
Mermaid.ai, or any third-party brand represented by user-entered colors.

## Choose the right kind of reuse

| Goal | Where to start | What to keep |
|---|---|---|
| Give many different diagrams the same visual language | **Compose → Start from scratch**, or choose a starting theme | A [complete theme](governance-profiles.md) with palette, typography and renderer choices |
| Preview your working diagram while composing | Paste one diagram into **Apply**, then select **Current Apply diagram** under **Preview diagram** in Compose | The Apply editor retains its text. The preview picker returns to samples without saving a copy of that text in the picker. |
| Reuse colors from someone else's diagram | **Extract → Extract theme** | A starting palette. Check local overrides before saving. |
| Keep the styles for particular classes, nodes and edges | **Extract → Separate style** | A paired content file and style file. The style file is specific to that diagram. |
| Publish the result | **Save combined Mermaid** | Ordinary Mermaid text with the styles in place. The destination needs no Builder plugin. |

A new theme starts with neutral colors, the default typography and Classic look. The **Add My Theme workspace** control still starts with a copy of the active theme. Test both light and dark backgrounds. Mermaid class or node rules can override palette values. The sample Markdown and prompt actions in Compose keep using their own examples and settings, even when the preview shows your source.

## Try a round trip

1. In **Extract**, choose **Try a styled example** with an empty input. Or paste an existing Mermaid diagram without Markdown fences and select **Separate style**. **Use a copy from Apply** leaves the original editor alone.
2. Compare **Content only** and **With style**. In the example, a draft that needs revision returns to its author. Check the direction of the return arrow and its label in both views.
3. Pick a swatch. Each swatch updates all recognized uses of that original three- or six-digit hex paint value. **Reset colors** restores the original choices. **Inspect both files** shows the exact text to be saved.
4. Choose **Save content** and **Save style file**. Keep `diagram.mmd` with `diagram.mermaid-style.json`. Use **Save combined Mermaid** when sharing a single file. Save before leaving the tab. The separate editor is temporary.
5. To restore later, paste the saved content in the diagram box. Select **Rejoin files**, paste the matching JSON, and choose **Check and rejoin**. Compare the preview, then save the combined output.

## What the files contain

The content file keeps the diagram declaration, labels, nodes, edges, class assignments and recognized non-style settings. A mixed configuration stays in the content file in a normalized form without the extracted theme. The paired file carries the original configuration text, selected style statements, their positions and an edit check. It can contain class names, node IDs, URLs and other original settings. Treat both files as diagram data.

A standalone `linkStyle 2` targets a particular edge by order. Moving it to a different diagram could give the wrong arrow the emphasis. A mismatch stops rejoining. If the process changes, edit the combined Mermaid and separate it again. For a different diagram, use a complete theme. To keep a style on one arrow as the diagram changes, [name the arrow](#style-one-arrow-by-name).

## Style one arrow by name

`linkStyle 2` means the third arrow in the text. Add an arrow above it and the color moves to another arrow. In Mermaid 11.5 and later, you can name the arrow and give it a class instead:

```mermaid
flowchart LR
  draft[Write draft] --> review{Ready?}
  review retry@-->|No| draft
  review -->|Yes| publish[Publish]
  classDef rework stroke:#b45309,stroke-width:3px
  class retry rework
```

`retry@-->` names the arrow. `class retry rework` styles it, and the style stays on that arrow when you add, remove or move others. Put the `class` line below the arrow, or it has no effect. Choose a name that no node has and that isn't a Mermaid word such as `end` or `style`.

**Separate style** keeps the name and the class in the content file and moves only the `classDef` line to the style file.

| Case | What to do |
|---|---|
| Mermaid 11.4 or older | Use `linkStyle`. The name stops the whole diagram from drawing. |
| The name is also a node ID | Rename the arrow. If the node first appears on a later line, the diagram does not draw. In Mermaid 13 it draws, but the node goes missing. |
| `A & B retry@--> C` | Write one line for each arrow. Only one of them gets the name, and it can change when you add a node. |
| Hand-drawn look in Mermaid 11.5 to 12.4 | Use `linkStyle`. The class does not reach the line. In Mermaid 13 it does. |
| `linkStyle default`, or `linkStyle` with that arrow's number | Use one or the other. `linkStyle` wins on any property that both set. In Mermaid 11.5 to 12.4 the arrowhead keeps the class color, so the two can differ. |
| `style retry ...` or `retry@{ class: rework }` | Use `class retry rework`. The other two have no effect on an arrow. |

Checked on 11 Mermaid releases from 10.9 to 13.0.0.

## Boundaries

- The separate editor recognizes a leading Mermaid init directive or a supported YAML `config` entry, plus standalone flowchart `classDef`, `style` and `linkStyle` lines. Compound statements, unusual syntax and other diagram-specific styling may stay in the content. Check both files. Ambiguous class definitions are read-only in the palette editor.
- The paired file uses the Builder's `mermaid-style/1` format. The editor checks the unchanged round trip before opening and repeats the separation check after styling. That check compares the text received by the editor. Clipboard and browser text fields can normalize line endings. The edit check cannot authenticate a file.
- The combined file is the portable artifact. Mermaid hosts do not automatically load the style JSON. Preview and export can differ across [renderers](renderer-compatibility.md). A text match cannot establish whether a process model is complete or whether a color carries the right meaning.
- The existing palette workflow still generates themed code and can normalize settings. Use paired files when exact source restoration matters. Use [document review](document-themes.md) for Markdown with several diagrams.
