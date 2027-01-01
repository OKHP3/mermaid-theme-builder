import { expect, test, type Page } from "@playwright/test";
import { allowClipboard } from "./support/clipboard";

const privateLabel = "Draft7289";
const source = `flowchart LR\n a[${privateLabel}] --> b[Original destination]`;
const currentValue = "current-apply-diagram";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const sourceInput = (page: Page) =>
  page.getByRole("textbox", { name: "Mermaid diagram code input", exact: true });
const picker = (page: Page) => page.getByRole("combobox", { name: "Preview diagram", exact: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mtb.firstVisit", "true"));
  await page.goto("./#apply");
});

test("Compose previews the current Apply diagram, updates with the theme, and switches back to examples", async ({
  page,
}) => {
  await sourceInput(page).fill(source);
  await tab(page, "Compose").click();
  const preview = page.locator(".studio-canvas svg[aria-roledescription]").first();
  const sample = await picker(page).inputValue();
  expect(sample).not.toBe(currentValue);
  await picker(page).focus();
  await page.keyboard.press("Home");
  await expect(picker(page)).toHaveValue(currentValue);
  await expect(preview).toContainText(privateLabel);
  await page.getByRole("button", { name: "Colors", exact: true }).click();
  await page.getByRole("textbox", { name: "Hex value for Node fill", exact: true }).fill("#8a1c7c");
  await expect
    .poll(() =>
      preview
        .locator(".node rect, .node path")
        .first()
        .evaluate((el) => getComputedStyle(el).fill)
    )
    .toBe("rgb(138, 28, 124)");

  await page.getByRole("button", { name: "Compare samples", exact: true }).click();
  await page.getByRole("button", { name: "Open the Sequence Diagram sample", exact: true }).click();
  await expect(picker(page)).toBeFocused();
  await expect(preview).toContainText("Bob");
  await expect(preview).not.toContainText(privateLabel);
  await picker(page).selectOption(currentValue);
  await expect(preview).toContainText(privateLabel);
  expect(await page.evaluate(() => localStorage.getItem("mtb.compose.previewSampleId"))).not.toBe(
    currentValue
  );
  await tab(page, "Apply").click();
  await expect(sourceInput(page)).toHaveValue(source);
});

test("a fresh theme starts with neutral colors and keeps the working diagram", async ({ page }) => {
  await sourceInput(page).fill(source);
  await tab(page, "Compose").click();
  await picker(page).selectOption(currentValue);
  await page.getByRole("button", { name: /Start from scratch/ }).click();
  await expect(page.getByText(/New theme with neutral colors/)).toBeVisible();
  await page.getByRole("button", { name: "Colors", exact: true }).click();
  const fill = page.getByRole("textbox", { name: "Hex value for Node fill", exact: true });
  await expect(fill).toHaveValue("#ffffff");
  await fill.fill("#bbeeff");
  await expect(page.locator(".studio-canvas svg[aria-roledescription]").first()).toContainText(
    privateLabel
  );
  await tab(page, "Apply").click();
  await expect(sourceInput(page)).toHaveValue(source);
});

test("Compose keeps the current diagram out of bootstrap and prompt clipboard output", async ({
  page,
  context,
}) => {
  await allowClipboard(context);
  await sourceInput(page).fill(source);
  await tab(page, "Compose").click();
  await picker(page).selectOption(currentValue);
  await page.getByRole("button", { name: "Export Theme", exact: true }).click();
  await page.getByRole("button", { name: "Export as Markdown", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copied!", exact: true })).toBeVisible();
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  const markdown = await clipboard();
  expect(markdown).toContain("```mermaid");
  expect(markdown).not.toContain(privateLabel);

  await page.getByRole("button", { name: "Generate Prompt Pattern", exact: true }).click();
  const prompt = page.getByRole("dialog", { name: "Generate Prompt Pattern" });
  await prompt.getByRole("button", { name: "Preview Format A scaffold", exact: true }).click();
  await expect(prompt.getByLabel("Scaffold preview for %%{init}%% directive")).not.toContainText(
    privateLabel
  );
  await prompt.getByRole("button", { name: "Copy Format A scaffold", exact: true }).click();
  await expect.poll(clipboard).not.toBe(markdown);
  expect(await clipboard()).not.toContain(privateLabel);
});

test("Compose explains empty and multiple Mermaid blocks and accepts one complete block", async ({
  page,
}) => {
  const selectCurrent = () => picker(page).locator(`option[value="${currentValue}"]`);
  await sourceInput(page).fill("");
  await tab(page, "Compose").click();
  await expect(selectCurrent()).toBeDisabled();
  await expect(selectCurrent()).toContainText("paste a diagram in Apply");

  await tab(page, "Apply").click();
  const fenced = `\`\`\`mermaid\n${source}\n\`\`\``;
  await sourceInput(page).fill(`# Notes\n\n${fenced}\n\n${fenced}`);
  await tab(page, "Compose").click();
  await expect(selectCurrent()).toBeDisabled();
  await expect(selectCurrent()).toContainText("more than one Mermaid block");

  await tab(page, "Apply").click();
  await sourceInput(page).fill(`# Notes\n\n${fenced}`);
  await tab(page, "Compose").click();
  await expect(selectCurrent()).toBeEnabled();
  await picker(page).selectOption(currentValue);
  await expect(page.locator(".studio-canvas svg[aria-roledescription]").first()).toContainText(
    privateLabel
  );
});
