import type { DiagramFamily } from "./mermaid-capabilities";

/** How a diagram type is written. The syntax tip and the prompt scaffold both read it. */
export interface SyntaxGuide {
  /** A short diagram that shows the main parts. Tests draw every one. */
  sample: string;
  /** What a person or an AI assistant gets wrong without being told. */
  rules: readonly string[];
  /** A line for the sample that gives one item a class. Only for types that take classes. */
  classUse?: string;
}

export const SYNTAX_GUIDES: Record<Exclude<DiagramFamily, "info" | "unknown">, SyntaxGuide> = {
  flowchart: {
    sample: `flowchart LR
  A([Start]) --> B{Ready?}
  B -->|Yes| C[Ship it]
  B -->|No| A
  subgraph Later
    C --> D[(Archive)]
  end`,
    rules: [
      "Give a direction after the keyword: `TD`, `LR`, `BT` or `RL`.",
      "Shapes: `A[box]`, `A(rounded)`, `A([stadium])`, `A{decision}`, `A((circle))`, `A[(database)]`.",
      "Links: `-->`, `---`, `-.->` and `==>`. Name a link with `-->|text|`.",
      'Put a label in double quotes when it holds brackets or other punctuation: `A["Order (new)"]`.',
      "Group nodes with `subgraph Name` and `end`. Do not name a node `end`.",
    ],
    classUse: "class A primary",
  },

  sequenceDiagram: {
    sample: `sequenceDiagram
  participant A as Alice
  A->>+B: Hello
  loop Every minute
    B-->>A: Still here
  end
  B-->>-A: Goodbye`,
    rules: [
      "Declare each `participant` and `actor` before the first message.",
      "Use `->>` for a request and `-->>` for a reply.",
      "Close every `alt`, `opt`, `loop`, `par`, `critical` and `break` block with `end`.",
      "Show that a participant is busy with `+` and `-` after the arrow: `A->>+B: text`, then `B-->>-A: text`.",
      "Notes: `Note right of A: text` and `Note over A,B: text`.",
    ],
  },

  classDiagram: {
    sample: `classDiagram
  class Animal {
    +String name
    +speak() void
  }
  Animal <|-- Dog
  Dog --> Owner : belongs to`,
    rules: [
      "Mark members with `+` (public), `-` (private), `#` (protected) or `~` (package).",
      "Relations: `<|--` inheritance, `*--` composition, `o--` aggregation, `-->` association, `..>` dependency, `..|>` realization.",
      'Put cardinality in double quotes beside the arrow: `A "1" --> "0..*" B : has`.',
      "Give a class its style where it is declared. A relation line does not take `:::`.",
    ],
    classUse: "class Cat:::primary",
  },

  stateDiagram: {
    sample: `stateDiagram-v2
  [*] --> Draft
  Draft --> Review : submit
  state Review {
    [*] --> Checking
  }
  Review --> [*] : approve`,
    rules: [
      "`[*]` is the start on the left of an arrow and the end on the right.",
      "Name a transition after a colon: `A --> B : event`.",
      "Nest states in `state Name { }`. Separate parallel regions with `--`.",
      'Give a state a longer name with `state "Waiting for review" as s1`.',
    ],
    classUse: "class Draft primary",
  },

  erDiagram: {
    sample: `erDiagram
  CUSTOMER ||--o{ ORDER : places
  CUSTOMER {
    int id PK
    string name
  }`,
    rules: [
      "Cardinality: `||` exactly one, `o|` zero or one, `}|` one or more, `}o` zero or more. Mirror the marks on the right side: `CUSTOMER ||--o{ ORDER : places`.",
      "Give every relation a name after the colon.",
      "Write an attribute as `type name`, then an optional key (`PK`, `FK` or `UK`) and an optional comment in double quotes.",
    ],
    classUse: "class CUSTOMER primary",
  },

  gantt: {
    sample: `gantt
  dateFormat YYYY-MM-DD
  section Build
    Design : done, d1, 2026-01-05, 7d
    Code : active, c1, after d1, 14d
    Launch : milestone, after c1, 0d`,
    rules: [
      "Set `dateFormat` before the first task.",
      "Write a task as `Name : tags, id, start, length`. The tags are `done`, `active`, `crit` and `milestone`.",
      "The start is a date or `after id`. The length is a date or a span such as `7d`.",
    ],
  },

  pie: {
    sample: `pie showData
  title Votes
  "Yes" : 60
  "No" : 25
  "Unsure" : 15`,
    rules: [
      'Write a slice as `"Label" : value` with a positive number. Mermaid works out the percentages.',
      "`showData` after `pie` adds the values to the legend.",
      "Keep to 12 slices. The theme has 12 slice colors.",
    ],
  },

  gitGraph: {
    sample: `gitGraph
  commit
  branch feature
  commit id: "Add login"
  checkout main
  merge feature tag: "v1.1"`,
    rules: [
      "`branch name` starts a branch and moves to it. `checkout name` moves to one that exists.",
      "`merge name` merges that branch into the current one.",
      'Name a commit with `commit id: "text"`. Mark a release with `tag: "v1"`.',
      "Keep to 8 branches. The theme has 8 branch colors.",
    ],
  },

  mindmap: {
    sample: `mindmap
  root((Launch))
    Plan
      [Scope]
      (Budget)
    Build
      ))Risks((`,
    rules: [
      "Indentation sets the level. Use the same step for every level, and only one root.",
      "Shapes: `id[square]`, `id(rounded)`, `id((circle))`, `id))bang((`, `id)cloud(`, `id{{hexagon}}`.",
    ],
  },

  timeline: {
    sample: `timeline
  title Releases
  section 2025
    March : First beta : 200 users
  section 2026
    January : Version 1`,
    rules: [
      "Write a period, then its events after colons: `2026 : First event : Second event`.",
      "`section Name` groups the periods below it.",
    ],
  },

  quadrantChart: {
    sample: `quadrantChart
  x-axis Low effort --> High effort
  y-axis Low value --> High value
  quadrant-1 Plan
  quadrant-2 Do now
  Search: [0.3, 0.8]`,
    rules: [
      "Write an axis from low to high: `x-axis Low --> High`.",
      "Quadrant 1 is top right, 2 is top left, 3 is bottom left and 4 is bottom right.",
      "Place a point with two numbers from 0 to 1: `Name: [0.3, 0.6]`.",
    ],
  },

  journey: {
    sample: `journey
  title Morning
  section At home
    Make tea: 5: Me
    Feed cat: 3: Me, Cat
  section At work
    Read mail: 1: Me`,
    rules: [
      "Write a task as `Name: score: Person, Person`. The score runs from 1 (bad) to 5 (good).",
      "`section Name` groups the tasks below it.",
    ],
  },

  requirementDiagram: {
    sample: `requirementDiagram
  requirement login {
    id: 1
    text: Users must sign in
    risk: high
    verifymethod: test
  }
  element app {
    type: service
  }
  app - satisfies -> login`,
    rules: [
      "Kinds: `requirement`, `functionalRequirement`, `interfaceRequirement`, `performanceRequirement`, `physicalRequirement` and `designConstraint`.",
      "`risk` is `low`, `medium` or `high`. `verifymethod` is `analysis`, `demonstration`, `inspection` or `test`.",
      "Relate two boxes with `app - satisfies -> login`. The others are `contains`, `copies`, `derives`, `verifies`, `refines` and `traces`.",
      'Put a value in double quotes when it holds punctuation: `docref: "/docs/api"`.',
    ],
    classUse: "class login primary",
  },

  c4Diagram: {
    sample: `C4Context
  Person(user, "User", "Buys things")
  System(shop, "Shop", "Takes orders")
  System_Ext(bank, "Bank", "Takes payment")
  Rel(user, shop, "Orders from")
  Rel(shop, bank, "Charges")`,
    rules: [
      "Start with `C4Context`, `C4Container`, `C4Component`, `C4Dynamic` or `C4Deployment`.",
      'An element takes an id, a name and a description: `Person(id, "Name", "Description")`. Add `_Ext` for one outside your scope.',
      'Declare the elements first, then the relations: `Rel(from, to, "Label", "Technology")`.',
      'Group elements with `System_Boundary(id, "Name") { }`.',
    ],
  },

  architectureBeta: {
    sample: `architecture
  group api(cloud)[API]
  service db(database)[Database] in api
  service server(server)[Server] in api
  db:L -- R:server`,
    rules: [
      "Declare `group id(icon)[Label]` first, then `service id(icon)[Label] in group`.",
      "The built-in icons are `cloud`, `database`, `disk`, `internet` and `server`.",
      "Link the sides of two services: `db:L -- R:server`, or `db:L --> R:server` with an arrow. The sides are `L`, `R`, `T` and `B`.",
    ],
  },

  block: {
    sample: `block
  columns 3
  A["Input"] space B["Output"]
  C["Shared storage"]:3
  A --> B`,
    rules: [
      "Set the grid with `columns 3`. Blocks fill it from left to right.",
      "`space` leaves a cell empty. `id:2` makes a block two columns wide.",
      "Declare the blocks before the links between them.",
    ],
    classUse: "class A primary",
  },

  sankey: {
    sample: `sankey
Budget,Rent,40
Budget,Food,25
Food,Groceries,18
Food,Dining out,7`,
    rules: [
      "Write one flow on each line: `source,target,amount`.",
      "Nodes come from the names, so spell a name the same way each time.",
      "Start each line at the first column. Put a name in double quotes when it holds a comma.",
    ],
  },

  xychart: {
    sample: `xychart
  title "Revenue"
  x-axis [Q1, Q2, Q3, Q4]
  y-axis "Thousand USD" 0 --> 100
  bar [30, 45, 60, 80]
  line [25, 40, 55, 75]`,
    rules: [
      'Put text with spaces in double quotes: `title "Sales by month"`, `y-axis "USD" 0 --> 100`.',
      "Give each `bar` and `line` one number for each x-axis category.",
    ],
  },

  packet: {
    sample: `packet
  title UDP
  0-15: "Source port"
  16-31: "Destination port"
  +16: "Length"
  +16: "Checksum"`,
    rules: [
      'Write a field as `0-15: "Name"`, or as `+16: "Name"` to go on from the last bit.',
      "Leave no gap and no overlap between fields.",
    ],
  },

  kanban: {
    sample: `kanban
  todo[To do]
    t1[Write tests]@{ priority: 'High' }
  doing[In progress]
    t2[Fix colors]@{ assigned: 'Sam' }`,
    rules: [
      "Put columns at the first indent and cards one step deeper. Write both as `id[Text]`.",
      "Add details to a card: `t1[Text]@{ assigned: 'Sam', ticket: 'T-1', priority: 'High' }`.",
      "Priorities: `Very High`, `High`, `Low` and `Very Low`.",
    ],
  },

  treemap: {
    sample: `treemap
  "Storage"
    "Photos": 40
    "Video": 90
  "Backup"
    "Weekly": 25`,
    rules: [
      "Put names in double quotes. Indentation nests them.",
      'Give a number to leaves only: `"Photos": 40`.',
    ],
    classUse: '  "Notes": 10:::primary',
  },

  venn: {
    sample: `venn
  title Skills
  set Design:20
  set Code:20
  union Design,Code["Prototypes"]:5`,
    rules: [
      'Declare the sets first: `set Design["Design work"]:20`. The number is the size.',
      'Then add the overlaps: `union Design,Code["Prototypes"]:5`.',
    ],
  },

  ishikawa: {
    sample: `ishikawa
  Late release
    People
      Two on leave
    Process
      No code freeze`,
    rules: [
      "The first line is the problem. Each line one step deeper is a kind of cause.",
      "Lines below a cause explain it.",
    ],
  },

  wardley: {
    sample: `wardley
  title Tea shop
  anchor Public [0.95, 0.60]
  component Tea [0.80, 0.60]
  component Kettle [0.45, 0.35]
  Public -> Tea
  Tea -> Kettle
  evolve Kettle 0.60`,
    rules: [
      "Place an item with `[visibility, evolution]`, both from 0 to 1: `component Tea [0.80, 0.60]`.",
      "`anchor` names the user at the top of the chain.",
      "Link items with `Tea -> Kettle`. Show movement with `evolve Kettle 0.60`.",
    ],
  },

  treeView: {
    sample: `treeView
  "project"
    "src"
      "main.ts"
    "README.md"`,
    rules: ["Put names in double quotes. Indentation nests them."],
  },

  eventModeling: {
    sample: `eventmodeling
  tf 01 ui Cart
  tf 02 cmd PlaceOrder
  tf 03 evt OrderPlaced
  tf 04 rmo OpenOrders`,
    rules: [
      "Write one step on each line, with rising numbers: `tf 01 ui Cart`.",
      "The kinds are `ui` (screen), `pcr` (automation), `cmd` (command), `rmo` (read model) and `evt` (event).",
    ],
  },

  cynefin: {
    sample: `cynefin
  title Choosing how to act
  complex
    "New market"
  complicated
    "Tax filing"
  clear
    "Password reset"`,
    rules: [
      "The domains are `complex`, `complicated`, `chaotic`, `clear` and `confusion`. List items below them in double quotes.",
      'Show movement with `complex --> complicated : "reason"`.',
    ],
  },

  railroad: {
    sample: `railroad-ebnf
  number = [ "-" ] , digit , { digit } ;
  digit = "0" | "1" | "2" ;`,
    rules: [
      "Start with the grammar notation: `railroad-ebnf`, `railroad-abnf` or `railroad-peg`.",
      "In EBNF, `,` joins parts, `|` separates choices, `[ ]` is optional and `{ }` repeats.",
      "End every rule with `;`.",
    ],
  },

  swimlane: {
    sample: `swimlane LR
  subgraph Customer
    A[Order]
  end
  subgraph Shop
    B[Pack] --> C[Ship]
  end
  A --> B`,
    rules: [
      "Each `subgraph` at the top level is a lane.",
      "Nodes, links and labels follow flowchart syntax.",
    ],
    classUse: "class A primary",
  },

  zenuml: {
    sample: `zenuml
  title Checkout
  Client->Shop.order(cart) {
    Bank.charge(card)
    return receipt
  }`,
    rules: [
      "Write a call as `Client->Shop.order(cart) { }`. The calls inside the braces happen during it.",
      "`return value` answers the caller.",
      "Blocks: `if (x) { } else { }`, `while (x) { }` and `try { } catch { }`.",
    ],
  },

  radar: {
    sample: `radar
  axis speed["Speed"], cost["Cost"], ease["Ease"]
  curve a["Option A"]{4, 2, 5}
  curve b["Option B"]{2, 5, 3}
  max 5`,
    rules: [
      'List the axes once: `axis speed["Speed"], cost["Cost"]`.',
      'Give each curve one number for each axis: `curve a["Option A"]{4, 2, 5}`.',
      "Set the scale with `max` and `min`.",
    ],
  },

  usecase: {
    sample: `usecase
  actor User
  systemBoundary "Shop"
    Buy("Buy an item")
    Pay("Pay")
  end
  User --> Buy
  Buy ..> : include Pay`,
    rules: [
      'Write a use case as `Id("Label")`. Put the ones of a system between `systemBoundary "Name"` and `end`.',
      "Relations: `User --> Buy`, `Buy ..> : include Pay` and `Pay ..> : extend Buy`.",
    ],
    classUse: "class Buy primary",
  },

  agentflow: {
    sample: `agentflow LR
  flow support["Support"]
    read["Read ticket"]@{ shape: task }
    choose{"Refund?"}
    reply["Draft reply"]@{ shape: task }
    read --> choose -->|yes| reply
  end`,
    rules: [
      'Group steps between `flow id["Name"]` and `end`.',
      'Write a step as `a["Text"]@{ shape: task }` and a decision as `d{"Question?"}`.',
      "Links and labels follow flowchart syntax.",
    ],
    classUse: "class read primary",
  },

  json: {
    sample: `json
{
  "name": "theme",
  "colors": ["#c46a2c", "#111827"],
  "dark": true
}`,
    rules: ["Write `json` or `yaml` on the first line and valid data below it."],
    classUse: "class colors primary",
  },
};
