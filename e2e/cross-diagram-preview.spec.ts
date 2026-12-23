import { test, expect, type Page } from "@playwright/test";
import axe from "axe-core";
import { createGovernanceProfile } from "../src/lib/governance-profile";
import { BRAND_PALETTES } from "../src/lib/palettes";
import { prepareThemeLibrary } from "../src/lib/theme-library";

const source = "\nflowchart LR\n A[Original source] --> B[Keep until replaced]\n";
const theme = createGovernanceProfile({
  id: "gallery-theme",
  name: "Documentation theme",
  colors: BRAND_PALETTES[0].colors,
  rendererTarget: "github",
  outputFormat: "frontmatter",
  outputFormatOverridden: true,
});

async function seed(page: Page) {
  const result = prepareThemeLibrary(null);
  if (!result.ok) throw new Error(result.error);
  result.state.themes = [theme];
  result.state.revision = 1;
  result.state.editorSession = {
    inputCode: source,
    activeThemeId: theme.id,
    selectedPaletteId: BRAND_PALETTES[0].id,
    preferences: {},
  };
  await page.addInitScript((state) => {
    if (localStorage.getItem("gallery-test-seeded")) return;
    localStorage.setItem("mtb.firstVisit", "true");
    localStorage.setItem("mtb.state.v2", JSON.stringify(state));
    localStorage.setItem("mtb.compose.previewSampleId", "class-mermaid-basic");
    localStorage.setItem("gallery-test-seeded", "true");
  }, result.state);
  await page.goto("./#compose");
  await expect(page.getByRole("region", { name: "Theme library status" })).toContainText(
    "Saved on this browser"
  );
}

async function preview(page: Page) {
  const svg = page.locator(".studio-canvas svg[aria-roledescription]").first();
  await expect(svg).toBeVisible();
  return svg;
}

test.use({ screenshot: "only-on-failure", trace: "retain-on-failure" });

