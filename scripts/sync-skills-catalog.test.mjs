import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const SCRIPT = resolve("scripts/sync-skills-catalog.mjs");
const CATALOG_TEMPLATE = `const SKILLS_BASE_URL = "https://example.test/skills";

export const PUBLIC_MERMAID_SKILLS = [
  // SKILLS_CATALOG_GENERATED_START
  // SKILLS_CATALOG_GENERATED_END
];
`;

function createFixture(frontmatter) {
  const root = mkdtempSync(join(tmpdir(), "skills-catalog-"));
  const skillsDir = join(root, "skills");
  const skillDir = join(skillsDir, "okhp3-mermaid-fixture");
  const output = join(root, "skills-catalog.ts");
  mkdirSync(skillDir, { recursive: true });
  writeFileSync(join(skillDir, "SKILL.md"), frontmatter);
  writeFileSync(output, CATALOG_TEMPLATE);
  return { root, skillsDir, skillDir, output };
}

function run(fixture, ...args) {
  return spawnSync(
    process.execPath,
    [SCRIPT, "--skills-dir", fixture.skillsDir, "--output", fixture.output, ...args],
    { encoding: "utf8" }
  );
}

function skillFile({ category = "diagramming", catalogDescription, catalogRole } = {}) {
  const catalogFields = [
    catalogDescription ? `  catalog_description: "${catalogDescription}"` : "",
    catalogRole ? `  catalog_role: "${catalogRole}"` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return `---
name: okhp3-mermaid-fixture
description: >-
  Canonical package description.
metadata:
  version: "1.2.3"
  category: ${category}
${catalogFields}
---
`;
}

test("catalog metadata changes fail --check until the array is regenerated", () => {
  const fixture = createFixture(
    skillFile({
      catalogDescription: "Initial Reference-tab summary.",
      catalogRole: "domain",
    })
  );
  try {
    assert.equal(run(fixture).status, 0);
    assert.equal(run(fixture, "--check").status, 0);

    writeFileSync(
      join(fixture.skillDir, "SKILL.md"),
      skillFile({
        catalogDescription: "Updated Reference-tab summary.",
        catalogRole: "workflow",
      })
    );
    const stale = run(fixture, "--check");
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /Skill catalog drift detected/);

    assert.equal(run(fixture).status, 0);
    const generated = readFileSync(fixture.output, "utf8");
    assert.match(generated, /Updated Reference-tab summary/);
    assert.match(generated, /role: "workflow"/);
    assert.equal(run(fixture, "--check").status, 0);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("canonical description and category remain authoritative without UI metadata", () => {
  const fixture = createFixture(skillFile());
  try {
    assert.equal(run(fixture).status, 0);
    assert.match(readFileSync(fixture.output, "utf8"), /Canonical package description/);
    assert.match(readFileSync(fixture.output, "utf8"), /role: "domain"/);

    writeFileSync(
      join(fixture.skillDir, "SKILL.md"),
      skillFile({ category: "workflow" }).replace(
        "Canonical package description.",
        "Changed canonical package description."
      )
    );
    assert.equal(run(fixture, "--check").status, 1);
    assert.equal(run(fixture).status, 0);

    const generated = readFileSync(fixture.output, "utf8");
    assert.match(generated, /Changed canonical package description/);
    assert.match(generated, /role: "workflow"/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("Windows line endings do not create catalog drift and survive regeneration", () => {
  const fixture = createFixture(skillFile());
  try {
    assert.equal(run(fixture).status, 0);
    const windowsSource = readFileSync(fixture.output, "utf8").replace(/\r?\n/g, "\r\n");
    writeFileSync(fixture.output, windowsSource);
    assert.equal(run(fixture, "--check").status, 0);
    assert.equal(readFileSync(fixture.output, "utf8"), windowsSource);

    writeFileSync(join(fixture.skillDir, "SKILL.md"), skillFile({ category: "workflow" }));
    assert.equal(run(fixture, "--check").status, 1);
    assert.equal(run(fixture).status, 0);
    assert.doesNotMatch(readFileSync(fixture.output, "utf8"), /(?<!\r)\n/);
    assert.equal(run(fixture, "--check").status, 0);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("a stale version in a README skill table fails --check until it is synced", () => {
  const fixture = createFixture(skillFile());
  const readme = join(fixture.root, "README.md");
  const outside =
    "| [okhp3-mermaid-fixture](skills/okhp3-mermaid-fixture/SKILL.md) | Old | 0.1.0 | x |";
  const table = (version) =>
    [
      outside,
      "<!-- SKILLS_CATALOG_START -->",
      "| Skill | Description | Version | Category |",
      "|---|---|---|---|",
      `| [okhp3-mermaid-fixture](skills/okhp3-mermaid-fixture/SKILL.md) | A \\| B 0.9.0 | ${version} | diagramming |`,
      "<!-- SKILLS_CATALOG_END -->",
      "",
    ].join("\r\n");
  try {
    writeFileSync(readme, table("1.2.0"));
    assert.equal(run(fixture).status, 0);

    const stale = run(fixture, "--readme", readme, "--check");
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /okhp3-mermaid-fixture 1\.2\.0 -> 1\.2\.3/);
    assert.equal(readFileSync(readme, "utf8"), table("1.2.0"));

    assert.equal(run(fixture, "--readme", readme).status, 0);
    assert.equal(readFileSync(readme, "utf8"), table("1.2.3"));
    assert.equal(run(fixture, "--readme", readme, "--check").status, 0);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

const ROW = "| [okhp3-mermaid-fixture](skills/okhp3-mermaid-fixture/SKILL.md) | A | 1.2.3 | x |";

for (const [problem, header, rows, comment, message] of [
  ["no rows", "| Skill | Description | Version | Category |", [], "", /fixture is not listed/],
  [
    "a duplicate row",
    "| Skill | Description | Version | Category |",
    [ROW, ROW],
    "",
    /listed twice/,
  ],
  [
    "a deleted skill",
    "| Skill | Description | Version | Category |",
    [ROW, ROW.replaceAll("fixture", "gone")],
    "",
    /no skill at skills\/okhp3-mermaid-gone/,
  ],
  [
    "a row it can't read",
    "| Skill | Description | Version | Category |",
    [ROW.replaceAll(" | ", "|")],
    "",
    /unreadable row/,
  ],
  [
    "an extra cell",
    "| Skill | Description | Version | Category |",
    [`${ROW.replace("1.2.3", "0.1.0")} me |`],
    "",
    /unreadable row/,
  ],
  [
    "an unescaped pipe in a description",
    "| Skill | Description | Version | Category |",
    [ROW.replace("| A |", "| A | B |")],
    "",
    /unreadable row/,
  ],
  [
    "another column",
    "| Skill | Description | Version | Category | Owner |",
    [`${ROW} me |`],
    "",
    /header must be/,
  ],
  [
    "a skill left out on purpose",
    "| Skill | Description | Version | Category |",
    [],
    "<!-- okhp3-mermaid-fixture excluded (utility) -->",
    null,
  ],
]) {
  test(`README skill table with ${problem} ${message ? "is an error" : "passes"}`, () => {
    const fixture = createFixture(skillFile());
    const readme = join(fixture.root, "README.md");
    const text = [
      "<!-- SKILLS_CATALOG_START -->",
      comment,
      header,
      "|---|---|---|---|",
      ...rows,
      "<!-- SKILLS_CATALOG_END -->",
      "",
    ].join("\n");
    try {
      assert.equal(run(fixture).status, 0);
      writeFileSync(readme, text);
      for (const args of [["--check"], []]) {
        const result = run(fixture, "--readme", readme, ...args);
        assert.equal(result.status, message ? 1 : 0);
        if (message) assert.match(result.stderr, message);
        assert.equal(readFileSync(readme, "utf8"), text);
      }
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  });
}

test("a run without path options covers the three README tables", () => {
  const root = mkdtempSync(join(tmpdir(), "skills-catalog-"));
  const runDefault = (...args) =>
    spawnSync(process.execPath, [SCRIPT, ...args], { cwd: root, encoding: "utf8" });
  const table = (prefix) =>
    [
      "<!-- SKILLS_CATALOG_START -->",
      "| Skill | Description | Version | Category |",
      "|---|---|---|---|",
      `| [okhp3-mermaid-fixture](${prefix}okhp3-mermaid-fixture/SKILL.md) | A | 0.1.0 | x |`,
      "<!-- SKILLS_CATALOG_END -->",
    ].join("\n");
  try {
    for (const dir of ["src/data", "skills/okhp3-mermaid-fixture", ".agents/skills"]) {
      mkdirSync(join(root, dir), { recursive: true });
    }
    writeFileSync(join(root, "src/data/skills-catalog.ts"), CATALOG_TEMPLATE);
    writeFileSync(join(root, "skills/okhp3-mermaid-fixture/SKILL.md"), skillFile());
    writeFileSync(join(root, "README.md"), table("skills/"));
    writeFileSync(join(root, "skills/README.md"), table(""));
    writeFileSync(join(root, ".agents/skills/README.md"), table("../../skills/"));

    const stale = runDefault("--check").stderr;
    for (const path of ["README.md", "skills/README.md", ".agents/skills/README.md"]) {
      assert.ok(stale.includes(`in ${path}: okhp3-mermaid-fixture 0.1.0 -> 1.2.3`), stale);
    }
    assert.equal(runDefault().status, 0);
    assert.equal(runDefault("--check").status, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
