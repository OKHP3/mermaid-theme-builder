# Mermaid Capability Registry

`src/data/mermaid-capabilities.ts` records what the app knows about each Mermaid diagram type: how to recognize it, which parts take a theme, whether it has classes, which looks change it, and the first Mermaid release that draws it. Detection, warnings, syntax tips, the Reference tab and the skill package read from it.

The registry is updated by hand. A Mermaid upgrade lets the app draw a new type, but the app does not recognize or theme it until it is added here.

**Reviewed against:** Mermaid 13.0.0 on 2026-12-23. See [the Mermaid 13 review](mermaid-13-review.md).

---

## Diagram types

| Type | ID | Since Mermaid | Classes | Looks | What takes the theme |
| --- | --- | --- | --- | --- | --- |
| Flowchart | `flowchart` | 10 or older | Full | Neo, Hand-drawn | Nodes, subgraphs, links and labels take the theme. classDef, style and linkStyle color single items. |
| Sequence Diagram | `sequenceDiagram` | 10 or older | None | Neo | Participants, messages, notes, loops and activations take the theme. |
| Class Diagram | `classDiagram` | 10 or older | Full | Neo, Hand-drawn | Class boxes, text and relationship lines take the theme. classDef colors single classes. |
| State Diagram | `stateDiagram` | 10 or older | Full | Neo, Hand-drawn | States, composite states, notes and transitions take the theme. classDef colors single states. |
| ER Diagram | `erDiagram` | 10 or older | Full | Neo, Hand-drawn | Entities, rows and relationship lines take the theme. classDef colors single entities. |
| User Journey | `journey` | 10 or older | None | None | Sections, tasks, people, faces and text take the theme. Task outlines stay gray. |
| Gantt Chart | `gantt` | 10 or older | None | None | Sections, task bars and the grid take the theme. Critical tasks stay red. |
| Pie Chart | `pie` | 10 or older | None | None | Slices, title and legend take the theme. |
| Quadrant Chart | `quadrantChart` | 10 or older | Limited | None | Quadrants, points and labels take the theme. A point can also set its own color and radius. |
| Requirement Diagram | `requirementDiagram` | 10 or older | Full | Neo, Hand-drawn | Boxes, text and relationship lines take the theme. classDef colors single boxes. |
| Git Graph | `gitGraph` | 10 or older | None | Neo | Branches, commits, tags and labels take the theme. |
| C4 Diagram | `c4Diagram` | 10 or older | None | Hand-drawn | Shapes, borders, boundaries and relations take the theme. Mermaid 10 to 12 write C4 text in fixed white and gray. |
| Mindmap | `mindmap` | 10 or older | None | Neo, Hand-drawn | The root, branches and labels take the theme. |
| Timeline | `timeline` | 10 or older | None | Neo | Periods, events and the axis take the theme. |
| ZenUML | `zenuml` | 13.0.0 | None | None | Participants, messages and fragments take the theme. Built into Mermaid since version 13. Older versions need the host to install a separate plugin. |
| Sankey Diagram | `sankey` | 10.3.0 | None | None | Nodes, links and labels take the theme. A node color set in the diagram wins. On a dark page, Mermaid draws the links darker than the page. |
| XY Chart | `xychart` | 10.6.0 | None | None | Bars, lines, axes and labels take the theme. |
| Block Diagram | `block` | 10.8.0 | Full | Neo, Hand-drawn | Blocks, borders and text take the theme. classDef colors single blocks. |
| Packet Diagram | `packet` | 11.0.0 | None | None | Blocks, borders and labels take the theme in Mermaid 13. Older versions do not accept packet colors from a diagram. |
| Kanban | `kanban` | 11.4.0 | None | Hand-drawn | Columns, cards and labels take the theme. |
| Architecture | `architectureBeta` | 11.1.0 | None | None | Groups, lines and labels take the theme. Service icons keep their own colors. |
| Radar Chart | `radar` | 11.6.0 | None | None | Curves, axes and labels take the theme. |
| Treemap | `treemap` | 11.8.0 | Full | None | Sections, leaves and labels take the theme. classDef colors single sections and leaves. |
| Venn Diagram | `venn` | 11.13.0 | None | Hand-drawn | Sets and labels take the theme. A style line colors a single set or union. |
| Ishikawa (Fishbone) | `ishikawa` | 11.13.0 | None | Hand-drawn | The spine, causes and labels take the theme. |
| Wardley Map | `wardley` | 11.14.0 | None | None | The map, components, links and labels take the theme. |
| Tree View | `treeView` | 11.14.0 | None | None | Labels, lines and highlighted rows take the theme. |
| Event Modeling | `eventModeling` | 11.15.0 | None | Hand-drawn | Lanes, boxes, arrows and labels take the theme. |
| Cynefin Framework | `cynefin` | 11.16.0 | None | None | Domains, boundaries and labels take the theme. |
| Railroad Diagram | `railroad` | 11.16.0 | None | None | Terminals, rules, lines and labels take the theme. |
| Swimlane Diagram | `swimlane` | 11.16.0 | Full | Neo, Hand-drawn | Lanes, nodes and links take the theme. classDef, style and linkStyle color single items. |
| Use Case Diagram | `usecase` | 12.0.0 | Limited | Neo, Hand-drawn | Actors, use cases, boundaries and relations take the theme. classDef colors single actors and use cases. |
| Agentflow | `agentflow` | 12.0.0 | Full | Neo, Hand-drawn | Containers, nodes and links take the theme. classDef colors single nodes. |
| JSON & YAML | `json` | 13.0.0 | Full | Neo, Hand-drawn | Boxes, keys, values and links take the theme. JSON and YAML share a renderer. classDef lines go below the data. |
| Mermaid Version | `info` | 10 or older | None | None | Shows the Mermaid version of the page that draws it. There is nothing to theme. |

