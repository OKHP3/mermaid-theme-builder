/**
 * Hostile diagrams and themes in a real browser. Mermaid runs in strict mode, and these tests
 * check what that leaves in the page and in an SVG download. Values that only reach text exports
 * are covered by src/__tests__/hostile-inputs.test.ts.
 */
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { createGovernanceProfile } from "../src/lib/governance-profile";
import { BUILTIN_PALETTES } from "../src/lib/palettes";
import { buildProfileShareUrl } from "../src/lib/profile-share";
import { DEFAULT_TYPOGRAPHY } from "../src/lib/typography";

const APP = "http://localhost:4173/mermaid-theme-builder/";
const RUN = "window.top.pwned = 1";

/** Every diagram draws MARK, so a test knows when it is looking at the right one. */
const DIAGRAMS: Record<string, string> = {
  "HTML in labels": `flowchart LR
  A["<img src=x onerror='${RUN}'>MARK"] --> B["<script>${RUN}</script>two"]`,
  "JavaScript links": `flowchart LR
  A[MARK] --> B
  click A href "javascript:${RUN}" "tip"
  click B "javascript:${RUN}"`,
  "click callbacks": `flowchart LR
  A[MARK] --> B
  click A call eval("${RUN}")
  click B stop`,
  "a request for loose security": `%%{init: {"securityLevel": "loose", "htmlLabels": true}}%%
flowchart LR
  A["<img src=x onerror='${RUN}'>MARK"] --> B
  click A href "javascript:${RUN}"`,
  "CSS in settings": `%%{init: {"themeCSS": "</style><script>${RUN}</script> * { background: url(https://attacker.test/css) }", "fontFamily": "x; } body { display: none } a {"}}%%
flowchart LR
  A[MARK] --> B`,
  "a sequence diagram": `sequenceDiagram
  participant A as MARK<img src=x onerror=${RUN}>
  A->>B: <svg onload=${RUN}>hi
  link A: Docs @ javascript:${RUN}`,
  "a class diagram": `classDiagram
  class A["MARK<img src=x onerror=${RUN}>"]
  click A href "javascript:${RUN}"`,
  "a Gantt chart": `gantt
  title MARK<img src=x onerror=${RUN}>
  section S
  Task :a1, 2026-01-01, 3d
  click a1 href "javascript:${RUN}"`,
  "a state diagram": `stateDiagram-v2
  state "MARK<iframe src=javascript:${RUN}></iframe>" as s1
  [*] --> s1`,
  "a front matter title": `---
title: "MARK<img src=x onerror=${RUN}>"
---
flowchart LR
  A --> B`,
};

/** Everything in an SVG that a browser could run or fetch. */
const ACTIVE_CONTENT = (root: Element) =>
  [root, ...root.querySelectorAll("*")].flatMap((element) => [
    ...(/^(?:script|iframe|object|embed|img|image|link)$/i.test(element.localName)
      ? [element.localName]
      : []),
    ...[...element.attributes]
      .filter(({ name, value }) => /^on/i.test(name) || /^\s*javascript:/i.test(value))
      .map(({ name }) => `${element.localName} ${name}`),
  ]);

/** Refuse and record every request to another host, except the fonts the app asks for. */
async function watchRequests(page: Page): Promise<string[]> {
  const requests: string[] = [];
  await page.route(
    (url) => url.hostname !== "localhost",
    (route) => {
      const { hostname } = new URL(route.request().url());
      if (!/^fonts\.(?:googleapis|gstatic)\.com$/.test(hostname)) requests.push(hostname);
      return route.abort();
    }
  );
  return requests;
}

const pwned = (page: Page) => page.evaluate(() => (window as { pwned?: unknown }).pwned ?? null);

async function draw(page: Page, code: string) {
  await page.getByLabel("Mermaid diagram code input").fill(code);
  const svg = page.locator('#tabpanel-apply [id^="mermaid-preview-"] svg[aria-roledescription]');
  await expect(svg.first()).toContainText("MARK", { timeout: 30_000 });
  return svg.first();
}

async function downloadSvg(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Download" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: ".svg" }).click();
  return readFileSync((await (await download).path())!, "utf8");
}

/** Open a file the way a browser opens a saved SVG: as a document of its own. */
async function openAsDocument(page: Page, svg: string) {
  await page.route("**/opened.svg", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: svg })
  );
  await page.goto(`${APP}opened.svg`);
  expect(await page.evaluate(() => document.querySelector("parsererror")?.textContent)).toBe(
    undefined
  );
  expect(await page.evaluate(() => document.documentElement.localName)).toBe("svg");
}

