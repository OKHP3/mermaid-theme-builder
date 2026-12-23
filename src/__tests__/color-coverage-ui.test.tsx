// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ColorCoverageTable } from "@/components/ColorCoverageTable";
import { ColorSwatch } from "@/components/ColorSwatch";
import { getCapabilityById } from "@/data/mermaid-capabilities";
import { COLOR_LABELS } from "@/lib/palettes";
import { COLOR_KEYS, MEASURED_FAMILIES, familiesUsing, familyUses } from "@/lib/color-coverage";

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

describe("ColorSwatch coverage note", () => {
  function swatch({ family, key }: (typeof pairs)[number]) {
    render(
      <ColorSwatch
        color={{ key, label: "An older label", value: "#123456" }}
        family={family}
        onChange={() => {}}
      />
    );
    return [
      screen.getByRole("textbox", { name: `Hex value for ${COLOR_LABELS[key]}` }),
      screen.getByRole("button", { name: `Color picker for ${COLOR_LABELS[key]}` }),
    ];
  }

  it("describes both controls when the diagram type does not use the color", () => {
    const note = `Not used by ${getCapabilityById(unused.family)!.displayName}`;
    for (const control of swatch(unused)) {
      const id = control.getAttribute("aria-describedby")!;
      expect(document.getElementById(id)?.textContent).toBe(note);
    }
  });

  it("says nothing when the diagram type uses the color", () => {
    for (const control of swatch(used)) {
      expect(control.getAttribute("aria-describedby")).toBeNull();
    }
    expect(screen.queryByText(/Not used by/)).toBeNull();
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
