/**
 * E2E test: Fix button replaces the typo in the live diagram source (Task #527).
 *
 * The ClassBrowser in ReferenceTab detects :::token typos (e.g. :::prmary
 * alongside the diagram's own "primary" classDef) and surfaces a Fix button.
 * Clicking it calls onApplyFix → handleApplyFix → onInputChange(applyClassFix(...)),
 * which updates the Apply tab diagram source textarea in place.
 *
 * What this test guards:
 *   1. The Fix button appears inside the "Class Library" accordion when a typo
 *      is present in the seeded diagram.
 *   2. Clicking Fix updates the diagram textarea — the typo is gone and the
 *      correct token is present.
 *   3. The Fix button disappears once the typo has been corrected.
 *   4. Clicking Fix refreshes the rendered preview for the visible class
 *      assignment.
 *
 * Note: the Class Library section is collapsed by default; these tests click
 * the "Class Library" summary to open it before asserting the Fix button.
 */

import { test, expect, type Page } from "@playwright/test";

// ---------------------------------------------------------------------------
// Fixture — a flowchart that:
//   • defines a visible primary class style
//   • uses :::prmary (one-character-deletion typo of "primary")
//     so the ClassBrowser detects it as an unknown class name with a
//     near-miss suggestion of "primary" (edit distance = 1)
// ---------------------------------------------------------------------------

const DIAGRAM_WITH_TYPO = `flowchart TD
  classDef primary fill:#123456,stroke:#c46a2c,color:#e5e7eb
  A[Start]:::prmary --> B[Finish]:::prmary
`;

const DIAGRAM_WITH_TWO_TYPOS = `flowchart TD
  A[Start]:::decison --> B[Middle]:::externl
`;

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

async function loadWithDiagram(page: Page, inputCode: string): Promise<void> {
  await page.addInitScript((code) => {
    const seedKey = "mtb.reference-tab-fix.seeded";
    if (!window.sessionStorage.getItem(seedKey)) {
      window.localStorage.clear();
      localStorage.setItem("mtb.firstVisit", "true");
      window.localStorage.setItem(
        "mtb.state.v1",
        JSON.stringify({ schemaVersion: 1, inputCode: code })
      );
      window.sessionStorage.setItem(seedKey, "true");
    }
  }, inputCode);

  await page.goto("/");
  await page.waitForLoadState("load");
}

/** Navigate to the Apply tab and wait for the diagram input to be ready. */
async function openApplyTab(page: Page): Promise<void> {
  await page.getByRole("tab", { name: "Apply", exact: true }).first().click();
  await page.getByLabel("Mermaid diagram code input").waitFor({ state: "visible" });
}

/** Navigate to the Reference tab and open the Class Library accordion. */
async function openClassLibrary(page: Page): Promise<void> {
  await page.getByRole("tab", { name: "Reference", exact: true }).first().click();
  // The Class Library section is collapsed by default — click the summary to open it.
  await page.getByText("Class Library").first().click();
}

// ---------------------------------------------------------------------------
// Test 1 — Fix button appears for a diagram that contains a typo
// ---------------------------------------------------------------------------

test("Fix button is visible in the Class Library when the diagram contains a classDef typo", async ({
  page,
}) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TYPO);
  await openApplyTab(page);
  await openClassLibrary(page);

  // The Fix button aria-label follows the pattern "Fix :::typo → :::suggestion".
  const fixButton = page.getByRole("button", { name: "Fix :::prmary → :::primary" });
  await expect(fixButton).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// Test 2 — Clicking Fix removes the typo from the diagram source
// ---------------------------------------------------------------------------

test("clicking Fix removes :::prmary from the diagram source textarea", async ({ page }) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TYPO);
  await openApplyTab(page);

  const input = page.getByLabel("Mermaid diagram code input");
  // Confirm typo is present before clicking Fix.
  await expect(input).toHaveValue(/:::prmary/);

  await openClassLibrary(page);

  const fixButton = page.getByRole("button", { name: "Fix :::prmary → :::primary" });
  await expect(fixButton).toBeVisible({ timeout: 5000 });
  await fixButton.click();

  // After Fix, the textarea must no longer contain the typo.
  await expect(input).not.toHaveValue(/:::prmary/);
});

// ---------------------------------------------------------------------------
// Test 3 — Clicking Fix inserts the correct token in the diagram source
// ---------------------------------------------------------------------------

test("clicking Fix inserts :::primary into the diagram source textarea", async ({ page }) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TYPO);
  await openApplyTab(page);

  const input = page.getByLabel("Mermaid diagram code input");
  await openClassLibrary(page);

  const fixButton = page.getByRole("button", { name: "Fix :::prmary → :::primary" });
  await expect(fixButton).toBeVisible({ timeout: 5000 });
  await fixButton.click();

  // The corrected token must now be present.
  await expect(input).toHaveValue(/:::primary/);
});

// ---------------------------------------------------------------------------
// Test 4 — Fix button disappears after it has been applied (no more typos)
// ---------------------------------------------------------------------------

test("Fix button disappears after the typo has been corrected", async ({ page }) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TYPO);
  await openApplyTab(page);
  await openClassLibrary(page);

  const fixButton = page.getByRole("button", { name: "Fix :::prmary → :::primary" });
  await expect(fixButton).toBeVisible({ timeout: 5000 });
  await fixButton.click();

  // Once the typo is gone, the Fix button should no longer be visible.
  await expect(fixButton).not.toBeVisible({ timeout: 3000 });
});

// ---------------------------------------------------------------------------
// Test 5 — Fixing one typo leaves a different typo unchanged
// ---------------------------------------------------------------------------

