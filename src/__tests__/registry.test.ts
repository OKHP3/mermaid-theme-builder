import { beforeAll, describe, it, expect } from "vitest";
import mermaid, { createMermaid } from "mermaid";
import handDrawn from "@mermaid-js/plugin-hand-drawn";
import { readFileSync } from "fs";
import { resolve } from "path";
import { EXAMPLE_CATALOG } from "@/data/example-library";
import {
  DIAGRAM_CAPABILITIES,
  MERMAID_VERSION_VERIFIED,
  type DiagramFamily,
} from "@/data/mermaid-capabilities";
import { SYNTAX_GUIDES, type SyntaxGuide } from "@/data/syntax-guides";
import { detectDiagram } from "@/lib/detector";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import {
  buildClassDefString,
  generateThemedCode,
  getClassDefs,
  type MermaidLook,
} from "@/lib/theme-engine";

// ── Version sync guard ───────────────────────────────────────────────────────

describe("MERMAID_VERSION_VERIFIED", () => {
  it("matches the mermaid version pinned in package.json", () => {
    const pkgPath = resolve(import.meta.dirname, "../../package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      dependencies?: Record<string, string>;
    };
    const installedVersion = pkg.dependencies?.["mermaid"];
    expect(installedVersion).toBeDefined();
    expect(MERMAID_VERSION_VERIFIED).toBe(installedVersion);
  });
});

// ── Syntax warnings ──────────────────────────────────────────────────────────

describe("syntax warnings agree with Mermaid", () => {
  const SYNTAX_WARNING = /'end' closes a block|has brackets but no quotes/;

  it.each([
    ["a block's own end", "flowchart TD\n  subgraph Cluster\n    A --> B\n  end\n  B --> C"],
    ["end as an edge source", "flowchart TD\n  end --> B"],
    ["end as an edge target", "flowchart TD\n  A --> end"],
    ["end with a shape", "flowchart TD\n  end[My Node] --> B"],
    ["end in a label", 'flowchart TD\n  A[end] --> B["Week end (Sat)"]'],
    ["a loop's own end", "sequenceDiagram\n  loop Every minute\n    A->>B: Ping\n  end"],
    ["end as a participant", "sequenceDiagram\n  participant end\n  A->>B: hello"],
    ["end as a sender", "sequenceDiagram\n  end->>A: hello"],
    ["end as a receiver", "sequenceDiagram\n  A->>end: hello"],
    ["square brackets in a label", "flowchart TD\n  A[outer [inner]] --> B"],
    ["round brackets in a label", "flowchart TD\n  A[Order (new)] --> B"],
    ["brackets in a decision", "flowchart TD\n  A{Is it (ok)?} --> B"],
    ["brackets in a stadium", "flowchart TD\n  A([Order [new]]) --> B"],
    ["brackets in a flag", "flowchart TD\n  A>Order (new)] --> B"],
    ["brackets in quotes", 'flowchart TD\n  A["Order (new) [draft]"] --> B'],
    [
      "every shape",
      "flowchart TD\n  A((a)) --> B[[b]] --> C[(c)] --> D([d]) --> E{{e}} --> F(((f))) --> G>g] --> H[/h/]",
    ],
    ["brackets in edge text", "flowchart TD\n  A -- yes (ok) --> B(b)"],
    ["braces in a comment", "flowchart TD\n  %% This is a {fine} comment\n  A --> B"],
    ["a comment with one quote", 'flowchart TD\n  %% 5" pipe\n  A["Order (new)"] --> B'],
    ["calls in a message", "sequenceDiagram\n  A->>B: run(done(x))"],
    ["calls in a class", "classDiagram\n  class A {\n    +run(done(x)) void\n  }"],
  ])("%s", async (_name, code) => {
    const isRefused = await mermaid.parse(code).then(
      () => false,
      () => true
    );
    const { warnings } = detectDiagram(code);
    expect(warnings.some((warning) => SYNTAX_WARNING.test(warning))).toBe(isRefused);
  });

  it("stays quiet on every example, because they all render", () => {
    const warnings = EXAMPLE_CATALOG.flatMap(({ content }) => detectDiagram(content).warnings);
    expect(warnings.filter((warning) => !warning.includes("sets its own theme"))).toEqual([]);
  });

  it("accepts tabs and Windows line endings, and reports other control characters", () => {
    expect(detectDiagram("flowchart LR\r\n\tA --> B\r\n").warnings).toEqual([]);
    expect(detectDiagram("flowchart LR\n  A[a\u0007] --> B").warnings).toHaveLength(1);
  });

  it("measures the diagram's own lines, not the settings above it", () => {
    const directive = `%%{init: {"flowchart": {"curve": "${"x".repeat(300)}"}}}%%`;
    expect(detectDiagram(`${directive}\nflowchart LR\n  A --> B`).warnings).toEqual([]);
    expect(detectDiagram(`flowchart LR\n  A[${"x".repeat(300)}] --> B`).warnings).toHaveLength(1);
  });
});

