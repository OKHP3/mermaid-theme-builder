# Visual guide

**Last reviewed:** 2027-01-02 for Mermaid Theme Builder 0.17.0 and Mermaid 13.0.0.

Open the [interactive lessons](https://okhp3.github.io/mermaid-theme-builder/guide/).
In the app, they are under **Reference → Visual guide**. If a welcome screen
opens first, choose **Skip and go straight to Apply** to see the tabs. In a
checkout, open `public/guide/index.html` in a browser. Choose **Print / PDF**
for an eight-page field guide.

For automation, see the [agent quickstart](agent-quickstart.md) and
[short instructions](../public/llms.txt).

> Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
> It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
> Mermaid.ai, or any third-party brand represented by user-entered colors.

## Try a revision loop

Copy these four lines into **Diagram code** in [Apply](https://okhp3.github.io/mermaid-theme-builder/#apply).
Keep your original if you are replacing another diagram.

```text
flowchart LR
  A[Draft] --> B{Ready?}
  B -->|Yes| C[Publish]
  B -->|Revise| A
```

Choose **Ocean Depth**, **GitHub** and **Classic**. Follow Yes forward to
Publish and Revise back to Draft.

Switch to Forest Sage. The app asks **Keep your theme changes?** because the
destination is saved with the theme. Choose **Discard draft and switch**. Your
diagram stays. The colors change, and both arrows should still leave the
decision. **Target** is now back at **Generic**, so choose **GitHub** again
before you copy.

![Ocean Depth with a Yes path to Publish and a Revise path back to Draft](../public/guide/ocean.jpg)

![Forest Sage with the same three nodes and three arrows](../public/guide/forest.jpg)

- **To reuse the look**, open Compose, choose **Current Apply diagram** in
  the preview picker and **Compare samples**. Save a copy and export JSON.
- **To preserve local styles**, try the [paired-file exercise](style-files.md).
  Keep the matching files together. Save the combined diagram to share it.
- **To review a chapter**, choose your theme in Apply first. The dialog has no
  theme picker. Copy the raw [practice Markdown](../public/guide/review.md)
  into **Apply → Theme a document**. Choose GitHub and **Check diagrams**.
  The recorded destination check in this build leaves the JSON appendix alone.
  Confirm only the flowchart gets a new header. [See the review screen](../public/guide/document.jpg).

---

## 1. The idea in one picture

A Mermaid diagram has two parts that usually get tangled together: what it
says, and how it looks. Mermaid Theme Builder keeps them apart. You write or
paste the content. You choose a saved theme and say where the diagram will be
shown. The engine combines those choices into code for the selected destination.

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart LR
  subgraph content [Content: what the diagram says]
    src[Mermaid source<br/>nodes, edges, labels]
  end
  subgraph style [Style: how it looks]
    theme[Saved theme<br/>palette, type, look]
    dest[Destination profile<br/>GitHub, Notion, CLI and others]
  end
  engine{{Theme engine<br/>runs in your browser}}
  guard[Legibility guard<br/>keeps derived pairings at AA]
  out[Styled Mermaid code]
  docs([Renders in your docs])
  src --> engine
  theme --> engine
  dest --> engine
  engine --> guard
  guard --> out
  out --> docs
```

Diagram processing stays in the browser. The app also loads fonts and site
analytics. Opening **Live Editor** sends diagram code to an external service.
Keep private diagrams local and review exported files before sharing.

---

## 2. Start from what you have

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart LR
  start([What do you have?])
  h1[A diagram with default styling]
  h2[No theme of your own yet]
  h3[A styled diagram whose look you want to reuse]
  h4[An AI assistant that drifts off style]
  h5[A business process to draw]
  h6[No diagram at all]
  h7[A question about a destination]
  apply[Apply tab]
  compose[Compose tab]
  extract[Extract tab]
  scaffold[Prompt Scaffold export]
  bpmn[BPMN for Mermaid or<br/>a host with its plugin]
  examples[Examples tab]
  reference[Reference tab]
  start --> h1 --> apply
  start --> h2 --> compose
  start --> h3 --> extract
  start --> h4 --> scaffold
  start --> h5 --> bpmn
  start --> h6 --> examples
  start --> h7 --> reference
```

| You have | Go to | You leave with |
|---|---|---|
| A diagram with default styling | **Apply** | The same diagram in your theme |
| No theme of your own yet | **Compose** | A saved theme you can reuse |
| A styled diagram whose look you want | **Extract** | That look as an editable theme |
| A diagram to restyle without reauthoring it | **Extract → Separate style** | [Paired content and style files](style-files.md) and a combined Mermaid export |
| Your own diagram to test while designing a theme | **Compose → Preview diagram → Current Apply diagram** | A live preview using a copy of the diagram in Apply |
| An AI assistant that drifts off style | **Prompt Scaffold** export | A thread opener that states your rules |
| A native `process-map` process, or an older `bpmn-beta` one | [BPMN for Mermaid](https://okhp3.github.io/mermaid-diagram-bpmn/) or a host with the plugin | A process diagram drawn by the plugin. Paste it in Apply and choose **Copy header** to give it your theme's colors. Document review leaves it unchanged. |
| No diagram at all | **Examples** | A working sample for any supported family |
| A question about a destination | **Reference** | What that destination can and cannot render |
| An agent that should use these methods | **Reference → Mermaid Agent Skills** | An install command for each skill |

---

## 3. The four steps

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart TD
  subgraph compose [Step 1, Compose: decide the look once]
    c1[Pick a starting palette]
    c2[Adjust colors, type and look]
    c3[Save the theme]
    c1 --> c2 --> c3
  end
  subgraph apply [Step 2, Apply: use it on any diagram]
    a1[Paste Mermaid code]
    a2[Family is detected]
    a3[Choose the destination]
    a4[Preview and compare with the original]
    a1 --> a2 --> a3 --> a4
  end
  subgraph check [Step 3, Check: can people read it]
    k1{AA badge passes?}
    k2[Open contrast details<br/>or outline weak labels]
  end
  subgraph export [Step 4, Export: take it with you]
    e1[Styled Code]
    e2[Markdown]
    e3[Prompt Scaffold]
    e4[Download menu, 8 formats]
  end
  c3 --> a1
  a4 --> k1
  k1 -- yes --> e1
  k1 -- no --> k2
  k2 -- fix the theme --> c2
  e1 --- e2
  e2 --- e3
  e3 --- e4
```

1. **Compose.** Pick a starting palette, adjust colors, typography and look,
   then save. A saved theme keeps its name, colors, look, font sizes, border
   width, destination and output format together.
2. **Apply.** Paste Mermaid code. The app detects which of 35 diagram families
   it is, you choose where it will be shown, and the preview updates as you go.
   Compare it with the original before you copy anything.
3. **Check.** Open the contrast badge. Check failures and unmeasured labels.
   A result of **Contrast n/a** leaves readability unverified.
4. **Export.** Copy **Styled Code** or **Markdown** from the toolbar, or use the
   Download menu for eight file formats. **Prompt Scaffold** opens a dialog where
   you choose the target and a format to copy.

Step-by-step instructions for every control are in
[`tab-instructions.md`](tab-instructions.md).

---

## 4. What Apply changes, and what it leaves alone

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart LR
  in[Your pasted code]
  s1[Take out the old theme]
  s2[Add the active theme<br/>in the format your destination reads]
  out[Styled code]
  kept[Kept as written:<br/>title, layout, curve,<br/>nodes, edges, labels,<br/>classDef, class, style, linkStyle]
  warn[Hard-coded style lines<br/>still win over the theme]
  in --> s1 --> s2 --> out
  in -. passes through .-> kept
  kept -. so .-> warn
```

Apply replaces the theme at the top of your code. Your title, layout and other
supported settings stay. Review the diff for normalized settings and these changes.

- The first line may take the name that the destination's Mermaid knows, such as
  `sankey-beta` for `sankey`, or `ishikawa` for `fishbone`.
- The attribution badge adds one faint node to a flowchart. It is off until you
  turn it on.

One consequence is worth knowing. If the code you paste already has hard-coded
`style`, `linkStyle` or `classDef` lines, those lines stay, and Mermaid lets
them win over any theme. A diagram that refuses to change color usually has
some. Inspect them with **Extract → Separate style**. **Code → Edit** overrides
text exports. To change the picture, edit the source in Apply or adjust the
active theme, then preview it again.

To give single steps a color on purpose, use the ready-made classes such as
`step` and `decision` in **Reference → Class Library**. It can also rename three
older class names in your diagram.

---

## 5. The legibility check

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart LR
  render[Preview renders]
  measure[Check measurable labels<br/>against painted backgrounds]
  badge{AA badge}
  done([Check remaining labels and host])
  details[Contrast details:<br/>each pairing and its ratio]
  outline[Outline low-contrast labels]
  grid[Compose contrast grid]
  fix[One-step fix:<br/>nearest readable color]
  render --> measure --> badge
  badge -- all pass --> done
  badge -- some fail --> details
  details --> outline
  details --> grid
  grid --> fix
  fix -- theme changes --> render
```

The app measures the picture, not the palette. For each label it finds what is
actually painted behind it, computes the contrast ratio, and compares it with
WCAG AA: 4.5 to 1 for normal text, 3 to 1 for large text.

- **Page** shows the diagram on the theme's background, a light page, or a dark
  page. The badge measures against the one you choose.
- **Contrast details** lists each pairing with its ratio.
- In the same panel, **Outline low-contrast labels** draws a box around each
  label that fails. It is there only when one does.
- **Simulate color vision**, also in that panel, previews the diagram four ways.
  It is approximate and never changes an export.
- The **contrast grid** is in Compose, under **Legibility**. It shows every text
  color you declared against every fill you declared. Outlined pairings are the
  ones a diagram normally draws. Each of those that fails has a one-step fix.

When you apply a theme, the engine also adjusts colors it derives for specific
diagram families so their labels stay readable. It never rewrites a color you
declared. Method and limits are in [`legibility.md`](legibility.md).

---

## 6. Which export goes where

For a chapter with multiple diagrams, choose [Theme a document](document-themes.md)
in Apply. Choose the theme and format in Apply first, because the dialog uses
them. Choose **Document destination**, check the diagrams and use
**Needs attention** to review uncertain or incompatible blocks. Save Markdown to
publish, the style brief to repeat the settings, or the JSON report to review
the label measurements without sharing the diagram text.

A diagram that already has a theme from **Styled Code**, or other settings at the
top, is left alone there. To change it, delete those settings first, or style it
by itself in Apply. An agent with the skill can give a whole file a new theme
with `check-drift.mjs --fix`.

To check every diagram in a pull request on GitHub, use the
[theme check action](theme-check-action.md).

| You want to | Use | Notes |
|---|---|---|
| Paste a styled diagram into a doc or repo | **Styled Code** | Choose the destination first. It sets the directive format. |
| Hand someone a diagram with its palette listed | **Markdown** | Fenced code block plus palette reference |
| Keep an AI assistant on style | **Prompt Scaffold** | Paste it as the first message of the thread |
| Put a picture in a slide or email | `.svg` or `.png` | Check the downloaded image. One-off edits in Code apply to text exports. |
| Move a theme to another browser or person | **Export JSON** in Compose, or `.theme.json` in the Download menu | The file is named like `ocean-depth-theme.json`. Import it from the theme library |
| Back up saved themes | **Library backup** | Excludes diagram text and drafts. A palette bundle omits full theme settings. |
| Theme a page you control | `.css` | Check the renderer and page styles at the destination. |

| Destination | Recommended format | Look guidance in this build |
|---|---|---|
| mermaid.live | YAML frontmatter | Classic, Neo, Hand-Drawn |
| GitHub | YAML frontmatter | Classic, Neo, Hand-Drawn |
| GitLab | `%%{init}%%` directive | Classic. The others are not tested |
| Notion | `%%{init}%%` directive | Classic. The others are not tested |
| Obsidian | YAML frontmatter | Classic. Obsidian 1.15 and later ignores a diagram's node, line and text colors and takes only series colors, such as pie slices. Use an `.svg` or `.png` there if the look matters |
| Confluence with a Mermaid plugin | `%%{init}%%` directive | Classic only. Needs a Mermaid app. Colors can be partial |
| Mermaid CLI | `%%{init}%%` directive | Classic, Neo, Hand-Drawn |
| Microsoft Loop and M365 | `%%{init}%%` directive | Classic. The others are not tested. Loop refuses a diagram with a line over 200 characters, and Apply warns about one |

For Confluence or a self-managed GitLab, enter the Mermaid version that it runs under **Target** in Apply. To see the version, draw a diagram there that holds only the word `info`. The version matters for a pie with a centered legend, which then gets a color that can be read there, and for checks on new diagram types. For other diagrams you can leave it empty.

How each row was checked is in [`renderer-compatibility.md`](renderer-compatibility.md).

A preview in this app cannot confirm what another site has installed. Paste
once into the real destination before you rely on it.

---

## 7. Where this sits in the larger stack

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart TD
  subgraph argument [Why: the argument]
    liar[The First Diagram Is Usually a Liar<br/>article, field guide, evidence]
  end
  subgraph meaning [What the process means]
    bpskill[BP-SKILL process skills<br/>capture and narrative]
    pns[Process Narrative Specification]
    bpmn[BPMN for Mermaid<br/>process-map plugin and playground]
  end
  subgraph look [How it looks]
    mtb[Mermaid Theme Builder<br/>themes, destinations, legibility]
  end
  subgraph agents [How agents do the work]
    skillz[Skillz<br/>catalog and distribution of skills]
  end
  dest([Your docs, repos and wikis])
  liar -. explains .-> bpskill
  bpskill --> pns --> bpmn
  mtb -. visual settings for a plugin host .-> bpmn
  bpmn -- rendered process --> dest
  mtb -- styled source --> dest
  skillz -. distributes .-> bpskill
  skillz -. distributes .-> mtb
```

| Project | Its one job | Open it |
|---|---|---|
| The First Diagram Is Usually a Liar | The argument for checking a diagram before trusting it | [Article](https://overkillhill.com/writings/first-diagram-is-a-liar/) |
| BPMN for Mermaid | Draw business processes as text with BPMN meaning | [Playground](https://okhp3.github.io/mermaid-diagram-bpmn/) |
| Mermaid Theme Builder | Decide how diagrams look, once, and keep them readable | [App](https://okhp3.github.io/mermaid-theme-builder/) |
| Skillz | Give AI agents the same methods as reusable skills | [Catalog](https://okhp3.github.io/skillz/) |

Each project works alone. A plugin host can combine visual settings with its
own BPMN source. An ordinary flowchart cannot stand in for native BPMN
semantics without a modeling decision. The
[family map](https://github.com/OKHP3/refoldec/blob/main/ECOSYSTEM.md#the-family-map)
shows every related project.

---

## 8. Limits

- The app styles diagrams. It does not check that a diagram is true.
- Hand-Drawn fills are hatched, so their labels are counted as not measured.
- Some hosts ignore theme settings or run an older Mermaid. The Reference tab
  lists what is known for each.
- Themes live in your browser's storage. Download a library backup before you
  clear site data or change browsers.
- The contrast check covers color contrast only. It is not a full accessibility
  review.
