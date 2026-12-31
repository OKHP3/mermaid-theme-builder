// Reviewed against the 13.0.0 first-party registry on 2026-12-22.
export const MERMAID_VERSION_VERIFIED = "13.0.0";

export type DiagramFamily =
  | "flowchart"
  | "sequenceDiagram"
  | "classDiagram"
  | "stateDiagram"
  | "erDiagram"
  | "gantt"
  | "pie"
  | "gitGraph"
  | "mindmap"
  | "timeline"
  | "quadrantChart"
  | "journey"
  | "requirementDiagram"
  | "c4Diagram"
  | "architectureBeta"
  | "block"
  | "sankey"
  | "xychart"
  | "packet"
  | "kanban"
  | "treemap"
  | "venn"
  | "ishikawa"
  | "wardley"
  | "treeView"
  | "eventModeling"
  | "cynefin"
  | "railroad"
  | "swimlane"
  | "zenuml"
  | "radar"
  | "usecase"
  | "agentflow"
  | "json"
  | "info"
  | "unknown";

/** Beta: Mermaid may still change the syntax in a way that breaks a diagram. */
export type DiagramStability = "stable" | "beta";
/**
 * Full: takes the theme's class library as it is. Limited: takes classes, but not every name or
 * property in the library. None: has no classes.
 */
export type ClassDefSupport = "full" | "limited" | "none";

export type SupportStatus = "native";
/** High: fills, text and lines follow the theme. Medium: a main part keeps Mermaid's own colors. */
export type ThemeConfidence = "high" | "medium" | "not-applicable";
export type NotationCompliance =
  "mermaid-native" | "approximation-only" | "not-supported" | "external-tool-recommended";

export interface DiagramCapability {
  id: DiagramFamily;
  displayName: string;
  declarations: RegExp;
  stability: DiagramStability;
  classDef: ClassDefSupport;
  /** What takes the theme, and what does not. */
  notes: string;
  supportStatus: SupportStatus;
  themeConfidence: ThemeConfidence;
  notationCompliance: NotationCompliance;
  description: string;
  bestUsedFor: string;
  warning: string | null;
  exampleFile: string | null;
  examplePending: boolean;
  /**
   * The first Mermaid release that draws the type, by the name `declareForOlderMermaid` writes.
   * Measured by drawing one sample in every minor release from 10.2 to 13.0.
   */
  minMermaidVersion?: string;
  /** Set when an older Mermaid draws the type but takes no colors for it from a diagram. */
  themeNeedsMermaid?: string;
  /** The looks that change how Mermaid 13 draws this type. A test measures them. */
  supportedLooks: ("classic" | "neo" | "handDrawn")[];
  /** Whether the `htmlLabels` root config key is meaningful for this family. */
  htmlLabelsSupported?: boolean;
}

