/**
 * The blueprint grid is drawn on body. A wrapper with its own background would hide it,
 * which is how it went missing before.
 */
import { expect, test, type Page } from "@playwright/test";

async function whatCoversTheGrid(page: Page, selector: string) {
  return page.locator(selector).evaluate((element) => {
    const covers: string[] = [];
    for (let node = element; node !== document.body; node = node.parentElement!) {
      if (getComputedStyle(node).backgroundColor !== "rgba(0, 0, 0, 0)")
        covers.push(node.className);
    }
    return { covers, grid: getComputedStyle(document.body).backgroundImage };
  });
}

test("the welcome screen shows the grid", async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto("");
  const welcome = '[aria-label="Choose where to start"]';
  await expect(page.locator(welcome)).toBeVisible();
  const { covers, grid } = await whatCoversTheGrid(page, welcome);
  expect(covers).toEqual([]);
  expect(grid).toContain("linear-gradient");
});

for (const tab of ["compose", "apply", "examples", "reference", "extract"]) {
  test(`the ${tab} tab shows the grid`, async ({ page }) => {
    await page.goto(`#${tab}`);
    const panel = `#tabpanel-${tab}:not([hidden])`;
    await expect(page.locator(panel)).toBeVisible();
    const { covers, grid } = await whatCoversTheGrid(page, panel);
    expect(covers).toEqual([]);
    expect(grid).toContain("linear-gradient");
  });
}

test("dark mode prints its light text on the dark page color", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mtb.firstVisit", "true"));
  await page.goto("#reference");
  await expect(page.locator("#tabpanel-reference:not([hidden])")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  const shell = page.locator(".forge-shell");
  await expect(shell).toHaveCSS("background-color", "rgb(14, 18, 27)");
  await expect(shell).toHaveCSS("color", "rgb(232, 234, 237)");
});
