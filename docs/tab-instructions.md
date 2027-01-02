# Tab Instructions

Use this reference for control names and step-by-step instructions. Start with
the [visual guide](visual-guide.md) for worked examples or the
[agent quickstart](agent-quickstart.md) for the command-line workflow.
The [Compose](../examples/tab-instructions-compose.mmd) and
[Apply](../examples/tab-instructions-apply.mmd) flowcharts are also available as
copyable Mermaid examples.

| What you want to do                                               | Where to start                |
| ----------------------------------------------------------------- | ----------------------------- |
| Apply a theme to Mermaid source                                   | **Apply**                     |
| Review several Mermaid blocks in a Markdown chapter               | **Apply → Theme a document**  |
| Reuse colors from an already styled diagram                       | **Extract → Extract theme**   |
| Keep diagram-specific styling in a separate file                  | **Extract → Separate style**  |
| Build a reusable theme and try it on a sample or your own diagram | **Compose**                   |
| Find examples or check what a renderer supports                   | **Examples** or **Reference** |

---

## Compose Tab

**Build and Customize a Reusable Mermaid Theme**

> **Lifecycle modes:** Compose, Extract, Update, Export — use this tab to build or refine a governance profile, extract one from existing code, and export it for reuse.

### 1. Start in Compose

Open the Compose tab to build a new theme or refine an existing one.
Choose a starting palette, set the look, and adjust colors and typography here.

### 2. Choose a Starting Palette

Select a built-in palette or saved theme from the theme bar. Choose
**Start from scratch** to begin with neutral colors and default settings.
**Add My Theme workspace** starts with a copy of the active theme.

- To reuse an existing theme, use **Import Theme → Import from JSON** to load a
  `.theme.json` or `.palette-bundle.json` file.
- To pull colors from a diagram you already have, use **Import Theme → Extract Theme**
  and paste the styled Mermaid code, or use the dedicated **Extract** tab.
  Keep any node or edge styling you need with the original diagram or in a
  [paired style file](style-files.md).

### 3. Name the Theme

Give the active palette slot a recognizable name so it can be identified when
exporting, sharing, or reloading across sessions. The name appears in exported
JSON and in the Prompt Scaffold header.

### 4. Select the Rendering Look

Choose the visual rendering style applied to all diagrams:

- **Classic:** original Mermaid angles and connectors
- **Neo:** modern rounded nodes and cleaner connectors (Mermaid 11.14 to 12, or 13 with Mermaid Live as the destination)
- **Hand-Drawn:** sketch style with irregular strokes

> Note: not all renderers support Neo or Hand-Drawn. Check compatibility before exporting.

### 5. Adjust Primary Colors

Use the **Colors** section to set the core palette tokens:

| Token     | Controls                                               |
| --------- | ------------------------------------------------------ |
| Primary   | Node fill, primary text, primary border                |
| Secondary | Secondary node fill, secondary text, secondary border  |
| Tertiary  | Tertiary node fill, tertiary text, tertiary border     |
| Neutral   | Background, node fill, node border, cluster background |
| Accent    | Lines & arrows, edge label background, title color     |

Flowchart, class, and ER nodes are filled by **Node fill**, not **Primary**. A
color that does nothing for the sample on screen says so.

Click any color swatch to open the color picker. Changes update the live preview instantly.

### 6. Check Legibility

Open the **Legibility** section to see each text color on each fill, with its contrast
ratio. Pairings below WCAG AA get a one-click fix. You can also reset a single edited
color.

### 7. Configure Typography Settings

Open the **Typography** section to set fonts and sizes across five tiers:

| Tier            | Default size | Controls          |
| --------------- | ------------ | ----------------- |
| Diagram Title   | 20px         | Font family, size |
| Subgraph Title  | 16px         | Font family, size |
| Nested Subgraph | 14px         | Font family, size |
| Node Label      | 14px         | Font family, size |
| Edge Label      | 12px         | Font family, size |

Font family presets include DM Sans, Alfa Slab One, JetBrains Mono, Inter, and Georgia.
Enter any valid CSS font-family value for a custom typeface.

