# Mermaid Capability Registry

Mermaid Theme Builder maintains an explicit capability registry that is separate from the Mermaid npm dependency. This registry records:

- Which diagram types are known by the app
- The stability of each type as of the verified Mermaid version
- How well each diagram responds to `%%{init}%%` theme variables
- Which advanced Mermaid features (classDef, linkStyle, subgraph) are supported

**Registry version:** `13.0.0`, reviewed on December 22, 2026 against the [tagged Mermaid registry](https://github.com/mermaid-js/mermaid/blob/mermaid@13.0.0/packages/mermaid/src/generated/registry.gen.ts). See the [12.3 compatibility review](mermaid-12-3-review.md) and [foundation maintenance](foundation-maintenance.md) for the previous release.
**Registry file:** `src/data/mermaid-capabilities.ts`

The app uses Mermaid as an npm dependency for rendering. It does not auto-detect new diagram types at runtime — the registry is updated manually when Mermaid releases new or promoted diagram types.

---

## Diagram registry

| ID | Display Name | Stability | Style Strategy | classDef | linkStyle | Subgraph |
|---|---|---|---|---|---|---|
| `usecase` | Use Case Diagram | beta | limited | Yes | No | No |
| `flowchart` | Flowchart | stable | **full** | ✅ | ✅ | ✅ |
| `sequenceDiagram` | Sequence Diagram | stable | partial | — | — | — |
| `classDiagram` | Class Diagram | stable | partial | ✅ | — | — |
| `stateDiagram` | State Diagram | stable | partial | ✅ | — | — |
| `erDiagram` | ER Diagram | stable | partial | — | — | — |
| `gantt` | Gantt Chart | stable | limited | — | — | — |
| `pie` | Pie Chart | stable | limited | — | — | — |
| `gitGraph` | Git Graph | stable | limited | — | — | — |
| `mindmap` | Mindmap | stable | limited | — | — | — |
| `timeline` | Timeline | stable | limited | — | — | — |
| `quadrantChart` | Quadrant Chart | stable | partial | — | — | — |
| `journey` | User Journey | stable | limited | — | — | — |
| `requirementDiagram` | Requirement Diagram | stable | partial | — | — | — |
| `c4Diagram` | C4 Diagram | stable | partial | — | — | — |
| `kanban` | Kanban | stable | limited | — | — | — |
| `architectureBeta` | Architecture | beta | limited | — | — | — |
| `block` | Block Diagram | beta | partial | ✅ | — | — |
| `sankey` | Sankey Diagram | beta | limited | — | — | — |
| `xychart` | XY Chart | beta | partial | — | — | — |
| `packet` | Packet Diagram | beta | limited | — | — | — |
| `treemap` | Treemap | experimental | limited | — | — | — |
| `venn` | Venn Diagram | experimental | limited | — | — | — |
| `ishikawa` | Ishikawa (Fishbone) | experimental | limited | — | — | — |
| `wardley` | Wardley Map | beta | limited | No | No | No |
| `treeView` | Tree View | experimental | limited | — | — | — |
| `zenuml` | ZenUML | stable | partial | No | No | No |
| `radar` | Radar Chart | experimental | limited | No | No | No |
| `eventModeling` | Event Modeling | experimental | limited | No | No | No |
| `cynefin` | Cynefin Framework | beta | limited | No | No | No |
| `railroad` | Railroad Diagram | beta | limited | No | No | No |
| `swimlane` | Swimlane Diagram | beta | limited | No | No | No |
| `agentflow` | Agentflow | beta | limited | No | No | No |
| `json` | JSON & YAML | beta | limited | Yes | No | No |
| `info` | Mermaid Version | stable | none | No | No | No |

The app has 35 registry entries. It gives standalone Swimlane its own entry
while Mermaid registers it with the flowchart renderer. JSON and YAML share one
entry and one renderer. Railroad notation variants and C4 variants also share
their respective app entries. The version display has no dedicated theme controls.

Mermaid 13 accepts unqualified declarations for Architecture, Block, Sankey,
XY Chart, Radar, Treemap, Venn, Wardley, Tree View, Cynefin, Railroad, Swimlane,
and Use Case. The app recognizes their legacy `-beta` spellings as well.
Railroad also recognizes `railroad-ebnf`, `railroad-abnf`, `railroad-peg`, and
their `-beta` variants. The short `requirement` and `c4-beta` declarations
resolve to the same app families as their established variants. The registry's
stability labels continue to reflect the app's conservative renderer guidance.

The Mermaid 13 standard package includes native ZenUML rendering. The
previous standalone ZenUML adapter applied to Mermaid 12 and earlier.
See the [Mermaid 13 migration guide](https://mermaid.ai/open-source/config/migration.html).

---

## Style strategy definitions

| Strategy | Meaning |
|---|---|
| **full** | All standard `themeVariables` apply reliably. `%%{init}%%` gives complete visual control. |
| **partial** | Most `themeVariables` apply but some diagram-specific colors are managed internally by Mermaid. |
| **limited** | Background and text colors apply. Most diagram-specific colors are not controlled by `themeVariables`. |
| **none** | `themeVariables` have no meaningful effect on this diagram type. |

---

## Attribution badge support

The optional attribution badge node is only enabled for flowchart diagrams in the current UI. The full badge (with clickable link) is flowchart-only. A text-only styled node fallback is defined in the engine for sequence, state, and class diagrams but is not currently exposed in the UI.

---

## Maintenance checklist

When a new version of Mermaid is released:

1. **Check the Mermaid release notes** at [github.com/mermaid-js/mermaid/releases](https://github.com/mermaid-js/mermaid/releases)

2. **Look for:**
   - New diagram types added (look for new `diagram` registrations)
   - Beta diagrams promoted to stable
   - Experimental diagrams promoted to beta
   - New `themeVariables` added (may improve `styleStrategy` for existing types)
   - Breaking changes to existing diagram keywords

3. **Update `src/data/mermaid-capabilities.ts`:**
   - Add any new `DiagramCapability` entries to `DIAGRAM_CAPABILITIES`
   - Add the new `id` to the `DiagramFamily` union type
   - Update `stability` for any promoted diagram types
   - Update `styleStrategy` if new `themeVariables` improve a diagram's theming
   - Update `MERMAID_VERSION_VERIFIED` to the new version string

4. **Update `package.json`** to bump the `mermaid` version if desired

5. **Test rendering** of newly added or promoted diagram types in the preview pane

6. **Update this file** — add the new diagram type to the table above

7. **If a diagram type is deprecated or removed** in the new Mermaid version, mark it in the registry notes and consider removing it from `DIAGRAM_CAPABILITIES`

### Do NOT:
- Auto-update the Mermaid dependency without reviewing capability changes
- Assume that upgrading Mermaid automatically makes new diagram types available in the app's capability registry
- Remove entries from the registry without confirming they are no longer supported

---

## Adding a new diagram type (example)

```typescript
// In src/data/mermaid-capabilities.ts
{
  id: "newDiagram",         // add to DiagramFamily union type first
  displayName: "New Diagram",
  declarations: /^\s*newDiagram\b/im,
  stability: "beta",
  styleStrategy: "partial",
  supportsClassDef: false,
  supportsLinkStyle: false,
  supportsSubgraphStyle: false,
  notes: "Beta diagram type. Describe what theming applies and what doesn't.",
},
```

Add `"newDiagram"` to the `DiagramFamily` type union **before** adding the capability entry — TypeScript will enforce the type match.

---

## Why a separate registry?

Mermaid's rendering engine is included as an npm dependency. When Mermaid adds a new diagram type, the rendering capability is available immediately after upgrading the dependency. However, the **styling guidance** is not automatic — the app needs to know:

1. Whether the `%%{init}%%` directive works for the new type
2. Which `themeVariables` apply and which do not
3. Whether beta/experimental diagrams are stable enough to expose to users
4. What caveats to show in the UI

The capability registry decouples these concerns. The Mermaid dependency handles rendering; the registry handles what the Theme Builder knows how to style.

## Dependency review: 2026-09-20

Mermaid 11.17.2 retains the existing diagram-family inventory. The 11.17 release changes C4 and class rendering, adds flowchart shapes and ER subgraphs, and improves XY chart legends; the registry continues to describe conservative theme support. Family preview tests cover the existing catalog before release. [Upstream release notes](https://github.com/mermaid-js/mermaid/releases/tag/mermaid@11.17.0).

ZenUML stays pinned at 0.2.3. Version 1 requires Mermaid 12 and a newer browser floor, so it must move with a reviewed Mermaid 12 migration rather than bring a second incompatible renderer into this release. [ZenUML 1 release notes](https://github.com/mermaid-js/mermaid/releases/tag/@mermaid-js%2Fmermaid-zenuml@1.0.0).
