import { test, expect, type Locator, type Page } from "@playwright/test";
import axe from "axe-core";
import { EXAMPLE_CATALOG } from "../src/data/example-library";
import { BUILTIN_PALETTES } from "../src/lib/palettes";

/**
 * Legibility check: measured text contrast in rendered previews.
 *
 * The sweep renders every gallery example with every built-in theme in the
 * production build and requires zero labels below WCAG AA. It is the gate that
 * catches a Mermaid upgrade or overlay change that quietly breaks a pairing.
 * See docs/legibility.md for the baseline this replaced.
 */

/**
 * Examples whose own classDef or style lines hard-code label colors. A theme
 * cannot override those, so they are checked for the opposite outcome: the
 * check must flag them when the theme background does not suit them.
 */
const HARD_CODED_LABEL_COLORS = new Set(["flowchart-theme-engine-contextual"]);

function visiblePreview(page: Page): Locator {
  return page.locator("[data-legibility-state]:visible").first();
}

/**
 * Wait for the preview to hold a measurement of the diagram on screen. The
 * preview reports "measured" only while its report matches the current source
 * and render, so a short stable window is enough to rule out a render in flight.
 */
async function settled(preview: Locator) {
  let lastKey: string | null = null;
  let stableSince = 0;
  await expect
    .poll(
      async () => {
        const state = await preview.getAttribute("data-legibility-state");
        const key = await preview.getAttribute("data-legibility-key");
        if (state !== "measured" || key !== lastKey) {
          lastKey = key;
          stableSince = Date.now();
          return false;
        }
        return Date.now() - stableSince >= 200;
      },
      { timeout: 20_000, intervals: [50] }
    )
    .toBe(true);
}

async function selectTheme(page: Page, name: string) {
  await page.locator('[role="radio"]:visible', { hasText: name }).first().click();
  await settled(visiblePreview(page));
}

async function openExample(page: Page, id: string, label: string) {
  const preview = visiblePreview(page);
  await page.getByLabel("Search examples").fill(label);
  await page.locator(`[data-example-id="${id}"]:visible`).first().click();
  await settled(preview);
  return preview;
}

async function counts(preview: Locator) {
  return {
    total: Number(await preview.getAttribute("data-legibility-total")),
    failing: Number(await preview.getAttribute("data-legibility-failing")),
    unmeasured: Number(await preview.getAttribute("data-legibility-unmeasured")),
  };
}