test("sheet draws every diagram type, follows a color change, and leaves source and saved theme intact", async ({
  page,
}) => {
  test.slow();
  await seed(page);
  const picker = page.getByRole("combobox", { name: "Preview diagram", exact: true });
  await expect(picker).toHaveValue("class-mermaid-basic");
  const sheet = page.getByRole("region", { name: "Cross-diagram sample gallery" });
  await expect(sheet).toHaveCount(0);
  await page.getByRole("button", { name: "Compare samples", exact: true }).click();

  const pictures = sheet.locator("[data-state]");
  const total = await pictures.count();
  expect(total).toBeGreaterThan(30);
  await expect(sheet.locator('[data-state="drawn"]')).toHaveCount(total, { timeout: 30_000 });
  await expect(sheet).toContainText("External renderer not validated");
  await expect(sheet).toContainText("GitHub");

  const nodeFill = () =>
    sheet
      .locator(".theme-sheet-card")
      .filter({ has: page.getByRole("button", { name: "Open the Flowchart sample" }) })
      .locator(".node rect, .node path")
      .first()
      .evaluate((shape) => getComputedStyle(shape).fill);
  const before = await nodeFill();
  await page.getByRole("button", { name: "Colors", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Hex value for Main background", exact: true })
    .fill("#8a1c7c");
  await expect.poll(nodeFill).toBe("rgb(138, 28, 124)");
  expect(before).not.toBe("rgb(138, 28, 124)");

  await page.getByRole("button", { name: "Close comparison", exact: true }).click();
  await expect(picker).toHaveValue("class-mermaid-basic");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mtb.state.v2")!));
  expect(saved.themes).toEqual([theme]);
  expect(saved.editorSession.inputCode).toBe(source);
  expect(saved.editorSession.activeThemeId).toBe(theme.id);
});

test("a card opens its sample at full size and moves focus to the picker", async ({ page }) => {
  await seed(page);
  const picker = page.getByRole("combobox", { name: "Preview diagram", exact: true });
  for (const [name, expectedText] of [
    ["Sequence Diagram", "Bob"],
    ["ER Diagram", "CUSTOMER"],
  ]) {
    await page.getByRole("button", { name: "Compare samples", exact: true }).click();
    await page.getByRole("button", { name: `Open the ${name} sample` }).click();
    await expect(page.getByRole("region", { name: "Cross-diagram sample gallery" })).toHaveCount(0);
    await expect(picker).toBeFocused();
    await expect(await preview(page)).toContainText(expectedText);
    await expect(page.locator(".studio-canvas svg[aria-roledescription]")).toHaveCount(1);
    await expect(page.locator(".studio-preview")).not.toContainText("Render Error");
  }
});

test("theme export and Use with my diagram keep the original source", async ({ page }) => {
  await seed(page);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON", exact: true }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  if (!stream) throw new Error("Theme export stream missing");
  let exported = "";
  for await (const chunk of stream) exported += chunk.toString();
  expect(JSON.parse(exported)).toMatchObject({
    name: theme.name,
    colors: theme.colors,
    rendererTarget: "github",
    outputFormat: "frontmatter",
  });
  expect(exported).not.toContain("Original source");

  await page.getByRole("button", { name: "Compare samples", exact: true }).click();
  await page.getByRole("button", { name: "Use with my diagram" }).click();
  await expect(page.getByRole("textbox", { name: "Mermaid diagram code input" })).toHaveValue(
    source
  );
});

test("next-diagram action selects existing source without mutating it or the saved theme", async ({
  page,
}) => {
  await seed(page);
  await page.getByRole("button", { name: "Use theme", exact: true }).click();
  const input = page.getByRole("textbox", { name: "Mermaid diagram code input" });
  await page.getByRole("button", { name: "Paste next diagram", exact: true }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(source);
  expect(
    await input.evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd])
  ).toEqual([0, source.length]);
  await input.fill("sequenceDiagram\n Alice->>Bob: Reuse this theme");
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("mtb.state.v2")!).editorSession.inputCode)
    )
    .toContain("Reuse this theme");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mtb.state.v2")!));
  expect(saved.themes).toEqual([theme]);
  expect(saved.editorSession.activeThemeId).toBe(theme.id);
  await page.reload();
  await expect(input).toContainText("Reuse this theme");
});

test("gallery is keyboard-operable and fits a narrow viewport without serious accessibility findings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await seed(page);
  await page.getByRole("button", { name: "Compare samples", exact: true }).click();
  const gallery = page.getByRole("region", { name: "Cross-diagram sample gallery" });
  const samples = gallery.getByRole("group", { name: "Preview samples" }).getByRole("button");
  await samples.nth(0).focus();
  await page.keyboard.press("Tab");
  await expect(samples.nth(1)).toBeFocused();
  await expect(gallery.locator('[data-state="drawn"]').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  );
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(
    async () => (await (window as any).axe.run(document.querySelector(".theme-sheet"))).violations
  );
  expect(
    violations.filter((v: { impact: string }) => ["critical", "serious"].includes(v.impact))
  ).toEqual([]);
  await samples.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(gallery).toHaveCount(0);
  await preview(page);
});

test("mobile Theme focus closes comparison and restores the editor without changing data", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page);
  const compare = page.getByRole("button", { name: "Compare samples", exact: true });
  await compare.click();
  await page.getByRole("button", { name: "Edit theme settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Edit your theme", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Cross-diagram sample gallery" })).toHaveCount(0);
  await page.getByRole("button", { name: "Preview sample diagram", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Preview diagram", exact: true })).toBeVisible();
  await expect(compare).not.toHaveAttribute("aria-controls", "compose-cross-diagram-gallery");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mtb.state.v2")!));
  expect(saved.themes).toEqual([theme]);
  expect(saved.editorSession.inputCode).toBe(source);
});
