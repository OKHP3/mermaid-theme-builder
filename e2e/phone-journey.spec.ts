/** The main job on a phone: paste a diagram, switch the theme, copy the code, save the picture. */
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { allowClipboard } from "./support/clipboard";

test.use({ viewport: { width: 393, height: 659 } });

test("a phone visitor pastes a diagram, switches the theme, copies it and saves an SVG", async ({
  page,
  context,
}) => {
  await allowClipboard(context);
  await page.goto("./#apply");
  const views = page.getByRole("group", { name: "Workspace focus" });
  const preview = page.locator('[id^="mermaid-preview-"] svg').first();

  await views.getByRole("button", { name: "Edit diagram code" }).click();
  await page
    .getByLabel("Mermaid diagram code input")
    .fill("flowchart LR\n  A[From a phone] --> B[Done]");
  await views.getByRole("button", { name: "Show diagram preview" }).click();
  await expect(preview).toContainText("From a phone");

  const nodeFill = () =>
    preview
      .locator(".node rect")
      .first()
      .evaluate((node) => getComputedStyle(node).fill);
  const copyCode = async () => {
    await page.getByRole("button", { name: "Styled Code" }).click();
    await expect(page.getByRole("button", { name: "Copied!" }).first()).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const before = await copyCode();
  const fillBefore = await nodeFill();
  expect(before).toContain("A[From a phone] --> B[Done]");
  expect(before).toContain("themeVariables");

  await views.getByRole("button", { name: "Choose theme" }).click();
  const other = await page.getByRole("radio", { checked: false }).first().elementHandle();
  await other!.click();
  expect(await other!.getAttribute("aria-checked")).toBe("true");
  await views.getByRole("button", { name: "Show diagram preview" }).click();
  await expect(preview).toContainText("From a phone");
  await expect.poll(nodeFill).not.toBe(fillBefore);
  await expect(page.getByRole("button", { name: "Styled Code" })).toBeVisible();
  expect(await copyCode()).not.toBe(before);

  await page.getByRole("button", { name: "Download", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: ".svg" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.svg$/);
  const svg = readFileSync((await download.path())!, "utf8");
  expect(svg).toContain("From a phone");
  const savedFill = await page.evaluate((source) => {
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = source;
    const fill = getComputedStyle(host.querySelector(".node rect")!).fill;
    host.remove();
    return fill;
  }, svg);
  expect(savedFill).toBe(await nodeFill());
});