A test, `src/__tests__/doc-tables.test.ts`, keeps this table equal to the registry.

- **Since Mermaid** is the first release that draws the type. It was measured by drawing one sample in every minor release from 10.2 to 13.0.
- **Classes:** Full means that every class in the theme's class library works. Limited means that classes work, but not every name or property in the library.
- **Looks** lists what changes the drawing besides Classic. Mermaid ignores the other looks for that type.
- JSON and YAML are the only types that Mermaid 13 still calls beta. It also has a second C4 syntax, `c4-beta`, that may still change.

The app has 35 entries. Swimlane has its own, although Mermaid draws it with the flowchart renderer. JSON and YAML share one, and so do the four Railroad notations and all C4 variants.

---

## Names that changed

Sankey, XY Chart, Block, Packet, Architecture, Radar, Venn, Wardley, Tree View, Cynefin, Railroad, Swimlane, Use Case and Agentflow first had a `-beta` name, such as `sankey-beta`. The plain name works from Mermaid 11.9 for Packet, 11.10 for Sankey, XY Chart and Block, 12.4 for Agentflow, and 13.0 for the rest.

The app reads both names. Code for a named destination carries the `-beta` name, because every version since draws it (`declareForOlderMermaid` in `src/lib/detector.ts`). Code for Mermaid 13 keeps the name you wrote.

---

## When Mermaid releases a new version

1. Read the [release notes](https://github.com/mermaid-js/mermaid/releases). Look for new types, types that left beta, new theme variables, and names that changed.
2. Upgrade the `mermaid` package and run the unit tests. `registry.test.ts` draws every type in Mermaid and fails when a look, a class or a beta label no longer matches the registry.
3. Update the entries, then set `MERMAID_VERSION_VERIFIED` to the new version.
4. Update the table above. `doc-tables.test.ts` prints the rows it expects.
5. Do not remove an entry until you have checked that Mermaid no longer draws the type.

### Adding a type

Add the ID to the `DiagramFamily` type, then add the entry. TypeScript lists the fields that are missing.

```typescript
{
  id: "newDiagram",
  displayName: "New Diagram",
  declarations: /^\s*newDiagram(?=\s|;|$)/im,
  stability: "beta",
  classDef: "none",
  notes: "What takes the theme, and what does not.",
  supportStatus: "native",
  themeConfidence: "medium",
  notationCompliance: "mermaid-native",
  description: "What the diagram shows.",
  bestUsedFor: "When to pick it.",
  warning: null,
  exampleFile: "new-diagram-topic.mmd",
  examplePending: false,
  minMermaidVersion: "13.1.0",
  supportedLooks: ["classic"],
}
```

A new type also needs its colors in `src/lib/family-theming.ts`, a sample in `src/data/syntax-guides.ts`, and an example in `src/data/example-library.ts`. The tests fail until all three exist.
