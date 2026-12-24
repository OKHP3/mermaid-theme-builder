/**
 * E2E test: the Beta chip in the Examples sidebar and preview header.
 *
 * Mermaid 13 keeps only JSON and YAML in beta, so only their examples carry one.
 */

import { test, expect, type Locator, type Page } from "@playwright/test";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function openExamplesTab(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.clear();
    localStorage.setItem("mtb.firstVisit", "true");
    window.sessionStorage.clear();
  });
  await page.goto("/");
  await page.waitForLoadState("load");
  await page.getByRole("tab", { name: "Examples", exact: true }).first().click();
  // Wait for at least one sidebar entry to be present in the DOM.
  await page.waitForSelector("[data-example-id]", { timeout: 8000 });
}

/** Expand a section accordion by clicking its header button. */
async function expandSection(page: Page, sectionLabel: string): Promise<void> {
  await page.getByRole("button", { name: sectionLabel, exact: true }).click();
  // The entries inside the section become visible after the toggle.
}

/** The status chip inside a sidebar entry or the preview header. */
const chipIn = (parent: Locator) => parent.locator("span").filter({ hasText: /^Beta$/ });

for (const id of ["json-service-manifest", "yaml-preview-settings"]) {
  test(`${id} shows an amber Beta chip in the sidebar and the preview header`, async ({ page }) => {
    await openExamplesTab(page);
    await expandSection(page, "Specialty");

    const entry = page.locator(`[data-example-id="${id}"]`);
    await expect(chipIn(entry)).toBeVisible();
    await expect(chipIn(entry)).toHaveClass(/amber/);

    await entry.click();
    const header = page.getByText("Themed preview", { exact: true }).locator("..");
    await expect(chipIn(header)).toBeVisible();
    await expect(chipIn(header)).toHaveClass(/amber/);
  });
}

for (const [section, id] of [
  ["Flowchart & Sequence", "flowchart-mermaid-basic"],
  ["Data & Planning", "sankey-effort-to-output"],
  ["Specialty", "venn-governance-triangle"],
]) {
  test(`${id} shows no chip, because its type is out of beta`, async ({ page }) => {
    await openExamplesTab(page);
    await expandSection(page, section);

    const entry = page.locator(`[data-example-id="${id}"]`);
    await expect(entry).toBeVisible();
    await entry.click();
    const header = page.getByText("Themed preview", { exact: true }).locator("..");
    await expect(header).toBeVisible();
    await expect(chipIn(entry)).not.toBeAttached();
    await expect(chipIn(header)).not.toBeAttached();
  });
}
