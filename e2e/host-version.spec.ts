import { expect, test } from "@playwright/test";

test("remembers the Mermaid version of a Confluence app and themes a centered pie for it", async ({
  page,
}) => {
  // Firefox and WebKit have no permission for reading the clipboard, so keep what the app writes.
  await page.addInitScript(() => {
    navigator.clipboard.writeText = async (text) => {
      document.documentElement.dataset.copied = text;
    };
  });
  await page.goto("/mermaid-theme-builder/#apply");
  await page
    .getByLabel("Mermaid diagram code input")
    .fill('%%{init: {"pie": {"legendPosition": "center"}}}%%\npie\n  "Dogs": 3\n  "Cats": 1');
  const target = page.getByLabel("Select target renderer");
  const version = page.getByLabel("Your Confluence runs Mermaid");
  await target.selectOption("github");
  await expect(version).toHaveCount(0);

  await target.selectOption("confluence");
  await page.getByRole("button", { name: "Expand preflight report details" }).click();
  const legendInk = async () => {
    await page
      .getByRole("button", { name: /^Copy code/i })
      .first()
      .click();
    const code = await page.evaluate(() => document.documentElement.dataset.copied ?? "");
    return code.match(/"pieLegendTextColor": "([^"]+)"/)?.[1];
  };
  const unknown = await legendInk();
  const warning = page.getByText("The Mermaid version there is not confirmed");
  await expect(warning).toBeVisible();
  await version.fill("12");
  await expect(page.getByText("Not used yet. Enter all three numbers")).toBeVisible();
  await expect(warning).toBeVisible();
  await version.fill("v12.1.0");
  await expect(warning).toHaveCount(0);
  expect(await legendInk()).toBe("#ffffff");
  expect(unknown).not.toBe("#ffffff");

  await page.getByRole("button", { name: "Open Confluence export card in Reference" }).click();
  await page.getByRole("button", { name: /^Copy .*code for Confluence$/ }).click();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.copied ?? ""))
    .toContain('"pieLegendTextColor": "#ffffff"');
  await page.getByRole("tab", { name: "Apply" }).click();

  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("mtb.state.v2")))
    .toMatch(/"confluence":"v12\.1\.0"/);
  await page.reload();
  await expect(version).toHaveValue("v12.1.0");

  await page.getByRole("button", { name: "Theme a document" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Checked against Mermaid 12.1.0")).toBeVisible();
});
