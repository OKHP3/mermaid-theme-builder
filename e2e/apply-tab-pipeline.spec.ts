/**
 * E2E tests for the core Apply Tab pipeline: paste → detect → theme → export.
 *
 * Covers the highest-impact untested path identified in TD-01 of
 * docs/technical-debt-register.md:
 *   1. Paste Mermaid code → family auto-detected and chip updated
 *   2. Paste code → "Styled Code" button flashes "Copied!" on click
 *   3. Paste code → clipboard contains themed %%{init}%% block after copy
 *   4. Switch palette → clipboard output reflects the new palette's colors
 *   5. Paste code → Download menu → .mermaid file download fires
 *   6. Paste code → Download menu → .theme.json file download fires
 *   7. Paste sequence diagram → chip detects "Sequence Diagram" family
 *
 * Strategy:
 *   - Seed localStorage via addInitScript() before React initialises to
 *     avoid races with the default first render.
 *   - Navigate to #apply after load so tests are not coupled to the default
 *     landing tab.
 *   - Grant clipboard-read and clipboard-write permissions at the context
 *     level for tests that verify copied text.
 *   - Use page.waitForEvent("download") for download assertions so no
 *     actual file I/O is required.
 */

import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FLOWCHART = "flowchart TD\n  A[Start] --> B[End]";
const SEQUENCE = "sequenceDiagram\n  Alice->>Bob: Hello";
const XYCHART = `xychart-beta
  title "Sales"
  x-axis [Jan, Feb, Mar]
  y-axis "Revenue" 0 --> 100
  bar [30, 50, 70]
  line [20, 40, 60]`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Navigate to the Apply tab from a fresh page load. */
async function gotoApply(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.clear();
    localStorage.setItem("mtb.firstVisit", "true");
    window.sessionStorage.clear();
  });
  await page.goto("/");
  await page.waitForLoadState("load");
  await page.getByRole("tab", { name: "Apply" }).first().click();
  // Wait for the diagram code input to be visible before interacting.
  await page.getByLabel("Mermaid diagram code input").waitFor({ state: "visible" });
}

/** Clear the input and type (fill) new diagram code. */
async function pasteDiagram(page: Page, code: string) {
  const input = page.getByLabel("Mermaid diagram code input");
  await input.fill(code);
}

// ---------------------------------------------------------------------------
// Test 1 — paste flowchart → family chip shows "Flowchart"
// ---------------------------------------------------------------------------

test("paste flowchart → family chip auto-detects 'Flowchart'", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  // The family chip button's visible text is exactly the detected label.
  // For a flowchart diagram, the detector returns label "Flowchart".
  await expect(
    page
      .locator("button")
      .filter({ hasText: /^Flowchart$/ })
      .first()
  ).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// Test 2 — "Styled Code" button flashes "Copied!" after click
// ---------------------------------------------------------------------------

test("'Styled Code' button flashes 'Copied!' after click", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  const styledCodeBtn = page.getByRole("button", { name: "Styled Code" });
  await expect(styledCodeBtn).toBeVisible();
  await expect(styledCodeBtn).toBeEnabled();

  await styledCodeBtn.click();

  // Button should immediately show "Copied!".
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });

  // After the 2 s timeout the button reverts to "Styled Code".
  await expect(page.getByRole("button", { name: "Styled Code" })).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// Test 3 — clipboard contains %%{init}%% themed block after copy
// ---------------------------------------------------------------------------

test("clipboard contains %%{init}%% themed Mermaid block after 'Styled Code' click", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  await page.getByRole("button", { name: "Styled Code" }).click();
  await page.getByRole("button", { name: /Copied!/ }).waitFor({ state: "visible" });

  // Windows clipboard transport uses CRLF; compare the exported content independent of line endings.
  const clipText = (await page.evaluate(() => navigator.clipboard.readText())).replace(
    /\r\n/g,
    "\n"
  );
  expect(clipText).toContain("%%{init:");
  expect(clipText).toContain("flowchart");
  // Themed output embeds themeVariables.
  expect(clipText).toContain("themeVariables");
});

