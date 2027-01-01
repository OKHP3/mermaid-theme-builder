import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { allowClipboard } from "./support/clipboard";

test("Reference opens the guide with a working sample, brief and agent instructions", async ({
  page,
  context,
}) => {
  await allowClipboard(context);
  await page.goto("./#reference");
  const [guide] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("link", { name: /Visual guide/ }).click(),
  ]);
  await expect(guide).toHaveURL(/\/guide\/$/);
  await expect(guide.getByRole("heading", { level: 1 })).toHaveText("Keep the return arrow.");
  await guide.getByRole("button", { name: "Forest Sage" }).click();
  await expect(guide.locator("#sample")).toHaveAttribute("src", "forest.jpg");
  await expect(guide.locator("#brief")).toContainText("Forest Sage for GitHub");
  // Windows supplies CRLF on clipboard reads even when the source uses LF.
  const readClipboard = async () =>
    (await guide.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
  await guide.getByRole("button", { name: "Copy diagram" }).click();
  const diagram = await readClipboard();
  expect(diagram).toContain("B -->|Revise| A");
  await guide.getByRole("button", { name: "Copy practice chapter" }).click();
  const chapter = await readClipboard();
  const sample = await guide.request.get(new URL("review.md", guide.url()).href);
  expect(chapter.trim()).toBe((await sample.text()).replace(/\r\n/g, "\n").trim());
  expect(chapter).toContain(diagram);
  await guide.getByRole("combobox", { name: "Task" }).selectOption("split");
  await expect(guide.getByRole("combobox", { name: "Theme", exact: true })).toBeDisabled();
  await guide.getByRole("button", { name: "Copy brief" }).click();
  expect(await readClipboard()).toContain("unchanged round trip");
  const instructions = await guide.request.get(new URL("../llms.txt", guide.url()).href);
  expect(await instructions.text()).toContain("Check only");

  await page.bringToFront();
  await page.getByRole("tab", { name: "Apply", exact: true }).click();
  await page.getByRole("button", { name: "Theme a document" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Markdown source" }).fill(chapter);
  await dialog.getByRole("combobox", { name: "Document destination" }).selectOption("github");
  await dialog.getByRole("button", { name: "Check diagrams" }).click();
  await expect(dialog.getByLabel("Include diagram 1")).toBeChecked();
  await expect(dialog.getByText("Unavailable at destination", { exact: true })).toBeVisible();
});

test("the visual guide stays readable on a phone without clipboard permissions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined })
  );
  await page.goto("./guide/");
  await page.getByRole("button", { name: "Copy diagram" }).click();
  await expect(page.getByRole("status")).toContainText("Text selected");
  expect(await page.evaluate(() => window.getSelection()?.toString())).toContain("Revise");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect(
    await page.evaluate(() => [...document.images].every((image) => image.naturalWidth > 0))
  ).toBe(true);
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () =>
    (await window.axe.run()).violations.map(({ id, nodes }) => [
      id,
      nodes.map((node) => node.target),
    ])
  );
  expect(violations).toEqual([]);
});
