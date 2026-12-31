import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createMermaid } from "mermaid";
import { describe, expect, it } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { detectDiagram } from "@/lib/detector";

const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const references = readdirSync("skills", { recursive: true, encoding: "utf8" })
  .map((file) => join("skills", file))
  .filter((file) => /[\\/]references[\\/].*\.(md|mmd)$/.test(file));
const diagrams = references.flatMap((file) => {
  const text = read(file);
  const codes = file.endsWith(".mmd")
    ? [text]
    : [...text.matchAll(/^```mermaid\n([\s\S]*?)^```/gm)].map(([, code]) => code!);
  return codes.map((code, index) => ({ name: `${file} #${index + 1}`, code }));
});

describe("references of the agent skills", () => {
  it.each(diagrams)("$name follows Mermaid's grammar", async ({ code }) => {
    await expect(createMermaid().parse(code)).resolves.toBeTruthy();
  });

  it.each(references)("%s is written, not an outline", (file) => {
    expect(read(file)).not.toMatch(/TOC for Phase|Phase \d (authoring|deliverable)/);
  });

  it.each(readdirSync("skills").filter((name) => name.startsWith("okhp3-")))(
    "%s names only skills that exist",
    (skill) => {
      // Published in OKHP3/skillz, from there or from OKHP3/mermaid-diagram-bpmn.
      const elsewhere = [
        "okhp3-artifact-validation",
        "okhp3-skill-foundry",
        "okhp3-visual-process-modeling",
      ];
      const known = [...elsewhere, ...readdirSync("skills")];
      const named = read(join("skills", skill, "SKILL.md")).match(/okhp3-[a-z][a-z-]*[a-z]/g) ?? [];
      expect(named.filter((name) => !known.includes(name))).toEqual([]);
    }
  );

  it("lists every diagram type of this Mermaid version, and since when it draws", () => {
    const rows = read("skills/okhp3-mermaid-core/references/type-selection-matrix.md").matchAll(
      /^\| ([^|]+) \| `([^`]+)` \| (\S+) \|/gm
    );
    const listed = [...rows].map(([, name, keyword, since]) => ({
      name,
      id: detectDiagram(`${keyword}\n`).family,
      since,
    }));
    expect(listed).toEqual(
      DIAGRAM_CAPABILITIES.map(({ displayName, id, minMermaidVersion }) => ({
        name: displayName,
        id,
        since: minMermaidVersion === "10.0.0" ? "10" : minMermaidVersion,
      }))
    );
  });
});

const evaluated = readdirSync("skills").filter((name) => name.startsWith("okhp3-mermaid-"));

describe("evaluation records of the Mermaid skills", () => {
  it.each(evaluated)("%s has a result for every case, and totals that add up", (skill) => {
    const json = (file: string) => JSON.parse(read(join("skills", skill, file)));
    const cases: { id: string; expectations: { id: string; kind: string }[] }[] =
      json("evals/evals.json").evals;
    const kinds = cases.flatMap((item) => item.expectations.map(({ kind }) => kind));
    const benchmark = json("benchmarks/benchmark.json");
    expect(json("evals/evals.json").skill_name).toBe(skill);
    expect(benchmark.metadata.evaluated_skill_version).toMatch(/^\d+\.\d+\.\d+$/);
    for (const configuration of ["with_skill", "without_skill"]) {
      const runs: { eval_id: string; expectations: { id: string; passed: boolean }[] }[] =
        benchmark.runs.filter(
          (run: { configuration: string }) => run.configuration === configuration
        );
      expect(runs.map((run) => [run.eval_id, run.expectations.map(({ id }) => id)])).toEqual(
        cases.map((item) => [item.id, item.expectations.map(({ id }) => id)])
      );
      const results = runs.flatMap((run) => run.expectations);
      expect(benchmark.run_summary[configuration]).toMatchObject({
        passed: results.filter(({ passed }) => passed).length,
        total: results.length,
        ...Object.fromEntries(
          ["contract", "quality"].flatMap((kind) => {
            const ofKind = results.filter((_, index) => kinds[index] === kind);
            return [
              [`${kind}_passed`, ofKind.filter(({ passed }) => passed).length],
              [`${kind}_total`, ofKind.length],
            ];
          })
        ),
      });
    }
  });
});
