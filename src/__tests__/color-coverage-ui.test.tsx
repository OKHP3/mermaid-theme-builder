// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ColorCoverageTable } from "@/components/ColorCoverageTable";
import { ColorSwatch } from "@/components/ColorSwatch";
import { getCapabilityById } from "@/data/mermaid-capabilities";
import { BUILTIN_PALETTES, COLOR_LABELS } from "@/lib/palettes";
import {
  COLOR_KEYS,
  MEASURED_FAMILIES,
  familiesUsing,
  familyUses,
  unusedNote,
} from "@/lib/color-coverage";

afterEach(cleanup);

// Pick pairs from the measured data, so a regenerated file cannot break these tests.
const pairs = MEASURED_FAMILIES.flatMap((family) => COLOR_KEYS.map((key) => ({ family, key })));
const used = pairs.find(({ family, key }) => familyUses(family, key))!;
const unused = pairs.find(({ family, key }) => familyUses(family, key) === false)!;

describe("color coverage accessors", () => {
  it("agree with each other for every measured pair", () => {
    for (const { family, key } of pairs) {
      expect(familiesUsing(key).includes(family)).toBe(familyUses(family, key));
    }
  });

  it("do not guess about what was not measured", () => {
    expect(familyUses("unknown", "lineColor")).toBeNull();
    expect(familyUses(used.family, "fontFamily")).toBeNull();
    expect(familiesUsing("noSuchColor")).toEqual([]);
  });
});

describe("unusedNote", () => {
  const theme = (id: string) => BUILTIN_PALETTES.find((palette) => palette.id === id)!;

  it("depends on whether the theme sets its own text color", () => {
    // A theme with a text color uses that for node text, so its primary text color does nothing.
    expect(unusedNote(theme("overkill-hill"), "primaryTextColor", "flowchart")).toBe(
      "Not used by Flowchart"
    );
    expect(unusedNote(theme("ocean-depth"), "primaryTextColor", "flowchart")).toBeUndefined();
  });

  it("names a color that no diagram type uses", () => {
    const [unused] = COLOR_KEYS.filter((key) => familiesUsing(key).length === 0);
    expect(unusedNote(theme("overkill-hill"), unused)).toBe("Not used by any diagram type");
    expect(unusedNote(theme("overkill-hill"), unused, "flowchart")).toBe(
      "Not used by any diagram type"
    );
  });

  it("says nothing without a measured diagram type", () => {
    expect(unusedNote(theme("overkill-hill"), "primaryTextColor", "unknown")).toBeUndefined();
    expect(unusedNote(theme("overkill-hill"), "primaryTextColor")).toBeUndefined();
  });
});

describe("ColorSwatch note", () => {
  const controls = (note?: string) => {
    render(
      <ColorSwatch
        color={{ key: "mainBkg", label: "An older label", value: "#123456" }}
        note={note}
        onChange={() => {}}
      />
    );
    return [
      screen.getByRole("textbox", { name: `Hex value for ${COLOR_LABELS.mainBkg}` }),
      screen.getByRole("button", { name: `Color picker for ${COLOR_LABELS.mainBkg}` }),
    ];
  };

  it("describes both controls", () => {
    for (const control of controls("Not used by Flowchart")) {
      const id = control.getAttribute("aria-describedby")!;
      expect(document.getElementById(id)?.textContent).toBe("Not used by Flowchart");
    }
  });

  it("adds no description without a note", () => {
    for (const control of controls()) expect(control.getAttribute("aria-describedby")).toBeNull();
  });
});

describe("ColorCoverageTable", () => {
  it("names the table, its scroll region, and its headers", () => {
    render(<ColorCoverageTable />);
    const name = "What each color controls";
    const table = screen.getByRole("table", { name });
    expect(screen.getByRole("region", { name }).getAttribute("tabindex")).toBe("0");
    expect(within(table).getByRole("columnheader", { name: "Lines & arrows" })).toBeTruthy();

    const { displayName } = getCapabilityById(unused.family)!;
    const row = within(table).getByRole("rowheader", { name: displayName }).closest("tr")!;
    const cells = within(row).getAllByRole("cell");
    expect(cells).toHaveLength(COLOR_KEYS.length);
    const usedCells = cells.filter((cell) => cell.textContent === "✓Used");
    const unusedCells = cells.filter((cell) => cell.textContent === "Not used");
    expect(usedCells.length + unusedCells.length).toBe(cells.length);
    expect(unusedCells.length).toBeGreaterThan(0);
  });
});