// ---------------------------------------------------------------------------
// Test 4 — switching palette changes the themed output in the clipboard
// ---------------------------------------------------------------------------

test("switching palette changes the themed output copied to clipboard", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  // Copy with the default (first) palette.
  await page.getByRole("button", { name: "Styled Code" }).click();
  await page.getByRole("button", { name: /Copied!/ }).waitFor({ state: "visible" });
  const firstOutput = await page.evaluate(() => navigator.clipboard.readText());
  expect(firstOutput).toContain("%%{init:");

  // Wait for the button to revert so the second click is clean.
  await page.getByRole("button", { name: "Styled Code" }).waitFor({ state: "visible" });

  // Click the second brand palette tile in the Apply tab palette selector.
  // The tiles use id="apply-palette-tile-<paletteId>" and role="radio".
  const paletteTiles = page.locator('[role="radio"][id^="apply-palette-tile-"]');
  const tileCount = await paletteTiles.count();
  expect(tileCount).toBeGreaterThanOrEqual(2);

  // Click the second tile (index 1) — guaranteed to differ from the first.
  await paletteTiles.nth(1).click();

  // Copy again with the new palette.
  await page.getByRole("button", { name: "Styled Code" }).click();
  await page.getByRole("button", { name: /Copied!/ }).waitFor({ state: "visible" });
  const secondOutput = await page.evaluate(() => navigator.clipboard.readText());
  expect(secondOutput).toContain("%%{init:");

  // The two outputs should differ — the palette colors are embedded in the
  // %%{init}%% block, so a palette switch always produces different text.
  expect(firstOutput).not.toBe(secondOutput);
});

// ---------------------------------------------------------------------------
// Test 5 — Download menu → .mermaid file download fires
// ---------------------------------------------------------------------------

test("Download → .mermaid triggers a file download with a .mermaid filename", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  // Open the download menu.
  const downloadBtn = page.getByRole("button", { name: "Download" });
  await expect(downloadBtn).toBeEnabled();
  await downloadBtn.click();

  // The menu item text is ".mermaid" (from DOWNLOAD_LABELS).
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: ".mermaid" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/\.mermaid$/);
});

// ---------------------------------------------------------------------------
// Test 6 — Download menu → .theme.json file download fires
// ---------------------------------------------------------------------------

test("Download → .theme.json triggers a file download with a .json filename", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  await page.getByRole("button", { name: "Download" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: ".theme.json" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/\.json$/);
});

// ---------------------------------------------------------------------------
// Test 8 — "Markdown" copy button copies a fenced code block to clipboard
// ---------------------------------------------------------------------------

test("'Markdown' copy button copies a ```mermaid fenced block with %%{init}%% to clipboard", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  const markdownBtn = page.getByRole("button", { name: "Markdown" });
  await expect(markdownBtn).toBeVisible();
  await expect(markdownBtn).toBeEnabled();
  await markdownBtn.click();

  // Button should flash "Copied!" immediately.
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });

  // Windows clipboard transport uses CRLF; compare the exported content independent of line endings.
  const clipText = (await page.evaluate(() => navigator.clipboard.readText())).replace(
    /\r\n/g,
    "\n"
  );

  // Must contain the fenced Mermaid code block.
  expect(clipText).toContain("```mermaid");

  // The %%{init: block carries the palette theme variables — this is the
  // critical regression check: if generateMarkdownExport drops the init
  // directive the diagram will render without the chosen theme.
  expect(clipText).toContain("%%{init:");

  // The original diagram source must survive inside the fenced block.
  expect(clipText).toContain("flowchart TD");
});

// ---------------------------------------------------------------------------
// Test 8b — YAML format toggle → Markdown copy preserves frontmatter
// ---------------------------------------------------------------------------

