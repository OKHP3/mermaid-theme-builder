# Legibility check and guard

Added in Mermaid Theme Builder 0.13.0 and extended in 0.14.0 and 0.15.0. Reviewed
December 23, 2026 against Mermaid 13.0.0.

Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
Mermaid.ai, or any third-party brand represented by user-entered colors.

A theme that cannot be read is not a theme. This page records what the app
measures, what the theme engine guarantees, and where both stop.

## Document checks in 0.14.0

The [document review](document-themes.md) measures the original and proposed
versions separately. In the default Classic theme, Tree View, Event Modeling,
Cynefin and Railroad initially had 63 of 65 measured labels below AA across
their four registry examples. With Mermaid 13 family variables for the canvas,
labels and derived fills, all 65 cleared their thresholds. The original gallery
study below used a different sample. Unmeasured labels still need review.

## What was wrong

The built-in palettes pick `primaryTextColor` for the node background. The
family overlays then reused that text color on fills it was never chosen for.
Ocean Depth drew dark gray actor labels on a dark blue actor box at 1.38:1.
Mindmaps, timelines, Gantt bars, C4 elements, pie slices, and Git branch labels
had the same problem in several themes. No unit or browser test looked at
rendered colors, so nothing caught it.

The baseline below is a browser measurement of every built-in theme applied to
every gallery example, taken with the 0.12.1 engine and the 0.13.0 measurement
code. A label counts as failing when it is below WCAG 2.x AA: 4.5:1, or 3:1 for
large text.

| Look | Labels measured | Below AA in 0.12.1 | Below AA in 0.13.0 |
|---|---|---|---|
| Classic | 8,436 | 1,135 (13.5%) | 10 |
| Neo | 8,456 | 920 (10.9%) | 10 |

In 0.12.1, 139 of the 434 Classic theme and example combinations had at least
one failing label. The 10 that remain belong to one gallery example,
`flowchart-theme-engine-contextual`, in five light themes. Its own `classDef`
lines hard-code pale label colors for shapes that have no fill. A theme cannot
override colors an author writes into the diagram, and the check reports them.

Version 0.15.0 has examples for five more diagram types. The same 10 labels
remain.

Hand-drawn is not in the table. See the limits below.

## The measured check

Every diagram preview carries a contrast badge, for example `AA 18/18`. Open it
for the color pairings behind the count, an option to outline low-contrast
labels on the diagram, and the color vision simulation.

How it measures, in `src/lib/legibility.ts`:

1. Collect every visible label: SVG `text` elements and text inside
   `foreignObject`.
2. Read the color each label is actually drawn in, including opacity.
3. Find the shapes painted before the label that contain its center point,
   using SVG geometry. Composite their fills in paint order.
4. Compute the WCAG contrast ratio from the two resulting 8-bit colors. The
   ratio shown can be reproduced from the two hex values with any contrast tool.

Two cases need care, and both are handled:

- **Faded groups.** When a label and its shape share an ancestor with
  `opacity`, SVG paints the group at full strength and fades it as one layer.
  The label is resolved the same way, so a readable label inside a faded group
  is not reported as failing.
- **HTML labels.** A label inside `foreignObject` can paint its own CSS
  background. Those backgrounds are composited over the SVG shapes before the
  ratio is computed. Each HTML element is treated as a group, so an ancestor's
  opacity fades the text and the background together. A CSS background image
  or gradient counts as not measured.

The check reads what the renderer drew. It needs no model of Mermaid internals,
so it keeps working when a Mermaid release changes how a variable is used.

Labels with no shape behind them sit on the page. They are measured against the
page that the preview shows: the background the theme declares, a light page, or
a dark page. The details also show the same text on a white page and on a dark
page, because the page your diagram lands on may differ. Unthemed previews start
on the light page.

## The guard in the theme engine

One rule decides what the engine may change:

- **Declared colors belong to the author.** The engine never rewrites a color
  a palette declares. Compose shows a contrast grid for those colors and offers
  a one-step fix for the pairings an author controls directly.
- **Derived colors belong to the engine.** Family-specific variables such as
  `actorTextColor`, `pie3`, or `gitBranchLabel2` are the engine's choice, so
  the engine keeps them readable.

