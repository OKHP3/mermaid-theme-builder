# Where theme colors still make labels hard to read

Theme Builder's palettes were applied to 6,432 diagrams found in the reviewed repositories. Most were readable. Two problems came from Theme Builder's own color choices.

**Update, December 30, 2026:** F10 and F11 are fixed in the theme engine. The status table below covers every finding. The rest of this page records the state before the fixes.

This continues the [December 30 gap check](theme-builder-palettes-already-color-native-bpmn-diagrams.md), and the finding numbers follow on from it. The raw counts and the smallest failing diagrams are in [corpus-theme-check.json](corpus-theme-check.json).

## Status on January 1, 2027

Every finding except F17 was checked again against the current code on December 31, 2026. F17 was checked again on January 1, 2027, and so were F21 and the plugin's outlines. Themed code was generated for the same 6,432 diagrams, before and after, in four palettes. It changed for 416 of them, and those were drawn both ways. No diagram stopped drawing.

In code for GitHub on a white page, 19 diagrams have a few more labels just under 4.5:1, at about 4.3:1. That is the price of one color for light and dark pages.

| ID | Status |
|---|---|
| F10, F11 | Fixed in the theme engine |
| F12 | Fixed for names inside a bar. A name beside a short bar keeps Mermaid's dark blue unless the task is done, so it stays hard to read on a dark page |
| F13 | Fixed. Labels in every embedded type reach 4.5:1 on the theme's own page, except the `?` of an unknown architecture icon at 4.42:1. Code for a named host whose outer diagram has a title is the other exception. See [legibility](../legibility.md) |
| F14 | Fixed for the type label. The block's title keeps the node text color, which can fail on a page that isn't the theme's |
| F15 | Open. A line's point label can cross a bar, and no theme variable colors it apart from the line. It affects 4 of the 111 XY charts |
| F16 | Fixed for both fixtures |
| F17 | Still true. Mermaid Live's source on January 1, 2027 registers no BPMN plugin. The live site was not tested |
| F18 | It has happened. From 0.4.0 the plugin's first word is `process-map` |
| F19, F20 | Fixed in `mermaid-diagram-bpmn` |
| F21 | Fixed. Only 3 of the links needed it, two to a missing license file and one to a missing skill. The rest are in archived files or are placeholders in templates |

The December 31 check found one more problem, in the BPMN plugin. In versions 0.2.0 to 0.4.0, the outlines of pools and lanes stayed below 3:1 in Ocean Depth, Forest Sage, Slate Ember and Violet Mist, at 1.48 to 1.57. Version 0.4.1 fixes it: on each palette's own background they now reach at least 3.54:1 in all seven. On a white page, Slate Ember's outlines are still at 2.87. See the [retest](theme-builder-palettes-already-color-native-bpmn-diagrams.md#retest-on-plugin-041).

To repeat this kind of check after a change, run `pnpm check:real-diagrams`. It compares about 4,500 diagrams from Mermaid's own repository before and after. See [legibility](../legibility.md#check-a-change-on-real-diagrams).

## What was run

| Run | Diagrams | Palettes | Themed renders | Labels | Below 4.5:1 |
|---|---:|---:|---:|---:|---:|
| Documentation and examples from Mermaid, First Diagram, Skillz and ZenUML | 1,007 | 7 | 7,035 | 69,510 | 469 |
| Mermaid's test fixtures and Theme Builder's examples | 5,425 | 2 | 9,290 | 102,458 | 1,713 |

Everything was drawn with Mermaid 13.0.0 in headless Chromium and measured with the app's own `measureSvgLegibility`, on each palette's own background. The second run used Ocean Depth and OverKill Hill. In it, 784 fixtures do not parse even without a theme, and most of those are deliberately broken.

Nearly all the failing labels use colors the diagram's author wrote, such as a pale `classDef` fill with no text color on a dark palette. The findings below are the rest.

## Findings

| ID | What happens | Lowest contrast | Where the color comes from |
|---|---|---|---|
| F10 | A sequence `rect` with no color makes message and loop text fail in Slate Ember, OverKill Hill and Glee-fully | 3.20 | Theme Builder never sets `rectBkgColor`, so Mermaid derives it from the tertiary color |
| F11 | A pie chart with `legendPosition: center` has unreadable legend labels in all seven palettes. Without a theme it reads | 1.00 | Theme Builder sets `pieLegendTextColor` to the title color. A centered legend sits on the slices |
| F12 | A Gantt task with a `click` link has a dark blue label on a dark bar. Critical bars fail in every palette | 1.05 | Mermaid fixes linked labels at `#003163`. A theme can change only the bar |
| F13 | Labels in a diagram embedded in a flowchart fail in the light utility palettes | 1.24 | Theme Builder writes colors for the outer diagram type only |
| F14 | The type label on a folded embedded diagram fails. It also fails without a theme, at 2.10 | 1.02 | Mermaid derives the color |
| F15 | Point labels on an XY chart line fail. They also fail without a theme, at 1.44 | 1.17 | Mermaid uses the series color |
| F16 | Two fixtures draw without a theme and are refused with one. One repeats the opening `---` of its front matter. The other is a Wardley map whose trailing space gets trimmed | n/a | Theme Builder's header handling |

## Tested fixes for F10 and F11

Each change was applied to the generated header only, then drawn and measured again.

| Finding | Change | Labels failing before | Labels failing after | Lowest contrast after |
|---|---|---|---|---:|
| F10 | Set `rectBkgColor` to the tertiary color, adjusted until `signalTextColor` reads on it | 3 in each of three palettes | 0 in all seven | 4.50 |
| F11 | Use `pieSectionTextColor` for the legend when it is centered | 4 in each of seven palettes | 0 in all seven | 4.60 |

The fix covers full pies. A donut keeps the title color, because its legend starts in the hole, on the page. A long label can still run onto the slices.

F11 must stay conditional. A legend beside the chart sits on the page and still needs the title color. The code for both is in `src/lib/family-theming.ts`. The headless skill carries the same engine, so a fix needs a skill rebuild, a version bump and the Skillz mirror.

F12 could be eased by lightening the bars when the source has a `click` line. That was not tested.

## Other gaps

| ID | Finding | Owner |
|---|---|---|
| F17 | Mermaid Live's source at the reviewed commit registers no BPMN plugin. It should not draw `bpmn-beta`, so don't send readers there with one. The live site was not tested | Theme Builder documents |
| F18 | The BPMN project plans to give up the `bpmn-beta` keyword if Mermaid ships its own BPMN diagram. Theme Builder support for BPMN should not depend on one plugin owning that word | Theme Builder, if support is added |
| F19 | Three BPMN snippets in the sister repository need plugin 0.3.0: two examples and one skill reference | `mermaid-diagram-bpmn` |
| F20 | `standards/README.md` in the BPMN repository has four broken links. The files are now in `app/standards/` | `mermaid-diagram-bpmn` |
| F21 | Skillz has 171 broken relative Markdown links. Most are in an archived README | `skillz` |

None of the 11 changesets waiting in Mermaid's source at the reviewed commit alters a theme variable that Theme Builder writes.

## What was read, and what was not

- Every text file under 3 MB in the eight repositories, 27,557 files, was scanned by script for secrets, private links, local paths and broken relative links. No live secret was found. Eighteen larger files were skipped.
- Governing documents, planning documents and the source that affects Theme Builder were read. Copied skills, generated code, icons and most test fixtures were scanned or run, not read line by line.
- Diagrams were tested in one browser on a local page. GitHub, Notion and Mermaid Live were not tested.
