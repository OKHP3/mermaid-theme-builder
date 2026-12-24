# Mermaid Theming Reference

How a theme gets into a Mermaid diagram, and what the app writes. Checked against Mermaid 13.0.0 on 2026-12-23.

---

## Where a theme goes

A theme is configuration at the top of the diagram. Mermaid reads it from two places, and the app can write either.

**Init directive.** Works in every version that the app supports.

```
%%{init: {"theme": "base", "fontFamily": "DM Sans, system-ui, sans-serif", "themeVariables": {
  "primaryColor": "#111827",
  "primaryTextColor": "#e5e7eb",
  "lineColor": "#c46a2c"
}}}%%
flowchart LR
  A --> B
```

**YAML front matter.** Needs Mermaid 10.5. The first `---` must be on the first line.

```
---
config:
  theme: base
  fontFamily: "DM Sans, system-ui, sans-serif"
  themeVariables:
    primaryColor: "#111827"
    primaryTextColor: "#e5e7eb"
    lineColor: "#c46a2c"
---
flowchart LR
  A --> B
```

- Quote every hex color in YAML. A bare `#` starts a comment.
- When a diagram has both, the directive wins.
- Use `theme: base`. Versions before 13 change the other themes only in part.
- Put `fontFamily` beside `theme`. Mermaid blanks a theme variable that holds a hyphen or an apostrophe, so `sans-serif` would lose the font there.
- Mermaid 10 needs a font among the `themeVariables` as well, in plain words such as `Arial`. Without it, that version drops the whole theme.
- Mermaid 13 drops a color that it cannot read and keeps its own. It also ignores `themeCSS`.

Which destinations read each form is in [renderer compatibility](renderer-compatibility.md).

---

## What the app writes

| Part | Where it comes from |
|---|---|
| The colors in the palette | `src/lib/palettes.ts`, or your own theme |
| Colors for one diagram type, such as `actorBkg` or `pie1` | `src/lib/family-theming.ts`, worked out from the palette |
| `classDef` lines | The class library, for the types that have classes |
| Your own title, layout and other settings | Kept from the diagram |

Colors for one type are chosen so that text can be read on them. Where color is the only thing that tells items apart, as in pie slices or chart series, `src/lib/chart-colors.ts` also keeps them distinct from each other and from the page.

There are three kinds of code:

| Destination | Works on | What differs |
|---|---|---|
| Mermaid Live | Mermaid 13 | Only what Mermaid 13 reads |
| None (the default) | Mermaid 10 to 13 | Adds the names that only Mermaid 10 to 12 read. Mermaid 13 ignores them |
| Any other | Mermaid 10 to 13 | The same names, and text outside shapes that reads on a light and a dark page |

The last two also set `layout: dagre` for the seven types that Mermaid 12 would lay out in a new way. No other type gets it, because it takes the lanes off a swimlane and flattens a mindmap.

---

## What each color changes

A palette color does not reach every diagram type. **What each color controls**, in the Reference tab, shows which types read each one. It is measured by changing one color at a time and drawing every type again. The results are in `src/data/color-coverage.json`.

`mainBkg` fills the nodes of flowcharts, class diagrams and ER diagrams. `primaryColor` is the first accent, for participants, states and tasks.

Mermaid's own list of variables is in its [theme documentation](https://mermaid.js.org/config/theming.html).

---

## Classes

`classDef` colors single items. The [capability registry](mermaid-capability-registry.md) says which types have classes.

```mermaid
flowchart LR
  A[Start]:::primary --> B{Ready?}:::gate
  classDef primary fill:#111827,stroke:#c46a2c,color:#e5e7eb
  classDef gate fill:#c46a2c,stroke:#c46a2c,color:#0d1117,stroke-width:2px
```

A `style` line colors one item by its ID, which is also how to color a single subgraph:

```mermaid
flowchart TD
  subgraph group [My system]
    A --> B
  end
  style group fill:#111827,stroke:#c46a2c,color:#e6a03c
```

These lines win over the theme, so they stay the same when the theme changes.

---

## Comments and badge

The app can add `%%` comments that name the theme, and a small badge in flowcharts. See [attribution](attribution.md).
