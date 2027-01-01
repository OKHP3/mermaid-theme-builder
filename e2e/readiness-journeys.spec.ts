import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Journeys that the v1.0.0 readiness review asks for in gates C and E and that
 * no other spec covers. Section 11 of docs/equilibrium-review-v1-readiness.md
 * maps every case of both gates to its test.
 */

const FLOWCHART = "flowchart TD\n  A[Start] --> B[Finish]";
const SANKEY = "sankey-beta\n\nCoal,Power,25\nWind,Power,10";

/** Keep copies in the page. Firefox and WebKit don't grant clipboard access to a test. */
async function recordCopies(page: Page): Promise<() => Promise<string>> {
  await page.addInitScript(() => {
    Object.assign(window, { copied: "" });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) },
    });
  });
  return () => page.evaluate(() => (window as unknown as { copied: string }).copied);
}

async function open(page: Page, tab: string, inputCode = FLOWCHART): Promise<void> {
  await page.addInitScript((code) => {
    localStorage.clear();
    localStorage.setItem("mtb.firstVisit", "true");
    localStorage.setItem(
      "mtb.state.v1",
      JSON.stringify({ schemaVersion: 1, selectedPaletteId: "overkill-hill", inputCode: code })
    );
  }, inputCode);
  await page.goto(`/#${tab}`);
  await expect(page.locator(`#tabpanel-${tab}:not([hidden])`)).toBeVisible();
}

/** The theme that the app opens with counts as an unsaved draft, so it asks before it switches. */
async function switchTheme(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("radio", { name }).click();
  await page.getByRole("button", { name: "Discard draft and switch" }).click();
  await expect(page.getByRole("radio", { name })).toBeChecked();
}

async function downloadAs(page: Page, format: string): Promise<{ name: string; data: Buffer }> {
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("menuitem")
    .filter({ has: page.getByText(format, { exact: true }) })
    .click();
  const file = await download;
  return { name: file.suggestedFilename(), data: readFileSync(await file.path()) };
}