test("'Markdown' copy preserves YAML frontmatter when the YAML format is selected", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  const yamlButton = page.getByRole("button", { name: "YAML" });
  await expect(yamlButton).toBeVisible();
  await yamlButton.click();
  await expect(yamlButton).toHaveAttribute("aria-pressed", "true");

  const markdownBtn = page.getByRole("button", { name: "Markdown" });
  await expect(markdownBtn).toBeEnabled();
  await markdownBtn.click();
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });

  // Windows clipboard transport uses CRLF; compare the exported content independent of line endings.
  const clipText = (await page.evaluate(() => navigator.clipboard.readText())).replace(
    /\r\n/g,
    "\n"
  );

  expect(clipText).toContain("```mermaid");
  expect(clipText).toContain("---\nconfig:\n  theme: base");
  expect(clipText).toContain("themeVariables:");
  expect(clipText).toContain("flowchart TD");
  expect(clipText).not.toContain("%%{init:");
});

// ---------------------------------------------------------------------------
// Test 9 — Download menu → .md file contains fenced code block + %%{init}%%
// ---------------------------------------------------------------------------

test("Download → .md file contains a ```mermaid fenced block with %%{init}%% metadata", async ({
  page,
}) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  // Open the download menu.
  const downloadBtn = page.getByRole("button", { name: "Download" });
  await expect(downloadBtn).toBeEnabled();
  await downloadBtn.click();

  // The menu item for Markdown shows the label ".md" (from DOWNLOAD_LABELS).
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: ".md" }).click();
  const download = await downloadPromise;

  // 1. Filename must end in .md.
  expect(download.suggestedFilename()).toMatch(/\.md$/);

  // 2. File content must contain a fenced ```mermaid code block.
  //    generateMarkdownExport always wraps the themed code in:
  //      ```mermaid
  //      %%{init: ...}%%
  //      <diagram code>
  //      ```
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const content = readFileSync(filePath!, "utf8");

  expect(content).toContain("```mermaid");

  // 3. The %%{init}%% directive must be present — this is the critical
  //    palette metadata that applies the theme.  A regression in
  //    generateMarkdownExport that drops the init block would be caught here.
  expect(content).toContain("%%{init:");

  // 4. The original diagram code must survive inside the block.
  expect(content).toContain("flowchart TD");
});

// ---------------------------------------------------------------------------
// Test 7 — paste sequence diagram → chip detects "Sequence Diagram"
// ---------------------------------------------------------------------------

test("paste sequenceDiagram → family chip shows 'Sequence Diagram'", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, SEQUENCE);

  await expect(
    page
      .locator("button")
      .filter({ hasText: /^Sequence Diagram$/ })
      .first()
  ).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// Test 9b — xychart → the first series uses the theme's accent
// ---------------------------------------------------------------------------

test("xychart preview draws its first series in the theme's accent", async ({ page }) => {
  await gotoApply(page);

  // Chart colors start from the line color, which shows on the theme's own page.
  await page.locator("#apply-palette-tile-ocean-depth").click();
  await pasteDiagram(page, XYCHART);

  const themedPreview = page.locator(
    'section[aria-label="Diagram preview"] [id^="mermaid-preview-"]'
  );
  const xychartSvg = themedPreview.locator('svg[aria-roledescription="xychart"]');
  await expect(xychartSvg).toBeVisible({ timeout: 10000 });
  const firstBar = xychartSvg.locator(".bar-plot-0 rect").first();
  await expect(firstBar).toBeVisible({ timeout: 10000 });

  const firstBarFill = await firstBar.getAttribute("fill");
  expect(firstBarFill?.toLowerCase()).toBe("#2563eb");
});

test("sequence preview renders with the selected palette styles", async ({ page }) => {
  await gotoApply(page);
  await page.locator("#apply-palette-tile-ocean-depth").click();
  await pasteDiagram(page, SEQUENCE);

  const themedPreview = page.locator(
    'section[aria-label="Diagram preview"] [id^="mermaid-preview-"]'
  );
  const sequenceSvg = themedPreview.locator('svg[aria-roledescription="sequence"]');
  await expect(sequenceSvg).toBeVisible({ timeout: 10000 });

  // Sequence diagrams use Mermaid's family-specific CSS selectors rather than
  // flowchart node attributes, so assert the computed styles users see.
  const actor = sequenceSvg.locator(".actor-top rect.actor").first();
  await expect(actor).toBeVisible();
  // The theme's node fill. Its dark primary color cannot carry the theme's dark text.
  await expect(actor).toHaveCSS("fill", "rgb(219, 234, 254)");
  await expect(actor).toHaveCSS("stroke", "rgb(13, 48, 96)");
  await expect(sequenceSvg.locator(".actor-top text").first()).toHaveCSS("fill", "rgb(61, 57, 55)");

  const messageLine = sequenceSvg.locator("line.messageLine0").first();
  await expect(messageLine).toHaveCount(1);
  await expect(messageLine).toHaveCSS("stroke", "rgb(37, 99, 235)");
});