test.describe("legibility check", () => {
  test("Ocean Depth sequence actors are readable", async ({ page }) => {
    // Regression: dark actor labels on a dark primary fill measured 1.38:1.
    await page.goto("./#examples");
    await selectTheme(page, "Ocean Depth");
    const preview = await openExample(page, "sequence-basic", "Sequence");
    const result = await counts(preview);
    expect(result.total).toBeGreaterThan(5);
    expect(result.failing).toBe(0);
    await expect(preview.getByRole("button", { name: /all \d+ labels pass AA/i })).toBeVisible();
  });

  for (const [name, code, labels] of [
    [
      "centered pie legend",
      '---\nconfig:\n  pie:\n    legendPosition: center\n---\npie\n  "Dogs" : 386\n  "Cats" : 85\n  "Rats" : 60',
      6,
    ],
    [
      "sequence rect with no color",
      "sequenceDiagram\n  participant A\n  participant B\n  rect\n    A->>B: Ask\n    loop Retry\n      B-->>A: Reply\n    end\n  end",
      5,
    ],
  ] as const) {
    test(`a ${name} is readable in every theme`, async ({ page }) => {
      await page.goto("./#apply");
      await page.getByLabel("Mermaid diagram code input").fill(code);
      for (const palette of BUILTIN_PALETTES) {
        await selectTheme(page, palette.name);
        const result = await counts(visiblePreview(page));
        expect(result.total, palette.name).toBeGreaterThanOrEqual(labels);
        expect(result.failing, palette.name).toBe(0);
      }
    });
  }

  test("a centered pie legend is readable in the preview for a host with its own Mermaid", async ({
    page,
  }) => {
    await page.goto("./#apply");
    await page
      .getByLabel("Mermaid diagram code input")
      .fill(
        '---\nconfig:\n  pie:\n    legendPosition: center\n---\npie\n  "Dogs" : 386\n  "Cats" : 85'
      );
    await selectTheme(page, "Ocean Depth");
    for (const host of ["notion", "confluence", "m365-loop"]) {
      await page.getByLabel("Select target renderer").selectOption(host);
      await settled(visiblePreview(page));
      const result = await counts(visiblePreview(page));
      expect(result.total, host).toBeGreaterThanOrEqual(4);
      expect(result.failing, host).toBe(0);
    }
  });

  test("flags hard-coded label colors a theme cannot fix, and outlines them", async ({ page }) => {
    await page.goto("./#examples");
    await selectTheme(page, "Ocean Depth");
    const preview = await openExample(
      page,
      "flowchart-theme-engine-contextual",
      "Flowchart — OKH Process & Protocol"
    );
    const result = await counts(preview);
    expect(result.failing).toBeGreaterThan(0);
    expect(result.failing).toBeLessThan(result.total);

    await preview.getByRole("button", { name: /labels below AA/i }).click();
    const details = preview.getByRole("region", { name: "Contrast details" });
    await expect(details.locator('[data-legibility-pair="fail"]').first()).toContainText(
      "Below AA"
    );
    await expect(details).toContainText("the page color this theme declares");

    await expect(preview.locator("[data-legibility-outline]")).toHaveCount(0);
    await details.getByLabel("Outline low-contrast labels in the diagram").check();
    await expect(preview.locator("[data-legibility-outline]")).toHaveCount(result.failing);
  });

  test("simulates color vision on every preview and leaves the export alone", async ({ page }) => {
    await page.goto("./#compose");
    const preview = visiblePreview(page);
    await expect(preview).toHaveAttribute("data-legibility-state", "measured");
    await expect(preview).toHaveAttribute("data-vision-mode", "normal");

    await preview.locator("[data-legibility-panel] button").first().click();
    await preview.getByLabel("Simulate color vision").selectOption("deuteranopia");
    await expect(preview).toHaveAttribute("data-vision-mode", "deuteranopia");
    await expect(preview.locator("filter feColorMatrix")).toHaveCount(1);
    const filtered = await preview
      .locator("svg[aria-roledescription]")
      .first()
      .evaluate((svg) => getComputedStyle(svg.parentElement!.parentElement!).filter);
    expect(filtered).toContain("url(");

    // A reload returns to typical vision. The choice is never stored.
    await page.reload();
    await expect(visiblePreview(page)).toHaveAttribute("data-vision-mode", "normal");

    // The mode is shared: another tab's preview shows it too.
    const again = visiblePreview(page);
    await again.locator("[data-legibility-panel] button").first().click();
    await again.getByLabel("Simulate color vision").selectOption("protanopia");
    await page.getByRole("tab", { name: "Apply" }).first().click();
    await expect(visiblePreview(page)).toHaveAttribute("data-vision-mode", "protanopia");
    await visiblePreview(page)
      .getByRole("button", { name: /Protanopia/ })
      .click();
    await expect(visiblePreview(page)).toHaveAttribute("data-vision-mode", "normal");
  });

  test("Compose contrast grid finds a low-contrast title and fixes it in one step", async ({
    page,
  }) => {
    await page.goto("./#compose");
    await selectTheme(page, "Glee-fully");
    const section = page.getByRole("button", { name: /^Legibility/ });
    await expect(section).toContainText("AA");
    await section.click();
    const grid = page.locator("[data-contrast-grid]");
    await expect(grid.locator("[data-contrast-summary]")).toHaveText(
      "Every outlined pairing reaches AA."
    );

    // Put the title back to the brand coral, which is 3.8:1 on the cream page.
    await page.getByRole("button", { name: "Colors", exact: true }).click();
    const title = page.getByLabel("Hex value for Title color");
    await title.fill("#d94f63");
    await page.getByRole("button", { name: /^Legibility/ }).click();
    await expect(page.getByRole("button", { name: /^Legibility/ })).toContainText("3 below AA");
    await expect(grid.locator("[data-contrast-summary]")).toHaveText(
      "3 outlined pairings are below AA."
    );

    await grid.getByRole("button", { name: /^Use #/ }).click();
    await expect(grid.locator("[data-contrast-summary]")).toHaveText(
      "Every outlined pairing reaches AA."
    );
    await expect(visiblePreview(page)).toHaveAttribute("data-legibility-failing", "0");
  });
});

test.describe("legibility controls accessibility", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`contrast details and the Compose grid have no serious axe violations in ${scheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("./#compose");
      const preview = visiblePreview(page);
      await settled(preview);
      await preview.locator("[data-legibility-panel] button").first().click();
      await expect(preview.getByRole("region", { name: "Contrast details" })).toBeVisible();
      await page.getByRole("button", { name: /^Legibility/ }).click();
      await expect(page.locator("[data-contrast-grid]")).toBeVisible();

      await page.addScriptTag({ content: axe.source });
      const violations = await page.evaluate(async () => {
        const run = (window as any).axe.run;
        const panel = await run(document.querySelector("[data-legibility-panel]"));
        // The samples are colored with the theme's own values by design, so
        // their decorative "Aa" glyphs are hidden from assistive technology
        // and described in text instead.
        const grid = await run(document.querySelector("[data-contrast-grid]"));
        return [...panel.violations, ...grid.violations];
      });
      expect(
        violations.filter((v: { impact: string }) => ["critical", "serious"].includes(v.impact))
      ).toEqual([]);
    });
  }

  test("the badge, details, and simulation are operable by keyboard", async ({ page }) => {
    await page.goto("./#compose");
    const preview = visiblePreview(page);
    await settled(preview);
    const badge = preview.locator("[data-legibility-panel] button").first();
    await badge.focus();
    await page.keyboard.press("Enter");
    await expect(badge).toHaveAttribute("aria-expanded", "true");
    const select = preview.getByLabel("Simulate color vision");
    await select.focus();
    await select.selectOption("achromatopsia");
    await expect(preview).toHaveAttribute("data-vision-mode", "achromatopsia");
    const chip = preview.getByRole("button", { name: /No color/ });
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(preview).toHaveAttribute("data-vision-mode", "normal");
    await badge.focus();
    await page.keyboard.press("Enter");
    await expect(badge).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("legibility sweep", () => {
  for (const palette of BUILTIN_PALETTES) {
    test(`${palette.name}: every gallery example reaches AA`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.goto("./#examples");
      await selectTheme(page, palette.name);
      const failures: string[] = [];
      let measuredLabels = 0;
      for (const entry of EXAMPLE_CATALOG) {
        const preview = await openExample(page, entry.id, entry.label);
        const result = await counts(preview);
        measuredLabels += result.total;
        if (HARD_CODED_LABEL_COLORS.has(entry.id)) continue;
        if (result.failing > 0) failures.push(`${entry.id}: ${result.failing} of ${result.total}`);
      }
      expect(measuredLabels).toBeGreaterThan(1000);
      expect(failures, `${palette.name} labels below AA`).toEqual([]);
    });
  }
});
