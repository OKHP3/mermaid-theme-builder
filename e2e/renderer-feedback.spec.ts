import { expect, test } from "@playwright/test";

test("a diagram has a usable name and keeps the author's accessible title", async ({ page }) => {
  await page.goto("./#apply");
  const input = page.getByLabel("Mermaid diagram code input");
  const preview = page.getByRole("region", { name: "Diagram preview", exact: true });
  await input.fill("flowchart LR\nA[Draft] --> B[Review]");
  await expect(preview.getByRole("img", { name: /Draft.*Review/ })).toBeVisible();
  await input.fill("flowchart LR\naccTitle: Approval process\nA[Draft] --> B[Review]");
  await expect(preview.getByRole("img", { name: "Approval process", exact: true })).toBeVisible();
});

test("Original shows a skipped setting and clears the warning after a correction", async ({
  page,
}) => {
  await page.goto("./#apply");
  const input = page.getByLabel("Mermaid diagram code input");
  const preview = page.getByRole("region", { name: "Diagram preview", exact: true });
  const source = '%%{init: {"look":"classic"}}%%\nflowchart LR\nA[Draft] --> B[Review]';
  await input.fill(source);
  await page.getByRole("tab", { name: "original", exact: true }).click();
  const warnings = preview.locator("details").filter({ hasText: /renderer warning/i });
  await warnings.locator("summary").click();
  await expect(warnings).toContainText(/look.*ignored/i);
  await expect(input).toHaveValue(source);
  await input.fill("flowchart LR\nA[Revised] --> B[Review]");
  await expect(preview.locator("svg[role=img]")).toContainText("Revised");
  await expect(warnings).toHaveCount(0);
});