// ---------------------------------------------------------------------------
// Test 10 — Live Editor button opens mermaid.live in a new tab
// ---------------------------------------------------------------------------

test("Live Editor button opens mermaid.live in a new tab", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  const liveEditorBtn = page.getByRole("button", { name: "Live Editor" });
  await expect(liveEditorBtn).toBeVisible();
  await expect(liveEditorBtn).toBeEnabled();

  // window.open(..., "_blank", "noopener,noreferrer") triggers a Playwright popup event.
  const popupPromise = page.waitForEvent("popup");
  await liveEditorBtn.click();
  const popup = await popupPromise;

  // The URL is built synchronously in openInLiveEditor() before window.open is called,
  // so the popup already has the full mermaid.live URL on navigation start.
  await popup.waitForLoadState("domcontentloaded");
  expect(popup.url()).toMatch(/^https:\/\/mermaid\.live/);
});

test("an edit to the styled code reaches the preview, the SVG and the Live Editor", async ({
  page,
}) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);
  await page.locator('[data-preview-mode="code"]').click();
  await page.getByTitle("Edit the styled code before copying").click();
  const editor = page.getByLabel("Styled code output — edit before copying");
  await editor.fill((await editor.inputValue()).replace("Start", "Edited"));

  await page.locator('[data-preview-mode="themed"]').click();
  await expect(page.getByText("Edited", { exact: true }).first()).toBeVisible();

  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: /^Download/ })
    .first()
    .click();
  await page.getByRole("button", { name: /\.svg/i }).first().click();
  expect(readFileSync(await (await download).path(), "utf8")).toContain("Edited");

  // Read the link instead of following it, so this test needs no network.
  await page.evaluate(() => {
    window.open = (url) => ((document.body.dataset.opened = String(url)), null);
  });
  await page.getByRole("button", { name: "Live Editor" }).click();
  const link = await page.locator("body").getAttribute("data-opened");
  const state = link!.split("base64:")[1];
  expect(Buffer.from(state, "base64url").toString("utf8")).toContain("Edited");
});

// ---------------------------------------------------------------------------
// Test 11 — Download .md with a custom theme name: heading and attribution use
//            the custom name, not the default palette name
// ---------------------------------------------------------------------------

