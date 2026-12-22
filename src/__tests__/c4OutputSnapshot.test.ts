/**
 * Snapshot tests: exact themed output for C4 diagrams across all BRAND_PALETTES.
 *
 * Purpose
 * -------
 * The c4ThemedOutput.test.ts integration tests confirm that the %%{init} block
 * is injected and all C4 themeVariable keys (c4PersonBgColor, c4PersonBorderColor, mainBkg,
 * nodeBorder, lineColor) appear in the output — but they do NOT pin the exact
 * color values or full structure of the init directive. A subtle mutation such
 * as c4PersonBgColor receiving the wrong palette color, a key being swapped between
 * C4 fixtures, or the JSON serialisation format changing would still pass the
 * integration tests.
 *
 * These snapshot tests pin the full string output of `generateThemedCode` for
 * c4-container-learning-platform and c4-component-api-server across every
 * BRAND_PALETTE so that any unintended change to the generated init block is
 * immediately visible as a diff failure.
 *
 * To update snapshots after an intentional change to palette values or the
 * C4 family overlay in src/lib/family-theming.ts, run:
 *
 *   pnpm vitest run -u src/__tests__/c4OutputSnapshot.test.ts
 *
 * Snapshots are stored in src/__tests__/__snapshots__/c4OutputSnapshot.test.ts.snap
 */

import { describe, it, expect } from "vitest";
import { generateThemedCode, type ExportOptions } from "@/lib/theme-engine";
import { BRAND_PALETTES } from "@/lib/palettes";
import { EXAMPLE_CATALOG } from "@/data/example-library";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/**
 * The two primary C4 fixtures targeted by this task.
 * c4-dynamic-user-login is covered by c4ThemedOutput.test.ts and not snapshotted
 * here to avoid duplication; the container and component views exercise the full
 * C4 overlay (c4PersonBgColor, c4PersonBorderColor, mainBkg, nodeBorder, lineColor, titleColor).
 */
const C4_SNAPSHOT_FIXTURES = [
  { id: "c4-container-learning-platform", keyword: "C4Container" },
  { id: "c4-component-api-server", keyword: "C4Component" },
  { id: "c4-dynamic-user-login", keyword: "C4Dynamic" },
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getCatalogContent(id: string): string {
  const entry = EXAMPLE_CATALOG.find((e) => e.id === id);
  if (!entry) throw new Error(`Catalog entry not found: ${id}`);
  return entry.content;
}

function c4Options(palette: (typeof BRAND_PALETTES)[number]): ExportOptions {
  return {
    palette,
    diagramFamily: "c4Diagram",
    includeMetaComments: false,
    includeBadge: false,
  };
}

/** Pull the resolved value of a color key from a palette, falling back to "". */
function paletteColor(palette: (typeof BRAND_PALETTES)[number], key: string): string {
  return palette.colors.find((c) => c.key === key)?.value ?? "";
}

// ---------------------------------------------------------------------------
// 1. Snapshot per palette — pins the full %%{init} block structure
//    Catches: wrong color values, key renames, JSON format changes
// ---------------------------------------------------------------------------

for (const fixture of C4_SNAPSHOT_FIXTURES) {
  const content = getCatalogContent(fixture.id);

  describe(`C4 snapshot — ${fixture.id} (${fixture.keyword})`, () => {
    for (const palette of BRAND_PALETTES) {
      it(`palette "${palette.name}" (id: ${palette.id}) matches snapshot`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toMatchSnapshot();
      });
    }
  });
}

// ---------------------------------------------------------------------------
// 2. Cross-palette uniqueness — no two palettes produce identical C4 output
//    Catches: palette-selection logic returning the same result for all inputs
// ---------------------------------------------------------------------------

for (const fixture of C4_SNAPSHOT_FIXTURES) {
  const content = getCatalogContent(fixture.id);

  describe(`C4 uniqueness — ${fixture.id} outputs are distinct per palette`, () => {
    it("all BRAND_PALETTE outputs are unique", () => {
      const outputs = BRAND_PALETTES.map((p) => generateThemedCode(content, c4Options(p)));
      for (let i = 0; i < outputs.length; i++) {
        for (let j = i + 1; j < outputs.length; j++) {
          expect(
            outputs[i],
            `${fixture.id}: palette "${BRAND_PALETTES[i].name}" and "${BRAND_PALETTES[j].name}" produced identical output`
          ).not.toBe(outputs[j]);
        }
      }
    });
  });
}

// ---------------------------------------------------------------------------
// 3. Structural invariants — C4 overlay keys resolve from the correct palette
//    colors (mirrors the mapping in src/lib/family-theming.ts, case "c4Diagram")
//
//    c4PersonBgColor    → primaryColor
//    c4PersonBorderColor → primaryBorderColor
//    mainBkg      → mainBkg
//    nodeBorder   → nodeBorder
//    lineColor    → lineColor
//    titleColor   → titleColor
// ---------------------------------------------------------------------------

