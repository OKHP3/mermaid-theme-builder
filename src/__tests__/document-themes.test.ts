import { describe, expect, it, vi } from "vitest";
import { BUILTIN_PALETTES } from "../lib/palettes";
import { scanMarkdownDiagrams } from "../lib/markdown-diagrams";
import {
  planDocument,
  checkDiagram,
  buildDocumentReport,
  buildStyleBrief,
  canInclude,
  exportDocument,
} from "../lib/document-themes";
import type { ExportOptions } from "../lib/theme-engine";

const options: ExportOptions = {
  palette: BUILTIN_PALETTES[0],
  diagramFamily: "pie",
  includeBadge: true,
  includeMetaComments: true,
};
const example =
  "# Private title\r\n\r\n~~~mermaid\r\nflowchart LR\r\n a-->b\r\n classDef quiet fill:#ddd\r\n~~~\r\nEnd.";
const measure = {
  total: 2,
  failed: 0,
  unmeasured: 0,
  truncated: false,
  warnings: [],
  worstRatio: 6,
};
const signal = new AbortController().signal;
const run = (doc: string, opts = options) => planDocument(scanMarkdownDiagrams(doc), opts);
const json = '~~~mermaid\njson\n{"Private label": "Private content"}\n~~~';

describe("Lines that Loop refuses", () => {
  const loop = { ...options, rendererTarget: "m365-loop" };
  const label = "Long label ".repeat(25);
  const doc = (code: string) => "~~~mermaid\n" + code + "\n~~~";

  it("leaves out only the diagram with a long line, and says which line", async () => {
    const text = [doc("flowchart TD\n  A --> B"), doc(`flowchart TD\n  A --> B\n  C["${label}"]`)];
    const rows = await Promise.all(
      run(text.join("\n"), loop).map((row) =>
        checkDiagram(row, signal, vi.fn().mockResolvedValue(measure))
      )
    );
    expect(rows.map(({ status, included }) => [status, included])).toEqual([
      ["ready", true],
      ["incompatible", false],
    ]);
    expect(rows[1].destination).toMatchObject({ status: "unsupported", reason: "line-too-long" });
    expect(rows[1].destination.lineProblem).toContain("Line 3 of this diagram has 282");
    const report = JSON.stringify(buildDocumentReport(rows, loop));
    expect(report).toContain("line-too-long");
    expect(report).not.toContain("Long label");
    expect(
      run(text.join("\n"), { ...options, rendererTarget: "github" })[1].destination.status
    ).toBe("version-compatible");
  });

  it("also says so for a diagram that keeps its own settings", () => {
    const [row] = run(doc(`%%{init: {"theme": "dark"}}%%\nflowchart TD\n  C["${label}"]`), loop);
    expect(row.status).toBe("protected");
    expect(row.destination.lineProblem).toContain("Line 3 of this diagram");
  });

  it("blames the theme when one of its settings is too long", () => {
    const value = Array.from({ length: 30 }, (_, i) => `Font ${i}`).join(", ");
    const font = { key: "fontFamily", label: "Font", value };
    const palette = { ...options.palette, colors: [...options.palette.colors, font] };
    const [row] = run(doc("flowchart TD\n  A --> B"), { ...loop, palette });
    expect(row.destination.lineProblem).toContain("A line of the theme settings has");
  });
});