test("Download → .md heading carries the custom theme name and shows 'Custom — based on'", async ({
  page,
}) => {
  // The user-entered theme name is stored as `n` in the persisted state blob
  // (key: "mtb.state.v1").  Seed it via addInitScript so it is present before
  // React initialises — the same pattern used in my-theme-slots.spec.ts.
  const CUSTOM_NAME = "My Custom Theme";

  await page.addInitScript(
    ({
      stateKey,
      stateValue,
      firstVisitKey,
    }: {
      stateKey: string;
      stateValue: string;
      firstVisitKey: string;
    }) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem(firstVisitKey, "true");
      localStorage.setItem(stateKey, stateValue);
    },
    {
      stateKey: "mtb.state.v1",
      stateValue: JSON.stringify({
        schemaVersion: 1,
        firstVisitComplete: true,
        // Pin to the first built-in brand palette so Theme ID and Version
        // assertions are deterministic across runs.
        selectedPaletteId: "overkill-hill",
        // myThemeSlots must be present (even as an empty array) for the
        // hydration effect to enter the slot-ID branch. Without it the entire
        // block is skipped and activeMyThemeSlotId stays at its useState
        // default of "my-theme-1", making effectiveCustomThemeName come from
        // the slot name rather than from customThemeName.
        myThemeSlots: [],
        activeMyThemeSlotId: null,
        customThemeName: CUSTOM_NAME,
      }),
      firstVisitKey: "mtb.firstVisit",
    }
  );

  await page.goto("/");
  await page.waitForLoadState("load");
  await page.getByRole("tab", { name: "Apply" }).first().click();
  await page.getByLabel("Mermaid diagram code input").waitFor({ state: "visible" });

  // Paste a flowchart so the export controls become active.
  await page.getByLabel("Mermaid diagram code input").fill(FLOWCHART);

  // Open the download menu and download the .md file.
  const downloadBtn = page.getByRole("button", { name: "Download" });
  await expect(downloadBtn).toBeEnabled();
  await downloadBtn.click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: ".md" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/\.md$/);

  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const content = readFileSync(filePath!, "utf8");

  // 1. The H1 heading must embed the custom name, not the default palette name.
  //    generateMarkdownExport writes: `# Mermaid Diagram — {themeName} Theme`
  expect(content).toContain(`# Mermaid Diagram — ${CUSTOM_NAME} Theme`);

  // 2. The Theme attribution line must show the "Custom — based on" prefix,
  //    confirming the isCustom branch of generateMarkdownExport was taken.
  expect(content).toContain("Custom — based on");

  // 3. The full palette metadata must survive the custom-name branch — a
  //    regression that drops Theme ID or Version would otherwise pass silently.
  //    "overkill-hill" version comes from BUILTIN_PALETTES in src/lib/palettes.ts.
  expect(content).toContain("**Theme ID:** `overkill-hill`");
  expect(content).toContain("**Version:** 0.2.0");

  // 4. The %%{init}%% directive must still be present.
  expect(content).toContain("%%{init:");

  // 5. The fenced Mermaid code block must be present.
  expect(content).toContain("```mermaid");
});

// ---------------------------------------------------------------------------
// Test 14 — Markdown clipboard copy with a custom theme name: heading and
//            attribution use the custom name, not the default palette name
// ---------------------------------------------------------------------------

test("'Markdown' copy carries the custom theme name and shows 'Custom — based on'", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  const CUSTOM_NAME = "My Custom Theme";

  // Seed the persisted state before React initialises.  `myThemeSlots` must
  // be present, even as an empty array, so hydration applies the null active
  // slot and preserves customThemeName instead of using the default slot name.
  await page.addInitScript(
    ({
      stateKey,
      stateValue,
      firstVisitKey,
    }: {
      stateKey: string;
      stateValue: string;
      firstVisitKey: string;
    }) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem(firstVisitKey, "true");
      localStorage.setItem(stateKey, stateValue);
    },
    {
      stateKey: "mtb.state.v1",
      stateValue: JSON.stringify({
        schemaVersion: 1,
        firstVisitComplete: true,
        selectedPaletteId: "overkill-hill",
        myThemeSlots: [],
        activeMyThemeSlotId: null,
        customThemeName: CUSTOM_NAME,
      }),
      firstVisitKey: "mtb.firstVisit",
    }
  );

  await page.goto("/");
  await page.waitForLoadState("load");
  await page.getByRole("tab", { name: "Apply" }).first().click();
  await page.getByLabel("Mermaid diagram code input").waitFor({ state: "visible" });
  await page.getByLabel("Mermaid diagram code input").fill(FLOWCHART);

  const markdownBtn = page.getByRole("button", { name: "Markdown" });
  await expect(markdownBtn).toBeEnabled();
  await markdownBtn.click();
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });

  const content = await page.evaluate(() => navigator.clipboard.readText());

  expect(content).toContain(`# Mermaid Diagram — ${CUSTOM_NAME} Theme`);
  expect(content).toContain("Custom — based on");
  expect(content).toContain("```mermaid");
  expect(content).toContain("%%{init:");
});

// ---------------------------------------------------------------------------
// Test 14b — Compose exact palette name → Apply Markdown copy keeps the
//             deliberate custom-name attribution
// ---------------------------------------------------------------------------