for (const fixture of C4_SNAPSHOT_FIXTURES) {
  const content = getCatalogContent(fixture.id);

  describe(`C4 overlay invariants — ${fixture.id}`, () => {
    for (const palette of BRAND_PALETTES) {
      it(`"${palette.name}": c4PersonBgColor = primaryColor`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toContain(`"c4PersonBgColor": "${paletteColor(palette, "primaryColor")}"`);
      });

      it(`"${palette.name}": c4PersonBorderColor = primaryBorderColor`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toContain(
          `"c4PersonBorderColor": "${paletteColor(palette, "primaryBorderColor")}"`
        );
      });

      it(`"${palette.name}": mainBkg = mainBkg palette key`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toContain(`"mainBkg": "${paletteColor(palette, "mainBkg")}"`);
      });

      it(`"${palette.name}": nodeBorder = nodeBorder palette key`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toContain(`"nodeBorder": "${paletteColor(palette, "nodeBorder")}"`);
      });

      it(`"${palette.name}": lineColor = lineColor palette key`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toContain(`"lineColor": "${paletteColor(palette, "lineColor")}"`);
      });

      it(`"${palette.name}": titleColor = titleColor palette key`, () => {
        const output = generateThemedCode(content, c4Options(palette));
        expect(output).toContain(`"titleColor": "${paletteColor(palette, "titleColor")}"`);
      });
    }
  });
}

// ---------------------------------------------------------------------------
// 4. Cross-palette isolation — no C4 output contains another palette's colors
//    Catches: palette leak (palette B's C4 overlay color appearing in palette A's output)
// ---------------------------------------------------------------------------

const C4_OVERLAY_ISOLATION_KEYS = [
  { overlayKey: "c4PersonBgColor", paletteKey: "primaryColor" },
  { overlayKey: "c4PersonBorderColor", paletteKey: "primaryBorderColor" },
  { overlayKey: "mainBkg", paletteKey: "mainBkg" },
  { overlayKey: "nodeBorder", paletteKey: "nodeBorder" },
  { overlayKey: "lineColor", paletteKey: "lineColor" },
  { overlayKey: "titleColor", paletteKey: "titleColor" },
] as const;

for (const fixture of C4_SNAPSHOT_FIXTURES) {
  const content = getCatalogContent(fixture.id);

  describe(`C4 palette isolation — ${fixture.id}`, () => {
    for (const palette of BRAND_PALETTES) {
      for (const { overlayKey, paletteKey } of C4_OVERLAY_ISOLATION_KEYS) {
        it(`"${palette.name}" ${overlayKey} does not appear in any other palette's output`, () => {
          const ownColor = paletteColor(palette, paletteKey);

          for (const other of BRAND_PALETTES) {
            if (other.id === palette.id) continue;
            const otherColor = paletteColor(other, paletteKey);
            if (otherColor === ownColor) continue; // equal colors — skip
            const otherOutput = generateThemedCode(content, c4Options(other));
            expect(
              otherOutput,
              `${fixture.id}: palette "${other.name}" output contains ${overlayKey} from "${palette.name}" (${ownColor})`
            ).not.toContain(`"${overlayKey}": "${ownColor}"`);
          }
        });
      }
    }
  });
}

// ---------------------------------------------------------------------------
// 5. Diagram body integrity — C4 keywords survive in the output unchanged
// ---------------------------------------------------------------------------

describe("C4 snapshot — diagram body preserved", () => {
  for (const fixture of C4_SNAPSHOT_FIXTURES) {
    const content = getCatalogContent(fixture.id);

    it(`${fixture.id}: ${fixture.keyword} keyword survives for every palette`, () => {
      for (const palette of BRAND_PALETTES) {
        const output = generateThemedCode(content, c4Options(palette));
        expect(
          output,
          `Palette "${palette.name}" dropped ${fixture.keyword} from ${fixture.id}`
        ).toContain(fixture.keyword);
      }
    });
  }
});

// ---------------------------------------------------------------------------
// 6. customThemeName — meta comment carries the custom name for C4 output
//
// c4Diagram is not in BADGE_SAFE_FAMILIES so the badge node is never emitted.
// The only deterministic vector for customThemeName in generateThemedCode is
// the meta-comment block (%%{init} itself does not include the name).
// Meta comments include a live timestamp so a full toMatchSnapshot() is not
// stable — instead we target exactly the "%%\ Theme:" line which is
// timestamp-free and directly encodes the custom name.
//
// Catches: customThemeName being silently dropped, name escaping changing, or
// the %% Theme comment being removed from buildMetaComments.
// ---------------------------------------------------------------------------

const C4_CUSTOM_THEME_NAME = "My Forge Theme";

describe(`C4 customThemeName — "%% Theme:" line reflects "${C4_CUSTOM_THEME_NAME}"`, () => {
  for (const fixture of C4_SNAPSHOT_FIXTURES) {
    const content = getCatalogContent(fixture.id);

    for (const palette of BRAND_PALETTES) {
      it(`${fixture.id} / "${palette.name}": %% Theme: contains custom name`, () => {
        const output = generateThemedCode(content, {
          ...c4Options(palette),
          includeMetaComments: true,
          customThemeName: C4_CUSTOM_THEME_NAME,
        });
        const themeLine = output.split("\n").find((l) => l.startsWith("%% Theme:"));
        expect(themeLine).toBe(`%% Theme: ${C4_CUSTOM_THEME_NAME}`);
      });
    }
  }
});

describe(`C4 customThemeName — "%% Theme:" line reflects palette name when customThemeName is empty`, () => {
  for (const fixture of C4_SNAPSHOT_FIXTURES) {
    const content = getCatalogContent(fixture.id);

    for (const palette of BRAND_PALETTES) {
      it(`${fixture.id} / "${palette.name}": %% Theme: falls back to palette name`, () => {
        const output = generateThemedCode(content, {
          ...c4Options(palette),
          includeMetaComments: true,
        });
        const themeLine = output.split("\n").find((l) => l.startsWith("%% Theme:"));
        expect(themeLine).toBe(`%% Theme: ${palette.name}`);
      });
    }
  }
});