test("Fix button only corrects the selected typo when multiple typos are present", async ({
  page,
}) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TWO_TYPOS);
  await openApplyTab(page);

  const input = page.getByLabel("Mermaid diagram code input");
  await expect(input).toHaveValue(/:::decison/);
  await expect(input).toHaveValue(/:::externl/);

  await openClassLibrary(page);

  const decisionFixButton = page.getByRole("button", {
    name: "Fix :::decison → :::decision",
  });
  const externalFixButton = page.getByRole("button", {
    name: "Fix :::externl → :::external",
  });
  await expect(decisionFixButton).toBeVisible({ timeout: 5000 });
  await expect(externalFixButton).toBeVisible({ timeout: 5000 });

  await decisionFixButton.click();

  await expect(input).toHaveValue(/:::decision/);
  await expect(input).not.toHaveValue(/:::decison/);
  await expect(input).toHaveValue(/:::externl/);
  await expect(externalFixButton).toBeVisible();
});

// ---------------------------------------------------------------------------
// Test 6 — Fixing a class typo refreshes the rendered diagram preview
// ---------------------------------------------------------------------------

test("fixing a class typo refreshes the rendered diagram preview", async ({ page }) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TYPO);
  await openApplyTab(page);

  // Wait for the visible class assignment to render before exercising Fix.
  const preview = page.locator('section[aria-label="Diagram preview"] [id^="mermaid-preview-"]');
  const node = preview.locator('svg[aria-roledescription="flowchart"] g.node[data-id="A"]');
  await expect(node).toBeVisible({ timeout: 10_000 });
  await expect(node).toHaveClass(/\bprmary\b/);
  const shape = node.locator(":scope > rect");
  await expect(shape).not.toHaveCSS("fill", "rgb(18, 52, 86)");

  await openClassLibrary(page);
  const fixButton = page.getByRole("button", { name: "Fix :::prmary → :::primary" });
  await expect(fixButton).toBeVisible({ timeout: 5000 });
  await fixButton.click();

  // Fix is applied from Reference, so return to Apply before checking the
  // preview's visible state.
  await openApplyTab(page);

  // Compare the rendered node so an unrelated remount cannot satisfy the test.
  await expect(node).toHaveClass(/\bprimary\b/, { timeout: 10_000 });
  await expect(shape).toHaveCSS("fill", "rgb(18, 52, 86)");
  await expect(shape).toHaveCSS("stroke", "rgb(196, 106, 44)");
  await expect(page.getByText("Render Error", { exact: true })).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// Test 7 — Fixing a class typo preserves node styling after a page reload
// ---------------------------------------------------------------------------

test("fixed class assignment keeps its classDef styling after page reload", async ({ page }) => {
  await loadWithDiagram(page, DIAGRAM_WITH_TYPO);
  await openApplyTab(page);
  await openClassLibrary(page);

  const fixButton = page.getByRole("button", { name: "Fix :::prmary → :::primary" });
  await expect(fixButton).toBeVisible({ timeout: 5000 });
  await fixButton.click();

  // Wait for the corrected source to reach persistence before reloading. The
  // styling assertion below remains separate from source-text assertions.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const raw = window.localStorage.getItem("mtb.state.v2");
          if (!raw) return "";
          return (
            (JSON.parse(raw) as { editorSession: { inputCode?: string } }).editorSession
              .inputCode ?? ""
          );
        }),
      { timeout: 5000 }
    )
    .toContain(":::primary");

  await page.reload();
  await openApplyTab(page);

  const preview = page.locator('section[aria-label="Diagram preview"] [id^="mermaid-preview-"]');
  const primaryNode = preview.locator('svg[aria-roledescription="flowchart"] g.node[data-id="A"]');
  await expect(primaryNode).toBeVisible({ timeout: 10_000 });

  // This is intentionally a reload-only assertion: the corrected assignment
  // must still receive the classDef's concrete fill and stroke values.
  const primaryNodeShape = primaryNode.locator(":scope > rect");
  await expect(primaryNodeShape).toHaveCSS("fill", "rgb(18, 52, 86)");
  await expect(primaryNodeShape).toHaveCSS("stroke", "rgb(196, 106, 44)");
});

// ---------------------------------------------------------------------------
// Test 8 — A diagram saved with an old class name keeps its colors when renamed
// ---------------------------------------------------------------------------

test("renaming an old class moves its definition and its uses together", async ({ page }) => {
  await loadWithDiagram(
    page,
    `flowchart TD
  classDef gate fill:#123456,stroke:#c46a2c,color:#e5e7eb
  A[Garden gate] --> B{Ready?}:::gate
  A --> C[Aside]:::slate
`
  );
  await openApplyTab(page);
  const preview = page.locator('section[aria-label="Diagram preview"] [id^="mermaid-preview-"]');
  const shape = preview.locator('g.node[data-id="B"] polygon').first();
  await expect(shape).toHaveCSS("fill", "rgb(18, 52, 86)", { timeout: 10_000 });

  await openClassLibrary(page);
  const note = page.getByRole("note", { name: "Older class names" });
  await expect(note).toContainText("slate: an older style name with no class line");
  await page.getByRole("button", { name: "Rename gate to decision" }).click();
  await expect(note).not.toContainText("decision");

  await openApplyTab(page);
  const input = page.getByLabel("Mermaid diagram code input");
  await expect(input).toHaveValue(/classDef decision fill:#123456/);
  await expect(input).toHaveValue(/A\[Garden gate\] --> B\{Ready\?\}:::decision/);
  await expect(preview.locator('g.node[data-id="B"]')).toHaveClass(/\bdecision\b/);
  await expect(shape).toHaveCSS("fill", "rgb(18, 52, 86)");
});
