import { describe, expect, it } from "vitest";
import registry from "@/data/semantic-classes.json";
import {
  RENAMED_CLASSES,
  RETIRED_CLASSES,
  definedClassNames,
  oldClassNamesIn,
  renameClass,
} from "@/lib/class-renames";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { getClassDefs, getOldClassDefs } from "@/lib/theme-engine";

const palette = BUILTIN_PALETTES[0];
const roles = [...new Set(registry.map(({ id }) => id))];
const look = ({ fill, stroke, color, extra }: ReturnType<typeof getClassDefs>[number]) => ({
  fill,
  stroke,
  color,
  extra,
});

describe("the class library and the registry", () => {
  it("has exactly the registry's role names", () => {
    const names = getClassDefs(palette).map(({ name }) => name);
    expect(names).toHaveLength(new Set(names).size);
    expect([...names].sort()).toEqual([...roles].sort());
  });

  it("leaves out the names a diagram type keeps for itself", () => {
    const missing = (family: "flowchart" | "classDiagram" | "usecase") => {
      const names = getClassDefs(palette, family).map(({ name }) => name);
      return roles.filter((role) => !names.includes(role));
    };
    expect(missing("flowchart")).toEqual([]);
    expect(missing("classDiagram")).toEqual(["note"]);
    expect(missing("usecase")).toEqual(["actor", "note"]);
  });

  it("covers every old name, and offers none of them as a role", () => {
    const old = [...Object.keys(RENAMED_CLASSES), ...RETIRED_CLASSES];
    expect(getOldClassDefs(palette).map(({ name }) => name)).toEqual(old);
    expect(old.filter((name) => roles.includes(name))).toEqual([]);
    expect(Object.values(RENAMED_CLASSES).filter((name) => !roles.includes(name))).toEqual([]);
  });

  it.each(BUILTIN_PALETTES)("$id: a renamed class keeps its look", (theme) => {
    const now = getClassDefs(theme);
    const before = getOldClassDefs(theme);
    for (const [from, to] of Object.entries(RENAMED_CLASSES)) {
      expect(look(now.find(({ name }) => name === to)!)).toEqual(
        look(before.find(({ name }) => name === from)!)
      );
    }
  });
});

describe("old names in a diagram", () => {
  const diagram = `flowchart TD
  %% :::gate in a comment
  classDef gate,primary fill:#111,stroke:#222
  gate[Garden gate] --> B{Ready?}:::gate
  C[Agate]:::gateway --> D
  class B,D gate
  class C primary;`;

  it("finds each way of applying one", () => {
    expect(oldClassNamesIn(diagram)).toEqual(["gate", "primary"]);
    expect(oldClassNamesIn("flowchart TD\n  A --> B\n  class A,B slate")).toEqual(["slate"]);
    expect(oldClassNamesIn("flowchart TD\n  gate --> primary")).toEqual([]);
  });

  it("knows which ones the diagram defines", () => {
    expect([...definedClassNames(diagram)]).toEqual(["gate", "primary"]);
  });

  it("renames definitions and uses together, and nothing else", () => {
    expect(renameClass(diagram, "gate", "decision")).toBe(`flowchart TD
  %% :::gate in a comment
  classDef decision,primary fill:#111,stroke:#222
  gate[Garden gate] --> B{Ready?}:::decision
  C[Agate]:::gateway --> D
  class B,D decision
  class C primary;`);
  });

  it("renames a class whose item has the same name", () => {
    expect(renameClass("flowchart TD\n  class gate gate", "gate", "decision")).toBe(
      "flowchart TD\n  class gate decision"
    );
  });

  it.each([
    ['A["Use :::gate here"] --> B:::gate', 'A["Use :::gate here"] --> B:::decision'],
    ["A[Use :::gate here]:::gate", "A[Use :::gate here]:::decision"],
    ["A{Use :::gate here}:::gate", "A{Use :::gate here}:::decision"],
    ["A -->|a :::gate| B:::gate", "A -->|a :::gate| B:::decision"],
    ['A["two\nclass B gate\nlines"]:::gate', 'A["two\nclass B gate\nlines"]:::decision'],
  ])("leaves label text alone: %s", (line, renamed) => {
    expect(renameClass(`flowchart TD\n${line}`, "gate", "decision")).toBe(
      `flowchart TD\n${renamed}`
    );
  });

  it("does not find an old name that only a label mentions", () => {
    expect(oldClassNamesIn('flowchart TD\n  A["Use :::gate here"] --> B')).toEqual([]);
  });

  it("renames each statement on a shared line", () => {
    const line = "classDef gate fill:#111; class B gate; class A primary;class C,D gate";
    expect(renameClass(`flowchart TD\n${line}`, "gate", "decision")).toBe(
      "flowchart TD\nclassDef decision fill:#111; class B decision; class A primary;class C,D decision"
    );
    expect(oldClassNamesIn(`flowchart TD\n${line}`)).toEqual(["gate", "primary"]);
  });

  it.each([
    ['cssClass "A,B" gate', 'cssClass "A,B" decision'],
    ["class Cat:::gate {\n  +name\n}", "class Cat:::decision {\n  +name\n}"],
    ['"Notes": 10:::gate', '"Notes": 10:::decision'],
  ])("knows the forms of other diagram types: %s", (line, renamed) => {
    expect(renameClass(line, "gate", "decision")).toBe(renamed);
  });
});