for (const [family, source, line] of [
  ["a flowchart", FLOWCHART, "A[Start] --> B[Finish]"],
  ["a Sankey diagram, which takes theme colors only", SANKEY, "Coal,Power,25"],
] as const) {
  test(`all eight downloads of ${family} can be opened`, async ({ page }) => {
    await open(page, "apply", source);

    const mermaid = await downloadAs(page, ".mermaid");
    expect(mermaid.name).toMatch(/\.mermaid$/);
    expect(mermaid.data.toString()).toContain(line);
    expect(mermaid.data.toString()).toContain("primaryColor");

    const markdown = await downloadAs(page, ".md");
    expect(markdown.name).toMatch(/\.md$/);
    const fence = markdown.data.toString().match(/```mermaid\n([\s\S]*?)\n```/);
    expect(fence?.[1]).toContain(line);

    const theme = await downloadAs(page, ".theme.json");
    expect(theme.name).toMatch(/\.json$/);
    const colors = JSON.stringify(JSON.parse(theme.data.toString())).match(/#[0-9a-f]{6}/gi) ?? [];
    expect(colors.length).toBeGreaterThan(5);

    const prompt = await downloadAs(page, ".txt");
    expect(prompt.name).toMatch(/\.txt$/);
    expect(prompt.data.toString()).toContain("OverKill Hill");
    expect(prompt.data.toString().toLowerCase()).toContain(colors[0].toLowerCase());

    const css = await downloadAs(page, ".css");
    expect(css.name).toMatch(/\.css$/);
    const rules = await page.evaluate((text) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(text);
      return sheet.cssRules.length;
    }, css.data.toString());
    expect(rules).toBeGreaterThan(0);

    const bundle = await downloadAs(page, ".bundle.json");
    expect(bundle.name).toMatch(/\.json$/);
    expect(JSON.parse(bundle.data.toString()).palettes.length).toBeGreaterThan(5);

    const svg = await downloadAs(page, ".svg");
    expect(svg.name).toMatch(/\.svg$/);
    const image = await page.evaluate((text) => {
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      return {
        root: doc.documentElement.localName,
        broken: doc.querySelector("parsererror") !== null,
        text: doc.documentElement.textContent,
      };
    }, svg.data.toString());
    expect(image.root).toBe("svg");
    expect(image.broken).toBe(false);
    expect(image.text).toContain(line.includes("Coal") ? "Coal" : "Finish");

    const png = await downloadAs(page, ".png");
    expect(png.name).toMatch(/\.png$/);
    expect([...png.data.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    const decoded = await page.evaluate(async (base64) => {
      const bytes = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      return (await createImageBitmap(bytes)).width;
    }, png.data.toString("base64"));
    expect(decoded).toBe(png.data.readUInt32BE(16));
    // Width and height sit at fixed places in the first chunk of a PNG.
    expect(png.data.readUInt32BE(16)).toBeGreaterThan(100);
    expect(png.data.readUInt32BE(20)).toBeGreaterThan(50);
  });
}

test("a copy right after an edit holds the edited diagram", async ({ page }) => {
  const clipboard = await recordCopies(page);
  await open(page, "apply");
  const source = page.getByRole("textbox", { name: "Mermaid diagram code input" });
  const copy = page.getByRole("button", { name: /^Copy code$/ });
  for (const word of ["First", "Second", "Third"]) {
    await source.fill(`flowchart TD\n  A[Start] --> B[${word}]`);
    await copy.click();
    await expect.poll(clipboard).toContain(`B[${word}]`);
  }
});

test("a download that can't be drawn says why", async ({ page }) => {
  await open(page, "apply", "flowchart TD\n  A[Start --> B[Finish]");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await page.getByRole("menuitem", { name: /^\.svg/ }).click();
  await expect(page.getByText(/^Download failed: Line 2/).first()).toBeVisible();
});

test("the prompt follows a change of theme", async ({ page }) => {
  await open(page, "apply");
  const first = (await downloadAs(page, ".txt")).data.toString();
  await switchTheme(page, /^AskJamie/);
  const second = (await downloadAs(page, ".txt")).data.toString();
  expect(first).toContain("OverKill Hill");
  expect(first).not.toContain("AskJamie");
  expect(second).toContain("AskJamie");
});

test.describe("When the browser refuses to copy", () => {
  const COPIED = /^((theme )?link |styled code )?copied\b/i;
  const refuse = (page: Page, on: boolean) =>
    page.evaluate((value) => void Object.assign(window, { refuseCopy: value }), on);

  /** One refused click: this button's own message shows, and nothing claims success. */
  async function expectRefusal(page: Page, button: Locator): Promise<void> {
    // A message from the last button would pass for this one.
    await expect(page.getByText(/^Copy failed/).filter({ visible: true })).toHaveCount(0);
    await refuse(page, true);
    await button.click();
    await expect(
      page
        .getByText(/^Copy failed/)
        .filter({ visible: true })
        .first()
    ).toBeVisible();
    await expect(page.getByText(COPIED).filter({ visible: true })).toHaveCount(0, {
      timeout: 1000,
    });
  }

  /** A copy that works, then at once a refused one, so "Copied" has to go away too. */
  async function expectHonest(page: Page, button: Locator): Promise<void> {
    await expect(page.getByText(/^Copy failed/).filter({ visible: true })).toHaveCount(0);
    await refuse(page, false);
    await button.click();
    await expect(page.getByText(COPIED).filter({ visible: true }).first()).toBeVisible();
    await expectRefusal(page, button);
  }

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: () =>
            (window as unknown as { refuseCopy?: boolean }).refuseCopy
              ? Promise.reject(new Error("refused"))
              : Promise.resolve(),
        },
      });
      document.execCommand = () => false;
    });
  });

  test("Apply and its prompt dialog say so", async ({ page }) => {
    await open(page, "apply");
    await expectHonest(page, page.getByRole("button", { name: "Copy code" }));
    await expectHonest(
      page,
      page.locator("#tabpanel-apply").getByRole("button", { name: /^(Markdown|Copied!)$/ })
    );
    await page.getByRole("button", { name: /^Prompt Scaffold/ }).click();
    const dialog = page.getByRole("dialog");
    await expectRefusal(page, dialog.locator("button[aria-disabled=false]").first());
    // The message says to select the text, so all of it has to be there.
    const preview = dialog.getByRole("region", { name: /^Scaffold preview/ });
    expect((await preview.innerText()).split("\n").length).toBeGreaterThan(100);
    await expect(preview).not.toContainText("more lines");
  });

  test("Compose, Examples and Reference say so", async ({ page }) => {
    await open(page, "compose");
    const compose = page.locator("#tabpanel-compose");
    await compose.getByRole("button", { name: "Export Theme", exact: true }).click();
    await expectHonest(
      page,
      compose.getByRole("button", { name: /^(Share Via URL|Link copied!)$/ })
    );
    await expectHonest(
      page,
      compose.getByRole("button", { name: /^(Export as Markdown|Copied!)$/ })
    );

    await page.getByRole("tab", { name: "Examples", exact: true }).click();
    await expectHonest(page, page.getByRole("button", { name: /^(Copy Raw Code|Copied!)$/ }));

    await page.getByRole("tab", { name: "Reference", exact: true }).click();
    const reference = page.locator("#tabpanel-reference");
    await reference.locator("summary").filter({ hasText: "Use in…" }).click();
    await expectHonest(page, reference.getByTitle("Copy profile share link to clipboard"));
    await expectHonest(page, reference.getByRole("button", { name: /^Copy .* code for GitHub$/ }));
    await reference.locator("summary").filter({ hasText: "Class Library" }).click();
    await expectHonest(page, reference.getByRole("button", { name: "Copy all", exact: true }));
  });

  test("Extract says so", async ({ page }) => {
    await open(page, "extract");
    await page
      .locator("#extract-paste-area")
      .fill(
        `%%{init: {"theme":"base","themeVariables":{"primaryColor":"#336699"}}}%%\n${FLOWCHART}`
      );
    await page.getByRole("button", { name: "Extract theme", exact: true }).click();
    await expectHonest(page, page.getByTitle("Copy re-themed code to clipboard"));
  });
});