test("Compose exact palette name stays custom when Markdown is copied from Apply", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  const PALETTE_ID = "overkill-hill";
  const PALETTE_NAME = "OKHP3";

  await page.addInitScript(() => {
    window.localStorage.clear();
    window.localStorage.setItem("mtb.firstVisit", "true");
    window.sessionStorage.clear();
  });

  await page.goto("/");
  await page.waitForLoadState("load");

  await page.getByRole("tab", { name: "Compose", exact: true }).click();
  await page.locator(`#compose-palette-tile-${PALETTE_ID}`).click();
  await page.getByRole("button", { name: "Export Theme", exact: true }).click();

  const themeNameInput = page.getByPlaceholder(PALETTE_NAME);
  await expect(themeNameInput).toBeVisible();
  await themeNameInput.fill(PALETTE_NAME);

  await page.getByRole("tab", { name: "Apply", exact: true }).first().click();
  await page.getByLabel("Mermaid diagram code input").fill(FLOWCHART);

  const markdownButton = page.getByRole("button", { name: "Markdown" });
  await expect(markdownButton).toBeEnabled();
  await markdownButton.click();
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });

  const content = await page.evaluate(() => navigator.clipboard.readText());
  expect(content).toContain(`# Mermaid Diagram — ${PALETTE_NAME} Theme`);
  expect(content).toContain(`Custom — based on ${PALETTE_NAME}`);
});

// ---------------------------------------------------------------------------
// Test 12 — Download and copy buttons are disabled before diagram code is
//            pasted, enabled after
// ---------------------------------------------------------------------------

test("Download and copy buttons are disabled before code is pasted and enabled after", async ({
  page,
}) => {
  await gotoApply(page);

  const textarea = page.getByLabel("Mermaid diagram code input");
  const downloadBtn = page.getByRole("button", { name: "Download" });
  const styledCodeBtn = page.getByRole("button", { name: "Styled Code" });
  const markdownBtn = page.getByRole("button", { name: "Markdown" });
  await expect(downloadBtn).toBeVisible();
  await expect(styledCodeBtn).toBeVisible();
  await expect(markdownBtn).toBeVisible();

  // The Apply tab pre-populates a default diagram. Clear it to reach the
  // "no code yet" state that the disabled guard targets.
  await textarea.fill("");

  // With an empty textarea the guard `disabled={!inputCode.trim()}` must keep
  // all diagram-dependent export buttons disabled.
  await expect(downloadBtn).toBeDisabled();
  await expect(styledCodeBtn).toBeDisabled();
  await expect(markdownBtn).toBeDisabled();

  // Pasting a flowchart must lift the disabled state for all three controls.
  await pasteDiagram(page, FLOWCHART);
  await expect(downloadBtn).toBeEnabled();
  await expect(styledCodeBtn).toBeEnabled();
  await expect(markdownBtn).toBeEnabled();
});

// ---------------------------------------------------------------------------
// Test 15 — keyboard copy shortcut refuses empty input and copies styled code
//            for a valid diagram
// ---------------------------------------------------------------------------

test("Ctrl+Shift+C does not copy empty input and copies styled code for a flowchart", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await gotoApply(page);

  const textarea = page.getByLabel("Mermaid diagram code input");
  const applyTab = page.getByRole("tab", { name: "Apply" }).first();
  const sentinel = "clipboard must remain unchanged";

  // Seed the clipboard so a no-op is observable, then clear the default
  // diagram. Focus the Apply tab before pressing the shortcut so the
  // textarea's typing guard does not intentionally swallow the event.
  await page.evaluate((value) => navigator.clipboard.writeText(value), sentinel);
  await textarea.fill("");
  await expect(textarea).toHaveValue("");
  for (const shortcut of ["Control+Shift+C", "Meta+Shift+C"]) {
    await applyTab.press(shortcut);
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sentinel);
  }
  await expect(page.getByRole("button", { name: "Styled Code" })).not.toHaveAttribute(
    "aria-label",
    "Copied!"
  );

  // A valid diagram must still travel through the same shortcut path and
  // copy the themed export rather than the raw source.
  await pasteDiagram(page, FLOWCHART);
  await applyTab.press("Control+Shift+C");
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("%%{init:");
  expect(copied).toContain("flowchart TD");
  expect(copied).toContain("themeVariables");

  await applyTab.press("Meta+Shift+C");
  await expect(page.getByRole("button", { name: /Copied!/ })).toBeVisible({ timeout: 3000 });
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(copied);
});

