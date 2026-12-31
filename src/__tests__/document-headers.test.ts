import { expect, it } from "vitest";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import {
  buildStyleBrief,
  buildDocumentReport,
  planDocument,
  exportDocument,
} from "@/lib/document-themes";
import { scanMarkdownDiagrams } from "@/lib/markdown-diagrams";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";

const base: ExportOptions = {
  palette: BUILTIN_PALETTES[0],
  diagramFamily: "flowchart",
  includeBadge: false,
  includeMetaComments: false,
};
function planned(code: string, host: string) {
  return planDocument(scanMarkdownDiagrams("~~~mermaid\n" + code + "\n~~~"), {
    ...base,
    rendererTarget: host,
  })[0];
}
it("checks the source declaration a destination will actually receive", () => {
  expect(planned("agentflow LR", "gitlab").destination.status).toBe("unverified");
  expect(planned("agentflow-beta LR", "gitlab").destination.status).toBe("version-compatible");
  expect(planned("agentflow LR", "github").destination.status).toBe("version-compatible");
  for (const type of [
    "architecture",
    "radar",
    "treeView",
    "wardley",
    "venn",
    "cynefin",
    "swimlane",
    "usecase",
    "railroad-ebnf",
  ]) {
    expect(planned(type, "github").destination.status, type).toBe("unsupported");
    expect(planned(type + "-beta", "github").destination.status, type).toBe("version-compatible");
  }
  expect(planned("sankey", "github").destination.status).toBe("version-compatible");
});

it("keeps reusable sequence colors independent of private actor declarations and order", () => {
  const rows = [
    "sequenceDiagram\nactor Customer\nCustomer->>B: First",
    "sequenceDiagram\nA->>B: Second",
  ].map((code) => ({ ...planned(code, "github"), status: "ready" as const, included: true }));
  const opts = { ...base, rendererTarget: "github" };
  expect(buildStyleBrief(rows, opts)).toBe(buildStyleBrief(rows.slice().reverse(), opts));
  expect(buildStyleBrief(rows, opts)).not.toContain("Customer");
});

it.each(["\n", "\r\n", "\r"])(
  "recognizes its untouched header after a %j round trip",
  (newline) => {
    const text = ["~~~mermaid", "flowchart LR", "A --> B", "~~~", ""].join(newline);
    const opts = { ...base, outputFormat: "frontmatter" as const };
    const [first] = planDocument(scanMarkdownDiagrams(text), opts);
    const result = exportDocument(text, [{ ...first, status: "ready", included: true }]);
    expect(result.endsWith(text.slice(text.indexOf("flowchart")))).toBe(true);
    expect(planDocument(scanMarkdownDiagrams(result), opts)[0].status).toBe("current");
  }
);

it("keeps the labels of an embedded Sankey out of the brief", () => {
  const body =
    'flowchart LR\nA --> x\nmermaid x["T"] {\nsankey-beta\nPrivateProducer,SecretConsumer,5\n}';
  const [row] = planDocument(scanMarkdownDiagrams("~~~mermaid\n" + body + "\n~~~"), base);
  expect(row.themed?.split(body)[0]).toContain("PrivateProducer");
  const selected = [{ ...row, status: "ready" as const, included: true }];
  expect(buildStyleBrief(selected, base)).not.toMatch(/PrivateProducer|SecretConsumer/);
});

it.each(["frontmatter", "init-directive"] as const)(
  "derives Sankey colors without leaking node names into the %s brief",
  (outputFormat) => {
    const body = "sankey\nPrivateProducer,SecretConsumer,5";
    const opts: ExportOptions = {
      outputFormat,
      diagramFamily: "sankey",
      palette: BUILTIN_PALETTES[0],
      includeBadge: false,
      includeMetaComments: false,
    };
    const [row] = planDocument(scanMarkdownDiagrams("~~~mermaid\n" + body + "\n~~~"), opts);
    const single = generateThemedCode(body, opts);
    expect(single).toContain("nodeColors");
    expect(row.themed?.split("\n%% MTB document theme ")[0]).toBe(
      single.split(/\nsankey(?:-beta)?\n/)[0]
    );
    expect(row.themed?.endsWith("\n" + body)).toBe(true);
    expect(row.local).toContain("nodeColors");
    const selected = [{ ...row, status: "ready" as const, included: true }];
    expect(buildStyleBrief(selected, opts)).not.toMatch(/PrivateProducer|SecretConsumer/);
    expect(JSON.stringify(buildDocumentReport(selected, opts))).not.toMatch(
      /PrivateProducer|SecretConsumer/
    );
    expect(
      planDocument(scanMarkdownDiagrams("~~~mermaid\n" + row.themed + "\n~~~"), opts)[0].status
    ).toBe("current");
  }
);