The guard is in `src/lib/family-theming.ts`. It takes its contrast helpers from
`src/lib/contrast.ts` and its series colors from `src/lib/chart-colors.ts`:

| Situation | What the engine does |
|---|---|
| Text on one fill | Uses the palette's own text color when it reaches AA, then the title color, the page color, white, or near-black. |
| Accent text, such as titles and edge labels | Keeps the hue and moves the lightness just far enough. |
| One text color on several fills (quadrants, journey, Gantt states, C4) | Keeps the text color and moves only the fills that cannot carry it. |
| Series, slices, branches, and people | Builds distinct colors that start from the theme's own hues. Each shows on the page, carries its label, and stays apart from the others for red-green color blindness. |
| A fill that Mermaid draws in a second tint (timeline) | Solves the label for both tints. |
| Names drawn in a box and on the page (sequence actors, states) | Uses the first fill whose text also reads on the page. |
| Node text that cannot be read on the page | Writes node text and page text in two colors. |
| A centered pie legend | Uses the slice text color on a full pie. Mermaid before 11.16 writes the legend beside the pie, so code for any version tints the slices until one ink reads on both. A named host whose version is unknown keeps the page color in its code, while the preview uses the ink for the bundled version. A donut keeps the page color too, because the legend starts in the hole. |
| A sequence `rect` with no color | Sets a fill that message text can be read on. |
| Diagrams inside a flowchart, swimlane or state node | Adds the colors of each inner type. They share one set of theme variables, so where two types use a name differently, the treemap's palest set wins. |
| The type name on a folded diagram block | Uses the page's text color instead of a faint line color. |
| Gantt tasks with a `click` line | Mermaid writes their names in dark blue. Bars of the same kind turn pale enough to carry it. |
| A C4 shape whose fill the author chose | Offers Mermaid a dark and a light ink. |
| Gantt section rows, drawn at 20% opacity | Leaves out a row color that would hide the title. |

A color that already passes stays as it is.

Before 0.13.0, Mermaid 13 mindmaps and treemaps rotated the primary hue. They now
take their colors from the palette. Packet and Venn diagrams have overlays so
that their labels follow dark themes.

### Pages of unknown color

Code for a named host, such as GitHub, can land on a light or a dark page. No
single color reaches 4.5:1 on both. Text outside shapes then takes a mid-tone of
its own hue, which reaches 4.3:1 on white and on `#0d1117`.

Text inside shapes still reaches AA, except where a type has one color for both
places: journeys, use cases, active and done Gantt tasks, and sequence diagrams
with a figure. Their shapes turn pale or dark enough to carry the mid-tone at
about 4:1.

If you know the page, keep the generic destination, and the export uses the
theme's own colors.

### Built-in theme change

Glee-fully's title color moved from `#d94f63` to `#d02d44`. The brand coral is
3.78:1 on the theme's cream page, below AA for title and edge-label text. The
new value is the same hue, darker, at 4.61:1 or better on the page, group, and
node backgrounds. Coral `#d94f63` remains the theme's border and line color.

## Color vision simulation

The contrast details include a simulation selector: protanopia, deuteranopia,
tritanopia, and no color. Each is an SVG color matrix applied to the preview as
a CSS filter. The three dichromacy matrices are the full-severity values from
Machado, Oliveira, and Fernandes (2009), in linear RGB.

The selection applies to every preview and lasts until the page reloads. It is
never stored and never applied to copied code or downloads.

## Check a change on real diagrams

The examples here are few and tidy. `pnpm check:real-diagrams` uses about 4,500
diagrams from Mermaid's own test fixtures and documentation, themes each one with
the old and the new engine, and draws only those whose code changed. It lists the
diagrams that got worse: one that no longer draws, lost a label, or has a label below
the contrast target that read better before.

| To check | Run |
| --- | --- |
| A change to the theme engine, against `origin/main` | `node scripts/build-skill-core.mjs`, then `pnpm check:real-diagrams` |
| The same, against another commit, branch or tag | `pnpm check:real-diagrams --against HEAD~1` |
| A Mermaid update | `pnpm check:real-diagrams --mermaid 13.0.0,13.1.0` |
| Your own diagrams | add `--diagrams <folder>` |