// ---------------------------------------------------------------------------
// Test 16 — keyboard copy shortcut leaves editable fields untouched
// ---------------------------------------------------------------------------

test("Ctrl+Shift+C does not interrupt the Apply, preview, or color editors", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  const sentinel = "clipboard must remain unchanged while editing";
  const styledCodeBtn = page.getByRole("button", { name: "Styled Code" });
  await page.evaluate((value) => navigator.clipboard.writeText(value), sentinel);

  // The source editor is a textarea. The global shortcut must not copy the
  // themed export or change the toolbar's copied state while users edit it.
  const diagramEditor = page.getByLabel("Mermaid diagram code input");
  const sourceEditorState = await diagramEditor.evaluate((element) => {
    const editor = element as HTMLTextAreaElement;
    editor.focus();
    editor.setSelectionRange(1, Math.min(editor.value.length, 12));
    return {
      value: editor.value,
      selectionStart: editor.selectionStart,
      selectionEnd: editor.selectionEnd,
    };
  });
  expect(sourceEditorState.selectionEnd).toBeGreaterThan(sourceEditorState.selectionStart);
  for (const shortcut of ["Control+Shift+C", "Meta+Shift+C"]) {
    await diagramEditor.press(shortcut);
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sentinel);
    await expect(diagramEditor).toHaveValue(sourceEditorState.value);
    await expect
      .poll(() =>
        diagramEditor.evaluate((element) => {
          const editor = element as HTMLTextAreaElement;
          return {
            value: editor.value,
            selectionStart: editor.selectionStart,
            selectionEnd: editor.selectionEnd,
          };
        })
      )
      .toEqual(sourceEditorState);
  }
  await expect(styledCodeBtn).toHaveText("Styled Code");

  // The Code preview has a second, editable textarea. Verify the same guard
  // protects edits made to the styled export before copying.
  await page.locator('[data-preview-mode="code"]').click();
  await page.getByTitle("Edit the styled code before copying").click();
  const previewEditor = page.getByLabel("Styled code output — edit before copying");
  await expect(previewEditor).toBeFocused();
  const previewEditorState = await previewEditor.evaluate((element) => {
    const editor = element as HTMLTextAreaElement;
    editor.setSelectionRange(1, Math.min(editor.value.length, 16));
    return {
      value: editor.value,
      selectionStart: editor.selectionStart,
      selectionEnd: editor.selectionEnd,
    };
  });
  expect(previewEditorState.selectionEnd).toBeGreaterThan(previewEditorState.selectionStart);
  for (const shortcut of ["Control+Shift+C", "Meta+Shift+C"]) {
    await previewEditor.press(shortcut);
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sentinel);
    await expect(previewEditor).toHaveValue(previewEditorState.value);
    await expect
      .poll(() =>
        previewEditor.evaluate((element) => {
          const editor = element as HTMLTextAreaElement;
          return {
            value: editor.value,
            selectionStart: editor.selectionStart,
            selectionEnd: editor.selectionEnd,
          };
        })
      )
      .toEqual(previewEditorState);
  }
  await expect(styledCodeBtn).toHaveText("Styled Code");

  // The color editor contains the remaining user-editable form controls:
  // color-token text fields and the font-family text field. The shortcut
  // guard must leave every in-progress edit and caret selection untouched.
  await page.getByRole("button", { name: "Edit Colors", exact: true }).click();
  const colorEditor = page.getByRole("dialog", { name: /Edit colors for/ });
  const colorInputs = colorEditor.locator('input[type="text"]');
  await expect(colorInputs.first()).toBeVisible();
  expect(await colorInputs.count()).toBeGreaterThan(0);

  for (let index = 0; index < (await colorInputs.count()); index += 1) {
    const colorInput = colorInputs.nth(index);
    const inputState = await colorInput.evaluate((element) => {
      const input = element as HTMLInputElement;
      input.focus();
      input.setSelectionRange(1, Math.min(input.value.length, 8));
      return {
        value: input.value,
        selectionStart: input.selectionStart,
        selectionEnd: input.selectionEnd,
      };
    });
    expect(inputState.selectionEnd).toBeGreaterThan(inputState.selectionStart);

    for (const shortcut of ["Control+Shift+C", "Meta+Shift+C"]) {
      await colorInput.press(shortcut);
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sentinel);
      await expect(colorInput).toHaveValue(inputState.value);
      await expect
        .poll(() =>
          colorInput.evaluate((element) => {
            const input = element as HTMLInputElement;
            return {
              value: input.value,
              selectionStart: input.selectionStart,
              selectionEnd: input.selectionEnd,
            };
          })
        )
        .toEqual(inputState);
    }
  }
  await expect(styledCodeBtn).toHaveText("Styled Code");
});