// ── What the registry says about each type ───────────────────────────────────

describe("DIAGRAM_CAPABILITIES agrees with what Mermaid draws", () => {
  const engine = createMermaid({ deterministicIds: true });
  beforeAll(() => engine.registerPlugins([handDrawn]));
  const draw = async (code: string) => (await engine.render("registry", code)).svg;

  const guides: Partial<Record<DiagramFamily, SyntaxGuide>> = SYNTAX_GUIDES;
  const palette = BUILTIN_PALETTES[0];
  const themed = (id: DiagramFamily, code: string, look?: MermaidLook) =>
    draw(
      generateThemedCode(code, {
        palette,
        configTarget: "mermaid-13",
        diagramFamily: id,
        look,
        includeMetaComments: false,
        includeBadge: false,
      })
    );

  /** The shapes of a drawing and how their outlines look, without its colors. */
  const outlines = (svg: string) => {
    const width = /--_sw:var\([^,]*,([^)]*)\)/.exec(svg)?.[1];
    const parts =
      /<(?:rect|path|circle|ellipse|poly\w+|line)\b|(?:stroke-width|filter|\brx)(?::[^;}]*|="[^"]*")/g;
    return svg.replaceAll("var(--_sw)", `${width}`).match(parts)?.join();
  };

  it.each(DIAGRAM_CAPABILITIES)("$id: the looks that change it", async ({ id, supportedLooks }) => {
    const samples = EXAMPLE_CATALOG.map(({ content }) => content).filter(
      (content) => detectDiagram(content).family === id
    );
    if (guides[id]) samples.push(guides[id].sample);
    const changing: MermaidLook[] = ["classic"];
    for (const look of ["neo", "handDrawn"] as const) {
      for (const sample of samples) {
        const isChanged =
          outlines(await themed(id, sample, look)) !== outlines(await themed(id, sample));
        if (isChanged) {
          changing.push(look);
          break;
        }
      }
    }
    expect(supportedLooks).toEqual(changing);
  });

  it.each(DIAGRAM_CAPABILITIES.filter(({ id }) => guides[id]))(
    "$id: whether it takes classes",
    async ({ id, classDef }) => {
      const { sample, classUse = "class X primary" } = guides[id]!;
      const library = getClassDefs(palette)
        .filter(({ name }) => classDef !== "limited" || name !== "actor")
        .map((def) => `  ${buildClassDefString(def)}`);
      const withUse = [sample, ...library, `  ${classUse}`.replace(/^ {4}/, "  ")].join("\n");
      const { fill } = getClassDefs(palette)[0];
      const isColored = await draw(withUse).then(
        // Some types read a class line as one more label.
        (svg) =>
          new RegExp(`fill(?::|=")\\s*${fill}`, "i").test(svg) && !svg.includes(">classDef "),
        () => false
      );
      // A quadrant chart takes classes on its points, but none of the library's properties.
      expect(isColored).toBe(classDef === "full" || id === "usecase");
    }
  );
});
