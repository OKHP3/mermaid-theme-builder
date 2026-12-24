# Legibility check and guard

Added in Mermaid Theme Builder 0.13.0, reviewed December 23, 2026 against
Mermaid 13.0.0.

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
background the theme declares. The details also show the same text on a white
page and on a dark page, because the page your diagram lands on may differ.
Unthemed previews use the color painted behind the preview.

## The guard in the theme engine

One rule decides what the engine may change:

- **Declared colors belong to the author.** The engine never rewrites a color
  a palette declares. Compose shows a contrast grid for those colors and offers
  a one-step fix for the pairings an author controls directly.
- **Derived colors belong to the engine.** Family-specific variables such as
  `actorTextColor`, `pie3`, or `gitBranchLabel2` are the engine's choice, so
  the engine keeps them readable.

The guard lives in `src/lib/legible-colors.ts` and is applied in
`src/lib/family-theming.ts`:

| Situation | What the engine does |
|---|---|
| One label color on one fill | Keeps the palette color when it reaches AA. Otherwise moves its lightness to the nearest value that does, keeping hue and saturation. |
| One label color shared by several fills (pie, journey, quadrant points, C4) | Picks the label color the fills can carry with the fewest changes, then shifts only the fills that cannot carry it. |
| A scale slot Mermaid also draws in a lighter tint (timeline, mindmap, treemap) | Solves the label for the slot and its tint. A mid-tone slot that neither black nor white can serve on both shades moves slightly. |
| Sequence actors | Uses the first of primary and node background that lets one label color read on the actor box and on the page, where stick-figure actors are labeled. |
| Gantt section rows | Rows are drawn at 20% opacity. A row that cannot carry the title color shifts slightly. |

A color that has to move goes 0.1 past the threshold, so rounding in a renderer
cannot pull it back under. A color that already passes is left exactly as it is.
The OKHP3 theme, for example, is unchanged in sequence and pie diagrams.

Mermaid 13 mindmaps and treemaps previously rotated the primary hue. They now
take the palette colors through `cScale0` to `cScale11`, the same way timelines
do. Packet and Venn diagrams gained overlays so their labels follow dark themes.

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

## Limits

- **WCAG 2.x contrast only.** It does not judge font size, line weight, color
  as the only carrier of meaning, or layout.
- **Hand-drawn fills are not measured.** The hand-drawn look replaces solid
  fills with hatch strokes. A label over hatching is counted as not measured,
  never as passing. In the gallery sweep that is 4,942 of 8,456 labels.
- **Gradient, pattern, and image fills are not measured.** Same rule.
- **Local preview only.** The app renders with Mermaid 13. Destinations on
  older Mermaid use the legacy variable names, where the same guard is applied
  but cannot be measured here. Check the destination.
- **A simulation is an approximation.** It supports design review. It is not a
  diagnosis and does not replace testing with people.
- **Declared pairings can still fail.** If a palette declares low-contrast node
  text, the engine leaves it. The badge and the Compose grid report it.
- **Large diagrams.** Measurement stops at 600 labels or 5,000 shapes and says so.

## Regression gates

| Gate | Where | What it holds |
|---|---|---|
| Variable-level guard | `src/__tests__/legibilityGuard.test.ts` | Derived pairings reach AA for every built-in theme and for 60 generated palettes. No overlay sets a declared key. |
| Declared pairings | `src/__tests__/legibility.test.ts` | Every built-in theme passes its own declared pairings. |
| Rendered sweep | `e2e/legibility.spec.ts` | Every gallery example with every built-in theme, in the production build, has zero labels below AA. The hard-coded example must be flagged instead. |

Run the sweep after any Mermaid upgrade. A release that changes how a theme
variable is consumed shows up there first.

## Known follow-ups

- The headless skill in `skills/okhp3-mermaid-theme-builder/` keeps its own
  `assets/palettes.json`. It differs from the app on four values: the primary
  text color of Ocean Depth, Forest Sage, and Violet Mist, and the Glee-fully
  title color. The skill does not apply the guard. Reconcile both in a skill
  release, and mirror it to the Skillz catalog.
- Measuring hatched fills would need pixel sampling of the rendered SVG.
- The check is not yet part of exported artifacts. A contrast summary in the
  theme JSON would let a reviewer see the result without opening the app.
