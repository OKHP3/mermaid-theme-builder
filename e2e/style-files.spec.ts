import { test, expect, type Page } from "@playwright/test";
import axe from "axe-core";

async function download(page: Page, label: string) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: label, exact: true }).click(),
  ]);
  const chunks: Buffer[] = [];
  for await (const chunk of await file.createReadStream()) chunks.push(Buffer.from(chunk));
  return { name: file.suggestedFilename(), text: Buffer.concat(chunks).toString("utf8") };
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mtb.firstVisit", "true"));
  await page.goto("./#extract");
});

test("a visual style edit can travel as a separate file and rejoin without editing the diagram", async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const source = page.getByRole("textbox", { name: "Paste themed Mermaid diagram here" });
  await btn("Try a styled example").click();
  const original = await source.inputValue();
  const region = page.getByRole("region", { name: "Separate content and style" });
  await expect(region.getByText(/Exact match with the original/)).toBeVisible();
  const diagram = region.locator("svg[aria-roledescription]").first();
  await expect(diagram).toContainText("Draft");
  expect((await download(page, "Save combined Mermaid")).text).toBe(original);
  await btn("Content only").click();
  await expect(btn("Content only")).toHaveAttribute("aria-pressed", "true");
  await region.getByLabel("Replace #edf6ee").fill("#f09abc");
  await expect(btn("With style")).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() =>
      diagram.locator(".node rect").evaluateAll((els) => els.map((el) => getComputedStyle(el).fill))
    )
    .toContain("rgb(240, 154, 188)");
  const content = await download(page, "Save content");
  expect(content.name).toBe("diagram.mmd");
  expect(content.text).toContain("B -->|Revise| A");
  expect(content.text).not.toContain("linkStyle");
  const style = await download(page, "Save style file");
  expect(style.name).toBe("diagram.mermaid-style.json");
  expect(style.text).not.toContain("Publish");
  const combined = await download(page, "Save combined Mermaid");
  expect(combined.text).toBe(original.replace("#edf6ee", "#f09abc"));
  await expect(source).toHaveValue(original);
  await btn("Reset colors").click();
  expect((await download(page, "Save combined Mermaid")).text).toBe(original);
  await btn("Close style editor").click();
  await source.fill(content.text.replace("Draft", "Different"));
  await btn("Rejoin files").click();
  await page.getByRole("textbox", { name: "Matching style JSON" }).fill(style.text);
  await btn("Check and rejoin").click();
  await expect(region.getByRole("alert")).toContainText("do not match");
  await expect(btn("Save combined Mermaid")).toHaveCount(0);
  await source.fill(content.text);
  await btn("Check and rejoin").click();
  await expect(region.getByText(/Files matched and rejoined/)).toBeVisible();
  expect((await download(page, "Save combined Mermaid")).text).toBe(combined.text);
  await source.fill("flowchart LR\n X --> Y");
  await expect(region.getByText(/paste box changed/)).toBeVisible();
  expect((await download(page, "Save combined Mermaid")).text).toBe(combined.text);
});

test("working source is copied explicitly and stays unchanged on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const input = page.getByRole("textbox", { name: "Mermaid diagram code input" });
  await page.getByRole("tab", { name: "Apply", exact: true }).click();
  await page.getByRole("button", { name: "Edit diagram code" }).click();
  const code = "flowchart LR\n A --> B\n style A fill:#ffddee,stroke:#190505";
  await input.fill(code);
  await page.getByRole("tab", { name: "Extract", exact: true }).click();
  await page.getByRole("button", { name: "Use a copy from Apply" }).click();
  await page.getByRole("button", { name: "Separate style", exact: true }).click();
  const region = page.getByRole("region", { name: "Separate content and style" });
  await expect(region.locator("svg[aria-roledescription]").first()).toBeVisible();
  await region.getByText("Inspect both files").click();
  expect(await region.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(axe.source);
  const audit = await region.evaluate((el) =>
    window.axe.run(el, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    })
  );
  expect(audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  await page.getByRole("tab", { name: "Apply", exact: true }).click();
  if (!(await input.isVisible()))
    await page.getByRole("button", { name: "Edit diagram code" }).click();
  await expect(input).toHaveValue(code);
});