export const DIAGRAM_CAPABILITIES: DiagramCapability[] = [
  {
    id: "flowchart",
    displayName: "Flowchart",
    declarations: /^\s*(?:flowchart(?:-elk)?|graph)(?=\s|;|$)/im,
    stability: "stable",
    classDef: "full",
    notes:
      "Nodes, subgraphs, links and labels take the theme. classDef, style and linkStyle color single items.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "General-purpose directed graph with nodes, edges, subgraphs, and rich styling. The best-supported Mermaid diagram family for full theme control.",
    bestUsedFor:
      "Process flows, decision trees, system architecture, data pipelines, workflow diagrams.",
    warning: null,
    exampleFile: "flowchart-overkill-operating-system.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
    htmlLabelsSupported: true,
  },
  {
    id: "sequenceDiagram",
    displayName: "Sequence Diagram",
    declarations: /^\s*sequenceDiagram\b/im,
    stability: "stable",
    classDef: "none",
    notes: "Participants, messages, notes, loops and activations take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "UML-style sequence diagrams showing interactions between participants over time, including loops, alt blocks, and activation boxes.",
    bestUsedFor:
      "API call flows, system interactions, protocol documentation, user story sequence analysis.",
    warning: null,
    exampleFile: "sequence-council-to-prototype.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo"],
  },
  {
    id: "classDiagram",
    displayName: "Class Diagram",
    declarations: /^\s*classDiagram\b/im,
    stability: "stable",
    classDef: "full",
    notes:
      "Class boxes, text and relationship lines take the theme. classDef colors single classes.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "UML class diagrams showing entities, attributes, methods, and relationships (inheritance, composition, aggregation).",
    bestUsedFor: "Domain modeling, data models, OOP design, software architecture documentation.",
    warning: null,
    exampleFile: "class-domain-model.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "stateDiagram",
    displayName: "State Diagram",
    declarations: /^\s*stateDiagram(-v2)?\b/im,
    stability: "stable",
    classDef: "full",
    notes:
      "States, composite states, notes and transitions take the theme. classDef colors single states.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "UML state diagrams showing states, transitions, forks, joins, and composite states for modeling lifecycle behavior.",
    bestUsedFor:
      "Application state machines, UI flow modeling, lifecycle documentation, auth/session flows.",
    warning: null,
    exampleFile: "state-theme-lifecycle.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "erDiagram",
    displayName: "ER Diagram",
    declarations: /^\s*erDiagram\b/im,
    stability: "stable",
    classDef: "full",
    notes: "Entities, rows and relationship lines take the theme. classDef colors single entities.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Entity-relationship diagrams showing database tables, attributes, and relationship cardinalities (one-to-many, many-to-many).",
    bestUsedFor: "Database schema design, data modeling, API data contract documentation.",
    warning: null,
    exampleFile: "er-theme-registry.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "journey",
    displayName: "User Journey",
    declarations: /^\s*journey\s*$/im,
    stability: "stable",
    classDef: "none",
    notes: "Sections, tasks, people, faces and text take the theme. Task outlines stay gray.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "User journey maps showing steps, actors, and satisfaction scores across phases of a user experience.",
    bestUsedFor:
      "UX research documentation, product experience mapping, customer journey analysis.",
    warning: null,
    exampleFile: "journey-idea-to-shipped-tool.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "gantt",
    displayName: "Gantt Chart",
    declarations: /^\s*gantt\s*$/im,
    stability: "stable",
    classDef: "none",
    notes: "Sections, task bars and the grid take the theme. Critical tasks stay red.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Project timeline charts showing tasks, durations, dependencies, and milestones across a time axis.",
    bestUsedFor: "Project planning, roadmap visualization, sprint scheduling, release tracking.",
    warning: null,
    exampleFile: "gantt-mermaid-theme-builder-roadmap.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "pie",
    displayName: "Pie Chart",
    declarations: /^\s*pie\s*(?:showData\b|title\b|\s*$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Slices, title and legend take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Simple proportional pie/donut charts showing categorical distribution with labeled slices.",
    bestUsedFor:
      "Effort allocation, budget breakdowns, categorical composition, quick data snapshots.",
    warning: null,
    exampleFile: "pie-effort-allocation.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "quadrantChart",
    displayName: "Quadrant Chart",
    declarations: /^\s*quadrantChart\b/im,
    stability: "stable",
    classDef: "limited",
    notes:
      "Quadrants, points and labels take the theme. A point can also set its own color and radius.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "2×2 matrix charts for plotting items by two axes — ideal for prioritization, risk analysis, and strategic mapping.",
    bestUsedFor:
      "Opportunity mapping, priority matrices, effort-vs-impact analysis, competitive positioning.",
    warning: null,
    exampleFile: "quadrant-opportunity.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "requirementDiagram",
    displayName: "Requirement Diagram",
    declarations: /^\s*requirement(?:Diagram)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "full",
    notes: "Boxes, text and relationship lines take the theme. classDef colors single boxes.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "SysML-inspired requirement diagrams showing requirements, test cases, and verification relationships.",
    bestUsedFor:
      "Product requirements documentation, compliance traceability, system specification.",
    warning: null,
    exampleFile: "requirement-scope-firewall.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "gitGraph",
    displayName: "Git Graph",
    declarations: /^\s*gitGraph\b/im,
    stability: "stable",
    classDef: "none",
    notes: "Branches, commits, tags and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Git branch and commit history visualization showing merges, branches, and cherry-picks.",
    bestUsedFor: "Branching strategy documentation, repo evolution storytelling, release history.",
    warning: null,
    exampleFile: "gitgraph-repo-evolution.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo"],
  },
  {
    id: "c4Diagram",
    displayName: "C4 Diagram",
    declarations: /^\s*c4(?:Context|Container|Component|Dynamic|Deployment|-beta)(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes:
      "Shapes, borders, boundaries and relations take the theme. Mermaid 10 to 12 write C4 text in fixed white and gray.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "C4 model diagrams for software architecture: Context, Container, Component, and Deployment views.",
    bestUsedFor:
      "Software architecture documentation, system context mapping, microservice topology.",
    warning: null,
    exampleFile: "basic-c4.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "handDrawn"],
  },
  {
    id: "mindmap",
    displayName: "Mindmap",
    declarations: /^\s*mindmap\b/im,
    stability: "stable",
    classDef: "none",
    notes: "The root, branches and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Hierarchical mind maps with a root node and branching child/leaf nodes for ideation and knowledge structuring.",
    bestUsedFor:
      "Brainstorming, knowledge mapping, topic decomposition, learning outlines, project scoping.",
    warning: null,
    exampleFile: "mindmap-overkill-hill-system.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "timeline",
    displayName: "Timeline",
    declarations: /^\s*timeline\b/im,
    stability: "stable",
    classDef: "none",
    notes: "Periods, events and the axis take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Chronological event timelines organized in sections with labeled events along a time axis.",
    bestUsedFor: "Project history, product evolution, release notes storytelling, event timelines.",
    warning: null,
    exampleFile: "timeline-overkill-theme-builder-history.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "zenuml",
    displayName: "ZenUML",
    declarations: /^\s*zenuml\b/im,
    stability: "stable",
    classDef: "none",
    notes:
      "Participants, messages and fragments take the theme. Built into Mermaid since version 13. Older versions need the host to install a separate plugin.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "ZenUML is a code-first DSL for sequence diagrams embedded in Mermaid, allowing programmatic control over interaction flows.",
    bestUsedFor:
      "Developer-centric sequence docs, API choreography, code-driven interaction modeling.",
    warning: null,
    exampleFile: "zenuml-council-prototype-flow.mmd",
    examplePending: false,
    minMermaidVersion: "13.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "sankey",
    displayName: "Sankey Diagram",
    declarations: /^\s*sankey(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes:
      "Nodes, links and labels take the theme. A node color set in the diagram wins. On a dark page, Mermaid draws the links darker than the page.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Flow diagrams showing proportional transfer of quantities between source and target nodes.",
    bestUsedFor:
      "Resource flow visualization, effort-to-output mapping, budget allocation analysis.",
    warning: null,
    exampleFile: "sankey-effort-to-output.mmd",
    examplePending: false,
    minMermaidVersion: "10.3.0",
    supportedLooks: ["classic"],
  },
  {
    id: "xychart",
    displayName: "XY Chart",
    declarations: /^\s*xychart(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Bars, lines, axes and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description: "Bar and line charts with labeled axes for visualizing quantitative data series.",
    bestUsedFor: "Metric dashboards, velocity tracking, performance comparisons, trend charts.",
    warning: null,
    exampleFile: "basic-xy.mmd",
    examplePending: false,
    minMermaidVersion: "10.6.0",
    supportedLooks: ["classic"],
  },
  {
    id: "block",
    displayName: "Block Diagram",
    declarations: /^\s*block(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "full",
    notes: "Blocks, borders and text take the theme. classDef colors single blocks.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Grid-based block diagrams for UI wireframes, system module layouts, and spatial component arrangements.",
    bestUsedFor: "UI layout wireframes, product module maps, spatial system diagrams.",
    warning: null,
    exampleFile: "basic-block.mmd",
    examplePending: false,
    minMermaidVersion: "10.8.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "packet",
    displayName: "Packet Diagram",
    declarations: /^\s*packet(-beta)?\b/im,
    stability: "stable",
    classDef: "none",
    notes:
      "Blocks, borders and labels take the theme in Mermaid 13. Older versions do not accept packet colors from a diagram.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Network packet diagrams showing protocol header fields and their bit/byte layouts.",
    bestUsedFor:
      "Network protocol documentation, data packet structure visualization, payload mapping.",
    warning: null,
    exampleFile: "basic-packet.mmd",
    examplePending: false,
    minMermaidVersion: "11.0.0",
    themeNeedsMermaid: "13.0.0",
    supportedLooks: ["classic"],
  },
  {
    id: "kanban",
    displayName: "Kanban",
    declarations: /^\s*kanban\b/im,
    stability: "stable",
    classDef: "none",
    notes: "Columns, cards and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Kanban boards with columns and cards for visualizing work-in-progress across workflow stages.",
    bestUsedFor: "Sprint boards, backlog visualization, WIP tracking, task status boards.",
    warning: null,
    exampleFile: "basic-kanban.mmd",
    examplePending: false,
    minMermaidVersion: "11.4.0",
    supportedLooks: ["classic", "handDrawn"],
  },
  {
    id: "architectureBeta",
    displayName: "Architecture",
    declarations: /^\s*architecture(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Groups, lines and labels take the theme. Service icons keep their own colors.",
    supportStatus: "native",
    themeConfidence: "medium",
    notationCompliance: "mermaid-native",
    description:
      "Cloud-style architecture diagrams with service icons, groups, and directional edges.",
    bestUsedFor: "Infrastructure topology, cloud architecture docs, service mesh visualization.",
    warning: null,
    exampleFile: "basic-architecture.mmd",
    examplePending: false,
    minMermaidVersion: "11.1.0",
    supportedLooks: ["classic"],
  },
  {
    id: "radar",
    displayName: "Radar Chart",
    declarations: /^\s*radar(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Curves, axes and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Spider/radar charts for multi-dimensional comparison of values across named axes.",
    bestUsedFor:
      "Skill assessment, product maturity scoring, multi-criteria analysis, team capability mapping.",
    warning: null,
    exampleFile: "basic-radar.mmd",
    examplePending: false,
    minMermaidVersion: "11.6.0",
    supportedLooks: ["classic"],
  },
  {
    id: "treemap",
    displayName: "Treemap",
    declarations: /^\s*treemap(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "full",
    notes:
      "Sections, leaves and labels take the theme. classDef colors single sections and leaves.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description: "Hierarchical area charts where nested rectangles represent proportional values.",
    bestUsedFor:
      "Project value breakdown, budget visualization, code size analysis, portfolio maps.",
    warning: null,
    exampleFile: "treemap-project-value.mmd",
    examplePending: false,
    minMermaidVersion: "11.8.0",
    supportedLooks: ["classic"],
  },
  {
    id: "venn",
    displayName: "Venn Diagram",
    declarations: /^\s*venn(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Sets and labels take the theme. A style line colors a single set or union.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description: "Overlapping circle diagrams showing set relationships and intersections.",
    bestUsedFor: "Concept overlap analysis, feature comparison, skill set mapping, taxonomy.",
    warning: null,
    exampleFile: "venn-measure-document-diagram.mmd",
    examplePending: false,
    minMermaidVersion: "11.13.0",
    supportedLooks: ["classic", "handDrawn"],
  },
  {
    id: "ishikawa",
    displayName: "Ishikawa (Fishbone)",
    declarations: /^\s*(?:ishikawa(?:-beta)?|fishbone)\b/im,
    stability: "stable",
    classDef: "none",
    notes: "The spine, causes and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Cause-and-effect fishbone diagrams showing contributing factors to a root problem or effect.",
    bestUsedFor:
      "Root cause analysis, quality control, incident post-mortems, engineering failure modes.",
    warning: null,
    exampleFile: "ishikawa-premature-rendering-root-cause.mmd",
    examplePending: false,
    minMermaidVersion: "11.13.0",
    supportedLooks: ["classic", "handDrawn"],
  },
  {
    id: "wardley",
    displayName: "Wardley Map",
    declarations: /^\s*wardley(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "The map, components, links and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Strategic mapping of components on visibility vs. evolution axes for competitive landscape analysis.",
    bestUsedFor: "Strategic positioning, technology evolution planning, build-vs-buy decisions.",
    warning: null,
    exampleFile: "wardley-basic.mmd",
    examplePending: false,
    minMermaidVersion: "11.14.0",
    supportedLooks: ["classic"],
  },
  {
    id: "treeView",
    displayName: "Tree View",
    declarations: /^\s*treeView(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Labels, lines and highlighted rows take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Hierarchical tree/directory view for representing nested structures such as file trees or taxonomies.",
    bestUsedFor:
      "File structure docs, taxonomy display, org chart approximation, content hierarchy.",
    warning: null,
    exampleFile: "treeview-example-index.mmd",
    examplePending: false,
    minMermaidVersion: "11.14.0",
    supportedLooks: ["classic"],
  },
  {
    id: "eventModeling",
    displayName: "Event Modeling",
    declarations: /^\s*eventmodeling\b/im,
    stability: "stable",
    classDef: "none",
    notes: "Lanes, boxes, arrows and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Event Modeling notation showing commands, domain events, read models, and aggregates for event-driven system design and CQRS/ES architecture documentation.",
    bestUsedFor:
      "Event-driven architecture documentation, event storming output, CQRS/event sourcing system design, DDD aggregate modeling.",
    warning: null,
    exampleFile: "eventmodeling-basic.mmd",
    examplePending: false,
    minMermaidVersion: "11.15.0",
    supportedLooks: ["classic", "handDrawn"],
  },
  {
    id: "cynefin",
    displayName: "Cynefin Framework",
    declarations: /^\s*cynefin(?:-beta)?(?=\s|:|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Domains, boundaries and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Cynefin framework diagram for mapping situations across clear, complicated, complex, chaotic, and disorder domains.",
    bestUsedFor:
      "Sense-making workshops, decision context mapping, organizational complexity analysis.",
    warning: null,
    exampleFile: "cynefin-diagram-decisions.mmd",
    examplePending: false,
    minMermaidVersion: "11.16.0",
    supportedLooks: ["classic"],
  },
  {
    id: "railroad",
    displayName: "Railroad Diagram",
    declarations: /^\s*railroad(?:-(?:ebnf|abnf|peg))?(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Terminals, rules, lines and labels take the theme.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Railroad syntax diagram for documenting valid token sequences and grammar alternatives.",
    bestUsedFor:
      "Language syntax references, parser documentation, command and configuration grammar.",
    warning: null,
    exampleFile: "railroad-hex-color.mmd",
    examplePending: false,
    minMermaidVersion: "11.16.0",
    supportedLooks: ["classic"],
  },
  {
    id: "swimlane",
    displayName: "Swimlane Diagram",
    declarations: /^\s*swimlane(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "full",
    notes:
      "Lanes, nodes and links take the theme. classDef, style and linkStyle color single items.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description:
      "Swimlane diagram for showing responsibilities and handoffs across people, teams, or systems.",
    bestUsedFor:
      "Cross-functional workflows, ownership mapping, service handoffs, and process responsibility analysis.",
    warning: null,
    exampleFile: "swimlane-theme-review.mmd",
    examplePending: false,
    minMermaidVersion: "11.16.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "usecase",
    displayName: "Use Case Diagram",
    declarations: /^\s*usecase(?:-beta)?(?=\s|$)/im,
    stability: "stable",
    classDef: "limited",
    notes:
      "Actors, use cases, boundaries and relations take the theme. classDef colors single actors and use cases.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description: "Actors, use cases, and system boundaries for describing system interactions.",
    bestUsedFor: "System scope and actor interactions.",
    warning: null,
    exampleFile: "usecase-theme-builder.mmd",
    examplePending: false,
    minMermaidVersion: "12.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "agentflow",
    displayName: "Agentflow",
    declarations: /^\s*agentflow(?:-beta)?(?=\s|;|$)/im,
    stability: "stable",
    classDef: "full",
    notes: "Containers, nodes and links take the theme. classDef colors single nodes.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description: "Shows agents, tasks, and how control and data pass between them.",
    bestUsedFor: "Documenting agent workflows and review steps.",
    warning: null,
    exampleFile: "agentflow-review.mmd",
    examplePending: false,
    minMermaidVersion: "12.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "json",
    displayName: "JSON & YAML",
    declarations: /^\s*(?:json|yaml)(?:-beta)?(?=\s|$)/im,
    stability: "beta",
    classDef: "full",
    notes:
      "Boxes, keys, values and links take the theme. JSON and YAML share a renderer. classDef lines go below the data.",
    supportStatus: "native",
    themeConfidence: "high",
    notationCompliance: "mermaid-native",
    description: "Shows keys, values, arrays, and nested records as linked cards.",
    bestUsedFor: "Explaining API payloads and configuration files.",
    warning:
      "JSON and YAML diagrams are in beta and need Mermaid 13. Check the result in your destination before you publish.",
    exampleFile: "json-service-manifest.mmd",
    examplePending: false,
    minMermaidVersion: "13.0.0",
    supportedLooks: ["classic", "neo", "handDrawn"],
  },
  {
    id: "info",
    displayName: "Mermaid Version",
    declarations: /^\s*info(?=\s|$)/im,
    stability: "stable",
    classDef: "none",
    notes: "Shows the Mermaid version of the page that draws it. There is nothing to theme.",
    supportStatus: "native",
    themeConfidence: "not-applicable",
    notationCompliance: "mermaid-native",
    description: "Displays the Mermaid version used by the renderer.",
    bestUsedFor: "Identifying the Mermaid version in a viewing environment.",
    warning: null,
    exampleFile: "info-mermaid-version.mmd",
    examplePending: false,
    minMermaidVersion: "10.0.0",
    supportedLooks: ["classic"],
  },
];

export function getCapabilityById(id: DiagramFamily): DiagramCapability | null {
  return DIAGRAM_CAPABILITIES.find((c) => c.id === id) ?? null;
}

export type GapSupportStatus = "emulatable" | "gap" | "external";

export interface GapEntry {
  id: string;
  displayName: string;
  supportStatus: GapSupportStatus;
  themeConfidence: ThemeConfidence;
  notationCompliance: NotationCompliance;
  description: string;
  bestUsedFor: string;
  warning: string;
  approximatedBy: DiagramFamily | null;
  exampleFile: null;
  examplePending: boolean;
  /** Where to go instead, shown as a link under the warning. */
  link?: { label: string; url: string };
}

export const CAPABILITY_GAPS: GapEntry[] = [
  {
    id: "bpmn",
    displayName: "BPMN 2.0",
    supportStatus: "gap",
    themeConfidence: "not-applicable",
    notationCompliance: "not-supported",
    description:
      "Business Process Model and Notation 2.0 — an OMG standard for formal process modeling with swim lanes, gateways, events, and tasks.",
    bestUsedFor:
      "Formal business process documentation, ISO/IEC compliance workflows, enterprise BPM tooling.",
    warning:
      "Mermaid 12.3 adds BPMN element shapes within flowcharts, not BPMN 2.0 semantics or interchange. BPMN for Mermaid, a sister plugin, draws BPMN-style `process-map` diagrams from text in a host that registers it. Theme Builder leaves those diagrams as they are. For formal compliance, use a dedicated BPMN tool such as Camunda Modeler or bpmn.io.",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
    link: { label: "BPMN for Mermaid", url: "https://okhp3.github.io/mermaid-diagram-bpmn/" },
  },
  {
    id: "archimate",
    displayName: "ArchiMate",
    supportStatus: "external",
    themeConfidence: "not-applicable",
    notationCompliance: "external-tool-recommended",
    description:
      "Open Group enterprise architecture modeling language covering business, application, and technology layers.",
    bestUsedFor:
      "Enterprise architecture documentation, TOGAF compliance, EA governance frameworks.",
    warning:
      "ArchiMate notation is not supported in Mermaid. Use Archi, Sparx EA, or other ArchiMate-certified tools. Flowcharts can approximate high-level EA narratives only.",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "sysml",
    displayName: "SysML",
    supportStatus: "external",
    themeConfidence: "not-applicable",
    notationCompliance: "external-tool-recommended",
    description:
      "Systems Modeling Language — a UML profile for systems engineering covering structure, behavior, requirements, and parametrics.",
    bestUsedFor:
      "Systems engineering documentation, hardware-software integration, requirements traceability.",
    warning:
      "SysML notation is not supported in Mermaid. Use Cameo Systems Modeler, MagicDraw, or other SysML tools. Mermaid's requirementDiagram approximates requirements views only.",
    approximatedBy: "requirementDiagram",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "value-stream-map",
    displayName: "Value Stream Map",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "Lean manufacturing/service diagrams showing value-add and waste steps across a production or delivery process.",
    bestUsedFor: "Lean process improvement, waste identification, delivery pipeline optimization.",
    warning:
      "Mermaid flowcharts can approximate VSM-style flows using classDef to differentiate value-add vs. waste steps, but dedicated VSM symbols (push arrows, kaizen bursts, inventory icons) are not available.",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "service-blueprint",
    displayName: "Service Blueprint",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "Service design diagrams showing frontstage/backstage actions, support processes, and physical evidence across customer journey stages.",
    bestUsedFor: "Service design, CX operations mapping, omni-channel experience documentation.",
    warning:
      "Mermaid sequence or flowchart diagrams can approximate service blueprints, but swim-lane separation and the line of visibility are not natively supported.",
    approximatedBy: "sequenceDiagram",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "okr-alignment-map",
    displayName: "OKR Alignment Map",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "Hierarchical alignment diagrams showing Objectives, Key Results, and their organizational linkage across teams.",
    bestUsedFor:
      "Strategic alignment documentation, OKR rollout visualization, goal hierarchy mapping.",
    warning:
      "OKR alignment maps can be approximated using Mermaid flowcharts or mindmaps, but dedicated OKR tooling (Lattice, Betterworks) provides richer semantic modeling.",
    approximatedBy: "mindmap",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "dfd",
    displayName: "Data Flow Diagram",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "Gane-Sarson or Yourdon/DeMarco DFD notation showing data stores, processes, external entities, and data flows.",
    bestUsedFor:
      "System analysis, security threat modeling, data privacy documentation, legacy system analysis.",
    warning:
      "DFD notation (circles for processes, rectangles for external entities, parallel lines for data stores) can be approximated using Mermaid flowcharts, but formal DFD symbols are not available.",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "decision-tree",
    displayName: "Decision Tree",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "Tree-structured diagrams showing decision points, branches, probabilities, and outcome leaves.",
    bestUsedFor:
      "Decision analysis, ML model documentation, troubleshooting guides, policy rule visualization.",
    warning:
      "Decision trees map naturally to Mermaid flowcharts using diamond gate nodes for decisions and leaf nodes for outcomes. Full probability annotations are not natively supported.",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "org-chart",
    displayName: "Org Chart",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "Hierarchical organization charts showing reporting relationships, teams, and roles.",
    bestUsedFor: "Organizational structure documentation, team hierarchy, stakeholder mapping.",
    warning:
      "Org charts can be approximated using Mermaid flowcharts with TD layout. Dedicated org chart tools (OrgChartJS, Lucidchart) provide more specialized rendering with photo/avatar support.",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
  },
  {
    id: "threat-model-dfd",
    displayName: "Threat Model DFD",
    supportStatus: "emulatable",
    themeConfidence: "high",
    notationCompliance: "approximation-only",
    description:
      "STRIDE/PASTA-style threat model data flow diagrams showing trust boundaries, data stores, processes, and threat vectors.",
    bestUsedFor:
      "Security threat modeling, privacy impact assessment, system security documentation.",
    warning:
      "Threat model DFDs (STRIDE, PASTA) can be approximated using Mermaid flowcharts with dashed trust boundaries and classDef threat annotations, but formal threat modeling semantics require dedicated tools (Threat Dragon, OWASP Threat Dragon, IriusRisk).",
    approximatedBy: "flowchart",
    exampleFile: null,
    examplePending: true,
  },
];

export const STABILITY_LABELS: Record<DiagramStability, string> = {
  stable: "Stable",
  beta: "Beta",
};

export const SUPPORT_STATUS_LABELS: Record<SupportStatus | GapSupportStatus, string> = {
  native: "Native",
  emulatable: "Emulatable",
  gap: "Gap",
  external: "External",
};

export const THEME_CONFIDENCE_LABELS: Record<ThemeConfidence, string> = {
  high: "High",
  medium: "Medium",
  "not-applicable": "N/A",
};

export const NOTATION_COMPLIANCE_LABELS: Record<NotationCompliance, string> = {
  "mermaid-native": "Mermaid-native",
  "approximation-only": "Approximation only",
  "not-supported": "Not supported",
  "external-tool-recommended": "External tool recommended",
};

export const SUPPORT_STATUS_STYLES: Record<SupportStatus | GapSupportStatus, string> = {
  native:
    "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-700/50",
  emulatable:
    "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700/50",
  gap: "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700/50",
  external:
    "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-700/50",
};

export const THEME_CONFIDENCE_STYLES: Record<ThemeConfidence, string> = {
  high: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  medium: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400",
  "not-applicable": "bg-muted text-muted-foreground",
};