for (const format of ["%%{init}%%", "YAML"] as const) {
  test(`every theme variable survives a ${format} copy and Extract`, async ({ page }) => {
    const clipboard = await recordCopies(page);
    const formats = page.getByRole("group", { name: "Theme directive format" });
    const copyAs = async (name: string) => {
      await formats.getByRole("button", { name }).click();
      await page.evaluate(() => navigator.clipboard.writeText(""));
      await page.getByRole("button", { name: "Copy code" }).click();
      await expect.poll(clipboard).toContain("primaryColor");
      return clipboard();
    };
    const variables = (code: string) =>
      JSON.parse(code.match(/%%\{init:\s*(\{[\s\S]*\})\s*\}%%/)![1].replace(/'/g, '"'))
        .themeVariables;

    await open(page, "apply");
    const before = variables(await copyAs("%%{init}%%"));
    const shared = await copyAs(format);

    // Another theme first, so that only Extract can bring the colors back.
    await switchTheme(page, /^AskJamie/);
    expect(variables(await copyAs("%%{init}%%"))).not.toEqual(before);

    await page.getByRole("tab", { name: "Extract", exact: true }).click();
    await page.locator("#extract-paste-area").fill(shared);
    await page.getByRole("button", { name: "Extract theme", exact: true }).click();
    await page.getByRole("button", { name: /^Use extracted theme in Apply/ }).click();
    // The toast comes either way. An unsaved theme asks first.
    await expect(page.getByText(/^Loaded "/).first()).toBeVisible();
    const discard = page.getByRole("button", { name: "Discard draft and switch" });
    if (await discard.isVisible()) await discard.click();
    await expect(page.locator("#tabpanel-apply:not([hidden])")).toBeVisible();
    expect(variables(await copyAs("%%{init}%%"))).toEqual(before);
  });
}