Gantt charts ignore these sizes, because Mermaid sizes their text with its own settings. To change the
task and section names, add `gantt.fontSize` and `gantt.sectionFontSize` to the diagram's settings
yourself. Applying a theme keeps them. The title and dates keep their size.

### 8. Review Typography Hierarchy

The typography controls warn when a child tier is larger than its parent.

- Confirm Title > Subgraph > Nested Subgraph > Node Label > Edge Label
- Resolve any hierarchy warnings before exporting

### 9. Preview a Sample or Your Own Diagram

Use **Preview diagram** to pick a sample and watch the preview update as you
edit the theme. For your own work, put one complete diagram in **Apply** and
select **Current Apply diagram**. The preview picker leaves your Apply source
in place. On a phone, switch between **Theme** and **Preview**.

Use **Compare samples** to check several families. The Markdown and prompt
actions in **Export Theme** still use their sample content when you preview your
own diagram.

### 10. Check Renderer Compatibility

Review whether the theme will survive the target rendering environment:

| Destination          | Known limitations                                                          |
| -------------------- | -------------------------------------------------------------------------- |
| GitHub               | No CSS injection or custom web fonts; ZenUML and JSON diagrams do not draw |
| GitLab               | No CSS injection or custom web fonts; self-managed versions may be older   |
| Notion               | May apply only part of a theme; use the init directive, not front matter   |
| Obsidian 1.15+       | Takes only series colors from the diagram                                  |
| Confluence           | Depends on the installed plugin                                            |
| Microsoft 365 / Loop | May apply only part of a theme; Loop refuses lines over 200 characters     |
| Mermaid Live / CLI   | Theme variables apply; CLI 12.2.0 cannot draw Mermaid 13 types             |

The preview page menu shows the diagram on a light page, a dark page, or the
theme's background. If warnings appear, adjust colors, typography, or look.

### 11. Generate the Reusable Theme Output

Open **Export Theme** and choose the output you need:

- **Export as Markdown:** a Markdown bootstrap to load into an AI assistant
- **Generate Prompt Pattern:** a prompt scaffold with an `%%{init}%%` directive, YAML
  frontmatter, or both
- **Share Via URL:** a link that carries the theme, not your diagram text
- **Export to JSON:** the complete theme
- **Download theme library:** saved themes in one file
- **Page theme:** a `.css` file that recolors Mermaid 13 diagrams on a site, with
  optional dark mode that follows the reader's system or the site's own switch

### 12. Copy or Export the Theme Contract

Use **Save a copy** to keep a separate theme in your browser, **Export JSON**
to take it with you, or **Use theme** to return to Apply. A complete theme
stores reusable settings, including the palette, typography, look, renderer,
and output format. Check those settings in the destination before publishing.

### 13. Use the Theme Elsewhere

Paste or import the exported theme into:

- **AI assistants:** ChatGPT, Claude, Copilot, Gemini, Perplexity (via Prompt Scaffold)
- **Mermaid.ai:** paste the init directive above a new diagram
- **GitHub:** embed in `.md` files or GitHub Wiki pages
- **Notion / Obsidian:** paste into Mermaid code blocks (check renderer limits)
- **Your own site:** add the page theme stylesheet
- **Documentation sites:** any Markdown-based doc platform that renders Mermaid

---

## Apply Tab

**Apply a Theme to an Existing Mermaid Diagram**

### 1. Start in Apply