describe("Document themes", () => {
  it("keeps a diagram that GitHub cannot draw out of the saved changes and style brief", async () => {
    const opts = { ...options, rendererTarget: "github" };
    const markdown = [example, json].join("\n");
    const [flow, blocked] = await Promise.all(
      run(markdown, opts).map((row) =>
        checkDiagram(row, signal, vi.fn().mockResolvedValue(measure))
      )
    );
    expect(flow.destination).toMatchObject({
      status: "version-compatible",
      evidence: "observed",
      checkedOn: "2026-12-23",
    });
    expect(blocked.destination).toMatchObject({
      status: "unsupported",
      reason: "host-family-unavailable",
      targetId: "github",
      minimumVersion: "13.0.0",
      hostVersion: "12.4.1",
    });
    expect(blocked.after).toEqual(measure);
    expect(blocked.status).toBe("incompatible");
    expect(blocked.included).toBe(false);
    expect(canInclude(blocked)).toBe(false);
    const forced = { ...blocked, included: true };
    expect(exportDocument(markdown, [flow, forced])).toBe(
      [exportDocument(example, [flow]), json].join("\n")
    );
    expect(buildStyleBrief([flow, forced], opts)).not.toContain("JSON & YAML");
    const report = buildDocumentReport([flow, forced], opts);
    expect(report.targetId).toBe("github");
    expect(report.diagrams[1]).toMatchObject({ included: false, destination: blocked.destination });
    expect(JSON.stringify(report)).not.toContain("Private");
  });
  it("distinguishes a generic target from a selected target with unknown compatibility", async () => {
    const render = vi.fn().mockResolvedValue(measure);
    const [generic] = run(json);
    expect(generic.destination).toMatchObject({ status: "no-target", minimumVersion: "13.0.0" });
    expect((await checkDiagram(generic, signal, render)).included).toBe(true);

    for (const rendererTarget of ["mermaid-live", "confluence", "Private target string"]) {
      const opts = { ...options, rendererTarget };
      const [row] = run(json, opts);
      const checked = await checkDiagram(row, signal, render);
      expect(checked.destination).toMatchObject({ status: "unverified" });
      expect(checked.status).toBe("review");
      expect(checked.included).toBe(false);
      expect(canInclude(checked)).toBe(true);
      expect(exportDocument(json, [{ ...checked, included: true }])).toContain("themeVariables");
      expect(JSON.stringify(buildDocumentReport([checked], opts))).not.toContain("Private");
    }
  });
  it("uses the C4-beta declaration's version and keeps the author's settings protected", () => {
    const opts = { ...options, rendererTarget: "github" };
    const [established, beta] = run(
      ["C4Context", "---\ntitle: Private\n---\n%% author comment\nc4-beta"]
        .map((code) => `~~~mermaid\n${code}\n~~~`)
        .join("\n"),
      opts
    );
    expect(established.destination).toMatchObject({
      status: "version-compatible",
      minimumVersion: "10.0.0",
    });
    expect(beta.status).toBe("protected");
    expect(beta.destination).toMatchObject({
      status: "unsupported",
      reason: "host-version-too-old",
      minimumVersion: "13.0.0",
    });
  });
  it("does not turn a C4 label into a Mermaid 13 version requirement", () => {
    const [row] = run(
      '~~~mermaid\nC4Context\n  Person(reader, "Learn about\nc4-beta\nsyntax")\n~~~',
      { ...options, rendererTarget: "github" }
    );
    expect(row.destination).toMatchObject({
      status: "version-compatible",
      minimumVersion: "10.0.0",
    });
  });
  it("does not treat GitLab's documented major or Obsidian's different renderer as an exact host version", () => {
    const gitlab = { ...options, rendererTarget: "gitlab" };
    expect(run(json, gitlab)[0].destination).toMatchObject({
      status: "unsupported",
      hostVersion: "12",
      evidence: "documented",
    });
    expect(run(example, gitlab)[0].destination).toMatchObject({
      status: "version-compatible",
      hostVersion: "12",
      checkedOn: null,
    });
    expect(run(json, { ...options, rendererTarget: "obsidian" })[0].destination).toMatchObject({
      status: "unverified",
      hostVersion: "12.1.0",
      evidence: "documented",
    });
  });
  it("checks a diagram against the version that the reader entered", () => {
    const check = (rendererTarget: string, hostVersion: string) =>
      run(json, { ...options, rendererTarget, hostVersion })[0].destination;
    expect(check("confluence", "")).toMatchObject({ status: "unverified", evidence: null });
    expect(check("confluence", "12.1.0")).toMatchObject({
      status: "unsupported",
      reason: "host-version-too-old",
      hostVersion: "12.1.0",
      evidence: "entered",
      checkedOn: null,
    });
    expect(check("gitlab", "13.0.0")).toMatchObject({
      status: "version-compatible",
      hostVersion: "13.0.0",
      evidence: "entered",
    });
  });
  it("asks for the older agentflow name before Mermaid 12.4", () => {
    const check = (rendererTarget: string, hostVersion = "") =>
      run('```mermaid\nagentflow LR\n  a["A"]\n```', { ...options, rendererTarget, hostVersion })[0]
        .destination;
    expect(check("confluence", "12.3.0")).toMatchObject({ reason: "needs-beta-declaration" });
    expect(check("notion")).toMatchObject({ reason: "needs-beta-declaration" });
    expect(check("confluence", "12.4.0")).toMatchObject({ status: "version-compatible" });
    expect(check("github")).toMatchObject({ status: "version-compatible" });
    expect(check("gitlab")).toMatchObject({ reason: "declaration-unverified" });
  });
  it("recognizes its own header when a host's line limit splits it", () => {
    const loop = { ...options, rendererTarget: "m365-loop" };
    const [row] = run(example, loop);
    const lines = row.themed!.split("\n");
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(200);
    expect(row.header!.split("\n").length).toBeGreaterThan(2);
    const themed = "~~~mermaid\n" + row.themed + "\n~~~";
    expect(run(themed, loop)[0].status).toBe("current");
    // Another destination replaces the header instead of adding a second one.
    const [moved] = run(themed, { ...options, rendererTarget: "github" });
    expect(moved.themed!.match(/MTB document theme/g)).toHaveLength(1);
  });
  it("checks a local Mermaid 13 equivalent while exporting legacy settings", async () => {
    const [row] = run(example, { ...options, rendererTarget: "github", look: "handDrawn" });
    expect(row.themed).toContain('"look": "handDrawn"');
    const render = vi.fn().mockResolvedValue(measure);
    await checkDiagram(row, signal, render);
    expect(render.mock.calls[1][0]).toContain('"handDrawn": true');
    expect(render.mock.calls[1][0]).not.toContain('"look"');
    expect(run("~~~mermaid\nfishbone\n  Problem\n~~~")[0].status).toBe("alias");
  });
  it("shares one exact header per selected family without sharing document content", async () => {
    const [flow, duplicate, sequence] = await Promise.all(
      run(
        [example, example, "~~~mermaid\nsequenceDiagram\nAlice->>Bob: Private text\n~~~"].join("\n")
      ).map((row) => checkDiagram(row, signal, vi.fn().mockResolvedValue(measure)))
    );
    const brief = buildStyleBrief([flow, duplicate, sequence], options);
    expect(brief.match(/themeVariables/g)).toHaveLength(2);
    expect(brief).not.toMatch(/Private|Alice|classDef quiet|a-->b/);
    expect(
      buildStyleBrief([flow, { ...sequence, included: false }], options).match(/themeVariables/g)
    ).toHaveLength(1);
  });
  it.each(["init-directive", "frontmatter"] as const)(
    "keeps original bodies, uses family-specific %s headers and updates them in place",
    async (outputFormat) => {
      const opts = { ...options, outputFormat };
      const [row] = run(example, opts);
      expect(row.family).toBe("flowchart");
      expect(row.themed).toMatch(/flowchart LR\r\n a-->b\r\n classDef quiet fill:#ddd$/);
      expect(row.themed).not.toContain("_mtb_attr");
      const checked = await checkDiagram(row, signal, vi.fn().mockResolvedValue(measure));
      const result = exportDocument(example, [checked]);
      expect(result).toContain("themeVariables");
      expect(result.endsWith("~~~\r\nEnd.")).toBe(true);
      expect(run(result, opts)[0].status).toBe("current");
      const [change] = run(result, { ...opts, palette: BUILTIN_PALETTES[1] });
      expect(change.themed?.match(/themeVariables/g)).toHaveLength(1);
      expect(change.themed).not.toBe(row.themed);
      expect(run(result.replace("themeVariables", "customVariables"), opts)[0].status).toBe(
        "protected"
      );
    }
  );
  it("does not mistake a node ID or a title line for a BPMN declaration", () => {
    const [flow, titled, map, longer] = run(
      [
        "flowchart LR\n  bpmn-beta[Process] --> done",
        "---\ntitle: |\n  bpmn-beta\n---\nflowchart LR\n  a --> b",
        "flowchart LR\n  process-map[Process] --> done",
        "process-mapping\n  a --> b",
      ]
        .map((code) => `~~~mermaid\n${code}\n~~~`)
        .join("\n")
    );
    expect(flow).toMatchObject({ family: "flowchart", status: "pending" });
    expect(flow.themed).toContain("bpmn-beta[Process] --> done");
    expect(titled).toMatchObject({ family: "flowchart", status: "protected" });
    expect(map).toMatchObject({ family: "flowchart", status: "pending" });
    expect(longer).toMatchObject({ family: "unknown", status: "unsupported" });
  });
  it.each([
    ["process-map", "Process map"],
    ["bpmn-beta", "BPMN beta"],
  ])("preserves both %s timer variants even after comments and settings", (word, label) => {
    const markdown = ["", " non-interrupting"]
      .map(
        (modifier) =>
          "~~~mermaid\r\n---\r\ntitle: Review\r\n---\r\n%% Review policy\r\n" +
          `%%{init: {}}%% ${word}\r\n  task:user review "Review draft"\r\n` +
          `  boundary:timer due "PT1H" on review${modifier}\r\n~~~`
      )
      .join("\r\n");
    const rows = run(markdown, { ...options, rendererTarget: "github" });
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row).toMatchObject({ family: word, label, status: "unsupported", included: false });
      expect(row.destination).toMatchObject({ status: "unverified", minimumVersion: null });
      expect(row.themed).toBeUndefined();
    }
    expect(exportDocument(markdown, rows)).toBe(markdown);
  });
  it("leaves foreign and unsupported content alone", () => {
    const inputs = [
      "---\ntitle: private\n---\nflowchart LR",
      "%%{init: {}}%%\nflowchart LR",
      "info",
      "bpmn-beta\n  task a",
      "process-map\n  task a",
      "nonsense",
      "",
      "flowchart LR\n%%{wrap}%%",
    ];
    const rows = run(
      inputs.map((code) => "~~~mermaid\n" + code + "\n~~~\n").join("") + "~~~mermaid\nflowchart LR"
    );
    expect(rows.map((row) => row.status)).toEqual([
      "protected",
      "protected",
      "unsupported",
      "unsupported",
      "unsupported",
      "unsupported",
      "empty",
      "protected",
      "unclosed",
    ]);
    expect(exportDocument(example, rows)).toBe(example);
  });
  it("omits labels, metadata, parser messages and warnings from portable results", async () => {
    const row = run(example)[0];
    const checked = await checkDiagram(
      row,
      signal,
      vi.fn().mockResolvedValue({ ...measure, warnings: ["Private warning"] })
    );
    const report = JSON.stringify(buildDocumentReport([checked], options));
    expect(report).not.toMatch(/Private|classDef|quiet|flowchart LR/);
    expect(report).toContain('"warnings":1');
  });
  it("requires opt-in for failing pairs, incomplete coverage or renderer warnings and fails closed on errors", async () => {
    const row = run(example)[0];
    for (const after of [
      { failed: 1 },
      { total: 0 },
      { unmeasured: 1 },
      { truncated: true },
      { warnings: ["warning"] },
    ]) {
      const checked = await checkDiagram(
        row,
        signal,
        vi
          .fn()
          .mockResolvedValueOnce(measure)
          .mockResolvedValueOnce({ ...measure, ...after })
      );
      expect(checked.status).toBe("review");
      expect(checked.included).toBe(false);
      expect(exportDocument(example, [checked])).toBe(example);
    }
    const failed = await checkDiagram(
      row,
      signal,
      vi.fn().mockRejectedValue(new Error("Private error"))
    );
    expect(failed.status).toBe("error");
    expect(exportDocument(example, [{ ...failed, included: true }])).toBe(example);
  });
  it("respects cancellation between the original render and the themed one", async () => {
    const abort = new AbortController();
    const render = vi.fn(async () => {
      abort.abort();
      return measure;
    });
    await expect(checkDiagram(run(example)[0], abort.signal, render)).rejects.toThrow();
    expect(render).toHaveBeenCalledTimes(1);
  });
});