// ---------------------------------------------------------------------------
// Test 13 — Live Editor URL encodes themed code after a palette switch
// ---------------------------------------------------------------------------

test("Live Editor URL payload encodes themed code after a palette switch", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, FLOWCHART);

  // Switch to the second brand palette tile so we exercise a non-default
  // palette — same selection technique as the clipboard palette-switch test.
  const paletteTiles = page.locator('[role="radio"][id^="apply-palette-tile-"]');
  await expect(paletteTiles.nth(1)).toBeVisible();
  await paletteTiles.nth(1).click();

  const liveEditorBtn = page.getByRole("button", { name: "Live Editor" });
  await expect(liveEditorBtn).toBeEnabled();

  const popupPromise = page.waitForEvent("popup");
  await liveEditorBtn.click();
  const popup = await popupPromise;
  await popup.waitForLoadState("domcontentloaded");

  const url = popup.url();
  expect(url).toMatch(/^https:\/\/mermaid\.live/);

  // Decode the URL-safe base64 payload.
  // Format: https://mermaid.live/edit#base64:<urlSafeBase64(utf8(JSON(state)))>
  // URL-safe encoding swaps +→- and /→_ and strips trailing = padding.
  const fragment = url.split("#base64:")[1];
  expect(fragment).toBeTruthy();

  const standard = fragment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = standard + "=".repeat((4 - (standard.length % 4)) % 4);
  const decoded = Buffer.from(padded, "base64").toString("utf8");
  const state = JSON.parse(decoded) as { code: string };

  // The %%{init}%% directive proves the palette theme was injected —
  // a regression that sends bare un-themed code would fail this check.
  expect(state.code).toContain("%%{init:");

  // The original diagram source must also be present.
  expect(state.code).toContain("flowchart TD");
});

// ---------------------------------------------------------------------------
// Test 17 — Live Editor URL encodes themed sequence diagram code
// ---------------------------------------------------------------------------

test("Live Editor URL payload encodes themed sequence diagram code", async ({ page }) => {
  await gotoApply(page);
  await pasteDiagram(page, SEQUENCE);

  const liveEditorBtn = page.getByRole("button", { name: "Live Editor" });
  await expect(liveEditorBtn).toBeEnabled();

  const popupPromise = page.waitForEvent("popup");
  await liveEditorBtn.click();
  const popup = await popupPromise;
  await popup.waitForLoadState("domcontentloaded");

  const url = popup.url();
  expect(url).toMatch(/^https:\/\/mermaid\.live/);

  // Decode the URL-safe base64 payload using the same mermaid.live state
  // format as Test 13.
  const fragment = url.split("#base64:")[1];
  expect(fragment).toBeTruthy();

  const standard = fragment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = standard + "=".repeat((4 - (standard.length % 4)) % 4);
  const decoded = Buffer.from(padded, "base64").toString("utf8");
  const state = JSON.parse(decoded) as { code: string };

  expect(state.code).toContain("%%{init:");
  expect(state.code).toContain("sequenceDiagram");
});