Open **Apply** to style a diagram you already have. The active theme applies
automatically. Switch themes without pasting the diagram again. If you need
to keep the prose and fences around several diagrams, use
[Theme a document](#theme-a-markdown-document) instead.

### 2. Paste Mermaid Source Code

Paste raw Mermaid code into the editor. When Apply finds more than one diagram,
use the diagram selector to check which one you are previewing and exporting.
**Paste next diagram** focuses and selects the current source for replacement.

### 3. Detect the Diagram Family

The app detects the diagram family from the source. This includes flowcharts,
sequence diagrams, class diagrams, Gantt charts, and other registered families.
Native `process-map` syntax, `bpmn-beta` before plugin version 0.4.0, needs the
separate BPMN plugin. Apply can't draw it, but it shows the theme as a header.
Copy that header, paste it above `process-map` in place of any header that is
there, and check the result in a host that has the plugin.

The detected family controls:

- which theme variables are applied
- how the theme applies to families that support different styling controls
- which compatibility advisories are shown

### 4. Review Detection Results

The detection header shows the diagram family. If it is wrong, use the family
override selector to change how the theme is applied.

Check for any immediate input diagnostics:

- **Existing settings** may contain theme values that Apply replaces. Review the
  warning for unreadable settings before copying the result.
- **Non-printable characters:** flagged as potential render failures
- **Long labels:** warned as likely to overflow in constrained renderers

### 5. Choose an Active Theme

Choose a built-in palette or saved theme. The themed output updates as you switch.

### 6. Apply the Theme

Choose where you plan to publish. Apply generates an init directive or YAML
front matter using the selected output format. The destination may recommend a
format. You can change it in the export toolbar.

Apply replaces theme settings and keeps readable author settings where the
chosen format and renderer support them. Review **Diff** for changes to the
header or declaration. Existing `classDef`, `class`, `style`, and `linkStyle`
statements can still control individual elements after a theme is applied.
The optional badge adds a node to flowcharts.

### 7. Preview the Themed Diagram

The preview panel renders the fully styled diagram live. Zoom, pan, and fit-to-window
controls are available in the bottom-right corner of the preview.

Use the tabs above the preview to compare the source and the styled output.

| Mode         | Shows                                                      |
| ------------ | ---------------------------------------------------------- |
| **Original** | The diagram with the styling already in the input          |
| **Themed**   | Rendered diagram with active theme applied                 |
| **Diff**     | Line-by-line changes between the source and generated code |
| **Code**     | Styled source with **Edit** and **Reset** controls         |

### 8. Compare Original and Themed Output

Review the added and removed lines in **Diff**. Switch between **Original** and
**Themed** to check that the diagram still communicates what you intended.

In **Code**, use **Edit** to make a one-off change to copied or downloaded
Mermaid and Markdown. **Reset** restores the generated output. For changes
that should also appear in previews, image downloads, or the separate
**Live Editor** handoff, edit the input diagram or theme instead.

### 9. Review Compatibility Advisories

The advisory banner surfaces warnings specific to the detected family and active renderer:

- **Renderer limitations:** e.g., the destination's Mermaid is too old for this diagram type
- **Classes:** a **No classDef** badge appears for types that have no classes
  (e.g., Sequence diagrams)
- **Legibility** measures rendered text against the selected preview background.
  Open **Contrast details** to find failing or unmeasured labels. Enable
  **Outline low-contrast labels** to find failing labels in the preview. A passing
  count covers measured labels only. A local preview cannot establish destination
  compatibility or full accessibility.

### 10. Repair or Adjust if Needed

If advisories indicate risk, go back and fix before exporting:

- **Source:** edit the diagram code directly in the editor
- **Theme:** return to Compose to adjust colors, look, or typography
- **Target renderer:** reconsider which platform the diagram is destined for
- Loop returns to **step 2** (paste) after source edits, or **step 5** (choose theme)
  after palette changes

### 11. Copy Styled Mermaid Code

Choose **Copy code** in the workspace or **Styled Code** in the export
toolbar. Paste the result into the intended Mermaid host, then check it there.

### 12. Export Markdown Bootstrap

Use the **Download → .md** option to export a complete Markdown file containing:

- The themed diagram in a fenced Mermaid code block
- Supporting context (palette name, renderer target, diagram family)

Paste this directly into GitHub README files, Notion pages, or any Markdown doc.

### 13. Export AI Prompt Scaffold

Use **Prompt Scaffold** or **Download → .txt** for instructions you can give
an assistant. The scaffold can include the following material.

- Active theme as an `%%{init}%%` directive, as YAML front matter, or both
- Diagram family and renderer context
- `classDef` block if the family supports it
- Renderer-specific constraint notes when a target is selected

Give the scaffold to your assistant before asking for new diagrams. Review the
result for both style and meaning. See the [agent quickstart](agent-quickstart.md)
for a local script workflow.

### 14. Open in Mermaid Live Editor

**Live Editor** opens `mermaid.live` with generated themed code in the editor
link. Use it to test that host or make further edits there. Share the link only
if the diagram can be shared outside the app.

### 15. Use in Target Documentation

Paste or import the final styled diagram into the destination:

- **GitHub:** `.md` files, GitHub Wiki, README, pull request descriptions
- **Notion:** Mermaid code block (check renderer advisory for variable support)
- **Obsidian:** Mermaid code block. Since version 1.15 it takes only series colors from the theme
- **Documentation sites:** GitBook, Docusaurus, MkDocs, Confluence, and others
- **Project pages:** any platform that renders fenced Mermaid code blocks

---

## Theme a Markdown Document

Open **Apply → Theme a document**. Paste Markdown with Mermaid fences, or use
**Try an example**. Choose **Document destination** and select **Check diagrams**.
Use **Needs attention** and **Preview change** to review individual blocks.
Check **Include** only after reviewing a proposed change. The dialog keeps
incompatible blocks unchanged and requires a decision for unverified changes.

- **Save Markdown** exports your chapter with the selected edits.
- **Save report** exports decisions and local contrast measurements without the
  diagram source or labels.
- **Save style brief** exports reusable theme settings for the selected families.
- **Save original text** keeps your working Markdown before applying proposed edits.

Editing the source or changing the destination invalidates the previous review.
Choose **Close** or press Escape to leave the dialog and discard its working copy.
See [document themes](document-themes.md) for the full workflow and file limits.

---

## Extract Tab

Paste a styled diagram or choose **Use a copy from Apply**. Choose **Extract theme**
to recover theme colors and edit supported class colors. Review the **Re-themed**
preview or **Diff** before copying or choosing **Use extracted theme in Apply tab**.

Choose **Separate style** to keep the content and its diagram-specific style in a
pair of files. **Try a styled example** gives you a flowchart to practice on.
Switch between **Content only** and **With style**, then open **Inspect both files**.
Use **Save content** and **Save style file** to keep the pair. Use
**Save combined Mermaid** when you need one file a Mermaid host can render.

To restore the pair, paste the saved diagram content, select **Rejoin files**,
paste the matching JSON, and choose **Check and rejoin**. Save the combined output
before changing tabs. Keep both files private when the original diagram is private.
The style file can contain node IDs, class names, URLs, and original settings.
See [style files](style-files.md) for the round trip and its limits.

---

## Examples Tab

**Browse and Load Diagram Examples**

### 1. Browse the Sidebar Catalog

The left sidebar organizes all examples into groups:

- **OKHP3 Brand & Showcase:** flowchart and sequence examples in the brand palettes, and the Rube Goldberg showcase
- **Flowchart & Sequence**
- **Structure & Models**
- **Data & Planning**
- **Timeline & Journeys**
- **Specialty**

Click **Browse all supported families** to open the full Diagram Family Inventory,
which lists every Mermaid type that the app knows, with its stability, how much of it
takes the theme (High or Medium), and its Notation Compliance rating.

### 2. Search by Name or Type

Use **Search examples** above the sidebar to filter the catalog.

- Diagram name (e.g., "Overkill")
- Family name (e.g., "sequence")
- Badge label (e.g., "beta", "canonical")

Results update live as you type.

### 3. Preview with Your Palette

Click any example in the sidebar to render it immediately in the preview panel
using the currently active palette. Switch palettes in the top bar to see the
same diagram restyled in a different theme without reloading the example.

One badge can appear on an example. **Beta** means that Mermaid itself still calls
this diagram type beta, so its syntax may change.

### 4. Load into Apply Tab

Click **Load into Apply Tab** to send the example's Mermaid source to the Apply
tab editor. Use this to:

- Start from a working example and apply your own theme
- Test how a specific diagram family responds to your active palette
- Use the example as a structural template for your own content

---

## Reference Tab

**Explore Technical Specs, Renderer Parity, and Class Details**

### 1. Check Renderer Compatibility

Open the **Renderer Parity Matrix** accordion to see a detailed support table
for all major Mermaid rendering environments.

Matrix columns:

| Column        | Meaning                                              |
| ------------- | ---------------------------------------------------- |
| **Looks**     | Whether Classic, Neo, and Hand-Drawn are supported   |
| **init**      | Whether `%%{init}%%` directive is honored            |
| **themeVars** | Whether `themeVariables` keys are applied            |
| **classDef**  | Whether `classDef` node styling is applied           |
| **CSS**       | Whether external CSS injection works                 |
| **fonts**     | Whether custom `fontFamily` values are respected     |
| **Version**   | Approximate minimum Mermaid version for full support |

Renderers covered: Mermaid Live, GitHub, GitLab, Notion, Obsidian, Confluence,
Mermaid CLI (mmdc), and Microsoft 365 / Loop.

**What each color controls** shows which colors each diagram type reads.

### 2. Review Diagram Families

The **Diagram Family Inventory** section lists every registered Mermaid diagram
type with:

- **Stability:** Stable or Beta, as Mermaid calls it
- **Theme Confidence:** High when fills, text and lines follow the theme, Medium when a main
  part keeps Mermaid's own colors
- **Notation Compliance:** how closely the family follows standard notation
- **What takes the theme**, and what does not

Notations that Mermaid does not have, such as BPMN 2.0, are listed separately as gaps.

### 3. Explore the Class Library

The **Class Library** browser shows all `classDef` style blocks generated by the
active palette. Each class is named for what an item is, not for its color:

- **Architecture:** `actor`, `channel`, `app`, `ai`, `data`, `external`, `control`,
  `boundary`, `log`, `question`, `scope`, `alert`
- **Process:** `startend`, `step`, `system`, `decision`, `approval`, `handoff`,
  `data`, `note`, `control`, `alert`

Class diagrams leave out `note`. Use case diagrams leave out `actor` and `note`.

**Older diagrams keep working.** If a diagram uses a class name from an earlier
version, the library also shows that class with its old look. Click **Rename** to
change `gate` to `decision`, `outOfScope` to `external` or `redDash` to `alert`. The
diagram's own class lines are renamed too, so its colors stay.

Each entry shows the full CSS properties (fill, stroke, color, font-weight).
Classes are marked **Used** or **Unused** based on whether they appear in the
code currently loaded in the Apply tab.

### 4. Fix Class Name Errors

If the Apply tab contains unrecognized or misspelled class names (e.g., `:::decison`
instead of `:::decision`), the Class Library browser surfaces a **Close Match** alert.

Click the **Fix** button next to the alert to perform a safe regex replacement
throughout the Apply tab source — correcting the typo without touching any other
content.

### 5. Understand Support Badges

The Diagram Family Inventory and the note in Apply use the same labels:

- **Native:** Mermaid draws this diagram type
- **Stable / Beta:** whether Mermaid may still change the syntax
- **High / Medium:** how much of the diagram takes the theme

### Install an agent skill

Open **Mermaid Agent Skills** and choose **Copy** beside a command. Run it in your
project folder. Each command also installs the skills that one needs.

The installer needs Node.js 22.20 or newer and Git, and it asks which agent you
use. It sends anonymous usage data to its maker. Setting `DISABLE_TELEMETRY=1`
turns that off, along with its security check.

---

## Keyboard and Phone Controls

- Press Tab from the page to focus **Skip to main content**, then press Enter.
- In the preview tabs, Left and Right Arrow switch views. Home goes to **Original**
  and End goes to **Code**. Enter code-editing mode with **Edit**.
- With a theme choice focused, the arrow keys and Home or End select another
  visible theme. Those keys retain their normal behavior in search and rename
  fields. See [theme keyboard safety](theme-keyboard-safety.md) for focus recovery.
- Ctrl+Shift+C on Windows and Linux or Cmd+Shift+C on Mac copies styled code
  when focus is outside an editor or other text field.
- On a phone, use **Theme**, **Preview**, and **Code** in Apply to work in one
  pane at a time. Compose has **Theme** and **Preview** views.
- Escape closes **Theme a document** and returns focus to its opening button.
  Save any work you want to keep before closing.