The built engine must match `src/lib`, or the check stops. Version 0.15.0 is the oldest
it can compare with, and Mermaid 11 the oldest that draws most of these diagrams.

It measures the version-independent code on the page each theme is made for, in one
light and one dark theme. `--palettes` picks others. It does not test a real host, and
it does not say which version looks better. Two Mermaid versions can split the same
text into a different number of labels, so look at those diagrams before you call
them broken. It needs the network, and the diagrams are never added to this
repository. It is a tool to run by hand, not a required check.

## Limits

- **WCAG 2.x contrast only.** It does not judge font size, line weight, color
  as the only carrier of meaning, or layout.
- **Hand-drawn fills are not measured.** The hand-drawn look replaces solid
  fills with hatch strokes. A label over hatching is counted as not measured,
  never as passing. In the gallery sweep that is 4,942 of 8,456 labels.
- **Gradient, pattern, and image fills are not measured.** Same rule.
- **Local preview only.** The app renders with Mermaid 13. Run
  `pnpm check:older-mermaid` to draw the examples in Mermaid 10, 11, and 12,
  which hard-code more of their colors. A browser measurement of the default
  export found about 4% of labels below AA there.
- **Some types write in one color where a theme needs two.** Ishikawa and use
  case diagrams use one color on nodes and on the page. A theme with dark nodes
  on a light page gets the best compromise there, not AA.
- **Linked Gantt tasks.** On a dark page, pale active or done bars leave their other
  labels at about 4:1. A linked name that does not fit its bar stays dark blue on
  the page, unless the task is done. No theme can change that.
- **C4 fills in the middle.** On a mid-tone fill that the author chose, neither ink
  may reach AA. The lowest of the fills tried was 3.76:1.
- **Diagrams inside a node.** With a title on the outer diagram, code for a named
  host uses the mid-tone for the title and for some inner text. The title is at
  about 4:1, and labels in an embedded journey can fall to 1.7:1. The `?` that Mermaid draws for an unknown architecture icon is 4.42:1 in
  every theme.
- **Point labels on an XY chart line.** They share the line's color, so a label that
  crosses a bar can fail. Mermaid has no separate color for them.
- **Long legend labels in a donut.** A centered legend can run from the hole onto
  the slices. No single color reads on both, so the part on the slices can fail.
- **Some text on a host page keeps its color.** Titles of class, state, and ER
  diagrams share the color of the text in their boxes. Mermaid 10 to 12 also
  write C4 relations in dark gray and packet byte numbers in black, whatever the
  theme says. Check these on a dark page.
- **A simulation is an approximation.** It supports design review. It is not a
  diagnosis and does not replace testing with people.
- **Declared pairings can still fail.** If a palette declares low-contrast node
  text, the engine leaves it. The badge and the Compose grid report it.
- **Large diagrams.** Measurement stops at 600 labels or 5,000 shapes and says so.

## Regression gates

| Gate | Where | What it holds |
|---|---|---|
| Variable-level guard | `src/__tests__/legibilityGuard.test.ts` | Derived pairings reach AA for every built-in theme, for themes whose node text cannot be read on the page, and for 60 generated palettes. Code for a host reads on a light and a dark page. No declared color changes outside that code. |
| Series colors | `src/__tests__/chart-colors.test.ts` | Colors for series are distinct, show on the page, and carry their labels. |
| Declared pairings | `src/__tests__/legibility.test.ts` | Every built-in theme passes its own declared pairings. |
| Rendered sweep | `e2e/legibility.spec.ts` | Every gallery example with every built-in theme, in the production build, has zero labels below AA. The hard-coded example must be flagged instead. |

Run the sweep after any Mermaid upgrade. A release that changes how a theme
variable is consumed shows up there first.

## Known follow-ups

- The headless skill in `skills/okhp3-mermaid-theme-builder/` runs this engine
  since 0.15.0. The copy in the Skillz catalog matched version 0.7.1.
  Mirror the package there again after each change.
- Measuring hatched fills would need pixel sampling of the rendered SVG.
- The check is not yet part of exported artifacts. A contrast summary in the
  theme JSON would let a reviewer see the result without opening the app.
