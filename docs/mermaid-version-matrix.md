# Mermaid Version Matrix

Which newer Mermaid features the app offers, and which ones you write yourself. The first Mermaid version of each diagram type is in the [capability registry](mermaid-capability-registry.md).

**The app bundles:** Mermaid 13.0.0
**Last checked:** 2026-12-23
**Reviews:** [Mermaid 13](mermaid-13-review.md), [Mermaid 12.3](mermaid-12-3-review.md), [Mermaid 12.0](mermaid-12-review-2026-10-26.md)

When you apply a theme, the app keeps the settings in your diagram. So a feature marked "Write it yourself" works when you add it to the front matter or an init directive.

---

## Mermaid 13

| Feature | In the app |
|---|---|
| Theme variables for every diagram type | Yes. Each type gets its own colors |
| CSS variables that can recolor a drawn page | Yes. **Page theme** in Compose writes the stylesheet |
| ZenUML without a plugin | Yes |
| Plugins for hand-drawn outlines and ELK layouts | Both are in the preview. Choose the look in the app, and write `layout: elk` yourself |
| JSON and YAML diagrams | Yes. Mermaid still calls them beta |
| Names without `-beta` | Yes. Code for older versions keeps the `-beta` name |
| Neo as `theme: neo` instead of `look: neo` | Yes, in code for Mermaid Live |
| New C4 syntax, `c4-beta` | Recognized and themed. It may still change |
| `themeCSS` and `htmlLabels` removed | Left out of code for Mermaid Live. All other code can still set `htmlLabels` |
| Six Architecture layout settings ignored, such as `randomize` and `nodeSeparation` | Not offered |

## Mermaid 12

| Feature | In the app |
|---|---|
| Use Case and Agentflow diagrams | Yes |

## Mermaid 11.11 to 11.17

| Feature | Since | In the app |
|---|---|---|
| Participant types in sequence diagrams (`boundary`, `control`, `entity`, `database`, `collections`, `queue`) | 11.11 | Themed. Write it yourself |
| Notes in class namespaces | 11.13 | Themed. Write it yourself |
| Nested class namespaces | 11.15 | Themed. Write it yourself |
| `look: neo` and `look: handDrawn` for more types | 11.14 | Yes. Apply says when a type ignores the look |
| `LR` and `TD` in timelines | 11.14 | Themed. Write it yourself |
| Value labels on XY Chart bars (`showDataLabel`) | 11.14 | Themed. Write it yourself |

## Mermaid 11.5

| Feature | In the app |
|---|---|
| Names on flowchart arrows, such as `retry@-->`, and classes for them | Kept. Write it yourself. See [Style one arrow by name](style-files.md#style-one-arrow-by-name) |

---

## How to keep this up to date

After a Mermaid release, read its notes and add the features that change how a diagram looks or how a theme reaches it. New diagram types go in the [capability registry](mermaid-capability-registry.md).