for (const [name, code] of Object.entries(DIAGRAMS)) {
  test(`${name} cannot run code in the preview or a download`, async ({ page }) => {
    const requests = await watchRequests(page);
    await page.goto("./#apply");
    const drawn = await draw(page, code);
    expect(await drawn.evaluate(ACTIVE_CONTENT)).toEqual([]);
    expect(await pwned(page)).toBeNull();

    await openAsDocument(page, await downloadSvg(page));
    expect(await page.locator("svg").first().evaluate(ACTIVE_CONTENT)).toEqual([]);
    expect(await pwned(page)).toBeNull();
    expect(requests.filter((host) => host === "attacker.test")).toEqual([]);
  });
}

test("a shared theme cannot put a script into an SVG download", async ({ page }) => {
  const fontFamily = `x</style><script>${RUN}</script><style>`;
  const url = buildProfileShareUrl(
    createGovernanceProfile({
      name: "Hostile",
      colors: BUILTIN_PALETTES[0].colors,
      typography: { ...DEFAULT_TYPOGRAPHY, nodeLabel: { fontSize: 15, fontFamily } },
    }),
    APP
  );
  await page.goto(`${url}#apply`);
  const review = page.getByRole("dialog", { name: "Review theme import" });
  await review.getByRole("button", { name: "Import as copies" }).click();
  await page.getByRole("radio", { name: "Hostile Mine", exact: true }).click();
  await draw(page, "flowchart LR\n  A[MARK] --> B");

  const svg = await downloadSvg(page);
  expect(svg).toContain("MTB typography");
  await openAsDocument(page, svg);
  expect(await page.locator("svg").first().evaluate(ACTIVE_CONTENT)).toEqual([]);
  expect(await pwned(page)).toBeNull();
});

const SAVED = JSON.stringify({ inputCode: "flowchart LR\n  A[Recovered] --> B" });
const PREFERENCES = {
  recentPaletteIds: [null, 7, { a: 1 }],
  previewMode: { toString: "x" },
  lastExampleType: { a: [1], __proto__: null },
  lastSelectedExampleId: "<img src=x onerror=window.__pwned=1>",
  activeTab: 42,
  look: ["neo"],
};
const LIBRARY = {
  schemaVersion: 2,
  revision: 1,
  themes: [],
  drafts: [],
  editorSession: {
    inputCode: "flowchart LR\n  A --> B",
    activeThemeId: "missing",
    selectedPaletteId: "</style><script>window.__pwned=1</script>",
    preferences: PREFERENCES,
  },
  migration: { legacySource: null, recoveredAt: "", idMap: [], warnings: [] },
};

for (const [name, key, value] of [
  ["text that is not JSON", "mtb.state.v2", "{"],
  ["a newer schema", "mtb.state.v2", '{"schemaVersion":99}'],
  ["preferences of the wrong type", "mtb.state.v2", JSON.stringify(LIBRARY)],
  ["a legacy state with wrong types", "mtb.state.v1", '{"schemaVersion":1,"userPalettes":7}'],
  ["a legacy theme that is not a theme", "mtb.state.v1", '{"myThemeSlots":[null,[],"x"]}'],
  ["a partial legacy state", "mtb.state.v1", SAVED],
] as const) {
  test(`the app opens with saved data that holds ${name}`, async ({ page }) => {
    await page.addInitScript(
      ([k, v]) => {
        localStorage.setItem("mtb.firstVisit", "true");
        localStorage.setItem(k, v);
      },
      [key, value]
    );
    for (const tab of ["compose", "apply", "examples"]) {
      await page.goto(`./#${tab}`);
      await expect(page.locator(`#tabpanel-${tab}`).first()).toBeVisible();
      await page.reload();
      await expect(page.locator(`#tabpanel-${tab}`).first()).toBeVisible();
    }
    expect(await pwned(page)).toBeNull();
  });
}

test("a tab left open across a release says to reload, and then draws again", async ({
  browser,
}) => {
  // WebKit lets the service worker answer first, and the missing files would load after all.
  const context = await browser.newContext({
    baseURL: APP,
    serviceWorkers: "block",
    storageState: test.info().project.use.storageState,
  });
  const page = await context.newPage();
  await page.goto("./#apply");
  await expect(page.locator('[id^="mermaid-preview-"] svg').first()).toBeVisible();
  // The new release replaced every hashed file that this tab has not loaded yet.
  await context.route(/\/assets\/[^/]+\.js$/, (route) =>
    // GitHub Pages answers with a page.
    route.fulfill({ status: 404, contentType: "text/html", body: "Not found" })
  );
  const input = page.getByLabel("Mermaid diagram code input");
  await input.fill("gantt\n  title Kept\n  section One\n  Task :a, 2026-01-01, 3d");
  await expect(page.getByText("Reload the page to try again.").first()).toBeVisible();
  await expect(input).toHaveValue(/title Kept/);

  await page.waitForFunction(() => localStorage.getItem("mtb.state.v2")?.includes("title Kept"));
  await context.unroute(/\/assets\/[^/]+\.js$/);
  await page.reload();
  await expect(input).toHaveValue(/title Kept/);
  await expect(page.locator('[id^="mermaid-preview-"] svg').first()).toContainText("Kept");
  await context.close();
});
