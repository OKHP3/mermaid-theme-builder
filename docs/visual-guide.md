# Visual guide

**Last reviewed:** 2026-12-24 for Mermaid Theme Builder 0.16.0 and Mermaid 13.0.0.

This guide shows how Mermaid Theme Builder works, in pictures first. It is
written for people using the app. If you are an AI agent, or you are setting one
up, read [`agent-quickstart.md`](agent-quickstart.md) instead.

> Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
> It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
> Mermaid.ai, or any third-party brand represented by user-entered colors.

Every diagram on this page was styled by the theme engine in this repository:
the Overkill Hill P3 palette, the GitHub destination, and the single-line
directive format. The fenced block under each picture is its full source.

**Open the app:** <https://okhp3.github.io/mermaid-theme-builder/>

---

## 1. The idea in one picture

A Mermaid diagram has two parts that usually get tangled together: what it
says, and how it looks. Mermaid Theme Builder keeps them apart. You write or
paste the content. You choose a saved theme and say where the diagram will be
shown. The engine joins them and hands back code you can paste anywhere.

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

Nothing leaves your browser. There is no account, no upload, and no AI call.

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
  bpmn[BPMN for Mermaid first,<br/>then the Apply tab]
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
| A business process to draw | [BPMN for Mermaid](https://okhp3.github.io/mermaid-diagram-bpmn/), then **Apply** | A process diagram in your theme |
| No diagram at all | **Examples** | A working sample for any supported family |
| A question about a destination | **Reference** | What that destination can and cannot render |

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
3. **Check.** Every preview carries an AA badge. Green means every measured
   label meets WCAG AA contrast. Red means at least one does not.
4. **Export.** Copy **Styled Code**, **Markdown**, or a **Prompt Scaffold** from
   the toolbar, or use the Download menu for eight file formats.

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
settings stay, and your nodes, edges and labels come back exactly as you wrote
them. Two lines can differ:

- The first line may take the name that the destination's Mermaid knows, such as
  `sankey-beta` for `sankey`, or `ishikawa` for `fishbone`.
- The attribution badge adds one faint node to a flowchart. It is off until you
  turn it on.

One consequence is worth knowing. If the code you paste already has hard-coded
`style`, `linkStyle` or `classDef` lines, those lines stay, and Mermaid lets
them win over any theme. A diagram that refuses to change color usually has
some. Remove them in the Code view, or use **Extract** to pull the old theme
block out first.

---

## 5. The legibility check

```mermaid
%%{init: {"theme": "base", "look": "classic", "layout": "dagre", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {"primaryColor": "#111827", "primaryTextColor": "#e5e7eb", "primaryBorderColor": "#c46a2c", "lineColor": "#c46a2c", "secondaryColor": "#181f26", "secondaryTextColor": "#e5e7eb", "secondaryBorderColor": "#c46a2c", "tertiaryColor": "#1c3a34", "tertiaryTextColor": "#e5e7eb", "tertiaryBorderColor": "#c46a2c", "textColor": "#6e7a90", "background": "#111827", "mainBkg": "#111827", "nodeBorder": "#c46a2c", "clusterBkg": "#0d1117", "titleColor": "#c46a2c", "edgeLabelBackground": "#181f26", "nodeTextColor": "#e5e7eb", "fontFamily": "DM Sans, Segoe UI, Roboto, Helvetica Neue, Arial"}}}%%
flowchart LR
  render[Preview renders]
  measure[Every label is measured<br/>against what is painted behind it]
  badge{AA badge}
  done([Readable])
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
- **Outline low-contrast labels** draws a box around each label that fails.
- The **contrast grid** in Compose shows every text color you declared against
  every fill you declared, with a one-step fix for each failure.
- **Simulate color vision** previews the diagram four ways. It is approximate
  and never changes an export.

When you apply a theme, the engine also adjusts colors it derives for specific
diagram families so their labels stay readable. It never rewrites a color you
declared. Method and limits are in [`legibility.md`](legibility.md).

---

## 6. Which export goes where

For a chapter with multiple diagrams, choose [Theme a document](document-themes.md)
in Apply. Choose **Document destination**, check the diagrams and use
**Needs attention** to review uncertain or incompatible blocks. Save Markdown to
publish, the style brief to repeat the settings, or the JSON report to review
the label measurements without sharing the diagram text.

| You want to | Use | Notes |
|---|---|---|
| Paste a styled diagram into a doc or repo | **Styled Code** | Choose the destination first. It sets the directive format. |
| Hand someone a diagram with its palette listed | **Markdown** | Fenced code block plus palette reference |
| Keep an AI assistant on style | **Prompt Scaffold** | Paste it as the first message of the thread |
| Put a picture in a slide or email | `.svg` or `.png` | Rendered by the same preview you saw |
| Move a theme to another browser or person | `.theme.json` | Import it from the theme library |
| Back up every theme | `.bundle.json` | Saved themes only, no diagram text |
| Recolor every Mermaid 13 diagram on a site | `.css` | A page theme, with an optional dark mode |

| Destination | Recommended format | Looks that render |
|---|---|---|
| mermaid.live | YAML frontmatter | Classic, Neo, Hand-Drawn |
| GitHub | YAML frontmatter | Classic, Neo, Hand-Drawn |
| GitLab | `%%{init}%%` directive | Classic. The others are not tested |
| Notion | `%%{init}%%` directive | Classic |
| Obsidian | YAML frontmatter | Classic. The others are not tested |
| Confluence with a Mermaid plugin | `%%{init}%%` directive | Partly Classic |
| Mermaid CLI | `%%{init}%%` directive | Classic, Neo, Hand-Drawn |
| Microsoft Loop and M365 | `%%{init}%%` directive | Classic |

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
    bpmn[BPMN for Mermaid<br/>bpmn-beta plugin and playground]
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
  bpmn -- diagram source --> mtb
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

Each project works alone. Together they take a process from a conversation to
a diagram that reads the same wherever it is shown. More detail is in
[`okhp3-visual-language-stack.md`](okhp3-visual-language-stack.md).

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
