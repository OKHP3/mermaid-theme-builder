import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Keyboard, zoom, high-contrast and reduced-motion checks for the v1.0.0
 * accessibility gate. axe-core cannot see any of these. The axe scans live in
 * accessibility-audit.spec.ts, and docs/accessibility-audit.md lists what both
 * files cover and what still needs a person.
 */

const TABS = ["apply", "compose", "examples", "reference", "extract"] as const;
const SOURCE = "flowchart TD\n  A[Start] --> B[Finish]";

async function openTab(page: Page, tab: (typeof TABS)[number]): Promise<void> {
  await page.addInitScript((inputCode) => {
    localStorage.clear();
    localStorage.setItem("mtb.firstVisit", "true");
    localStorage.setItem(
      "mtb.state.v1",
      JSON.stringify({ schemaVersion: 1, selectedPaletteId: "overkill-hill", inputCode })
    );
  }, SOURCE);
  await page.goto(`/#${tab}`);
  await expect(page.locator(`#tabpanel-${tab}:not([hidden])`)).toBeVisible();
}

/** Open every collapsed section of the tab, so its controls are on the page too. */
async function expandSections(page: Page, tab: (typeof TABS)[number]): Promise<void> {
  const panel = page.locator(`#tabpanel-${tab}`);
  await panel.evaluate((el) => el.querySelectorAll("details").forEach((d) => (d.open = true)));
  if (tab !== "compose") return;
  // Narrow screens show one part of Compose at a time.
  const settings = panel.getByRole("button", { name: "Edit theme settings" });
  if (await settings.isVisible()) await settings.click();
  for (const name of ["Look", "Colors", "Typography", "Advanced", "Import Theme", "Export Theme"]) {
    const toggle = panel.getByRole("button", { name, exact: true });
    if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  }
}

const typeButton = (page: Page) => page.locator('button[title^="Auto-detected family"]');
const downloadButton = (page: Page) => page.getByRole("button", { name: "Download", exact: true });

/** Focus is inside `container` after every one of `presses` presses of `key`. */
async function expectFocusStaysIn(page: Page, container: Locator, key: string, presses: number) {
  for (let press = 1; press <= presses; press++) {
    await page.keyboard.press(key);
    expect(
      await container.evaluate((el) => el.contains(document.activeElement)),
      `focus left after ${press} × ${key}`
    ).toBe(true);
  }
}

test.describe("Keyboard use of the Apply menus and dialogs", () => {
  test("the diagram type menu opens on the current choice and picks one with the keyboard", async ({
    page,
  }) => {
    await openTab(page, "apply");
    await typeButton(page).focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", { name: "Override diagram family" });
    await expect(menu.getByRole("menuitemradio", { name: /Auto-detect/ })).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitemradio").nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(menu.getByRole("menuitemradio").last()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitemradio").first()).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(menu.getByRole("menuitemradio").last()).toBeFocused();
    await page.keyboard.press("Home");
    await expect(menu.getByRole("menuitemradio").first()).toBeFocused();
    await page.keyboard.type("seq");
    await expect(menu.getByRole("menuitemradio", { name: /^Sequence/ })).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    const override = page.locator('button[title^="Family override"]');
    await expect(override).toBeFocused();
    await expect(override).toContainText("Sequence");

    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitemradio", { name: /^Sequence/ })).toBeFocused();
  });

  test("Escape and Tab close the diagram type menu without losing the place", async ({ page }) => {
    await openTab(page, "apply");
    await typeButton(page).focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", { name: "Override diagram family" });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(typeButton(page)).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu).toBeHidden();
    await expect(page.getByRole("combobox", { name: "Select target renderer" })).toBeFocused();
  });

  test("the Download menu works from the keyboard and returns focus", async ({ page }) => {
    await openTab(page, "apply");
    const trigger = downloadButton(page);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu", { name: "Download" });
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("menuitem").first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(menu.getByRole("menuitem").last()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("ArrowUp");
    await expect(menu.getByRole("menuitem").last()).toBeFocused();
    await page.keyboard.press("Home");
    const download = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    expect((await download).suggestedFilename()).toMatch(/\.mermaid$/);
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  for (const [tab, name] of [
    ["apply", "Prompt Scaffold"],
    ["compose", "Generate Prompt Pattern"],
  ] as const) {
    test(`the prompt dialog on ${tab} takes, keeps and returns focus`, async ({ page }) => {
      await openTab(page, tab);
      await expandSections(page, tab);
      const opener = page.getByRole("button", { name, exact: true });
      await opener.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Generate Prompt Pattern" });
      await expect(dialog).toBeVisible();
      await expect
        .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)))
        .toBe(true);
      await expectFocusStaysIn(page, dialog, "Tab", 14);
      await expectFocusStaysIn(page, dialog, "Shift+Tab", 14);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }

  test("the color editor and the save dialog take, keep and return focus", async ({ page }) => {
    await openTab(page, "apply");
    const editColors = page.getByRole("button", { name: "Edit Colors", exact: true });
    await editColors.focus();
    await page.keyboard.press("Enter");
    const colors = page.getByRole("dialog", { name: /Edit colors for/ });
    await expectFocusStaysIn(page, colors, "Shift+Tab", 5);
    await expectFocusStaysIn(page, colors, "Tab", 8);
    await page.keyboard.press("Escape");
    await expect(editColors).toBeFocused();

    await page.getByRole("tab", { name: "Compose", exact: true }).click();
    await expandSections(page, "compose");
    const save = page.getByRole("button", { name: "Save Theme as", exact: true });
    await save.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Save a complete theme copy" });
    await expectFocusStaysIn(page, dialog, "Tab", 5);
    await expectFocusStaysIn(page, dialog, "Shift+Tab", 5);
    await page.keyboard.press("Escape");
    await expect(save).toBeFocused();
  });
});

test.describe("Every Tab stop shows where focus is", () => {
  for (const forcedColors of ["none", "active"] as const) {
    for (const tab of TABS) {
      test(`${tab}, forced colors ${forcedColors}`, async ({ page }) => {
        await page.emulateMedia({ forcedColors, reducedMotion: "reduce" });
        await openTab(page, tab);
        await expandSections(page, tab);
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        const missing = new Set<string>();
        for (let i = 0; i < 250; i++) {
          await page.keyboard.press("Tab");
          const stop = await page.evaluate((highContrast) => {
            const el = document.activeElement as HTMLElement | null;
            if (!el || el === document.body) return null;
            const look = () => {
              const s = getComputedStyle(el);
              return {
                outline: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0,
                rest: [s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join(),
              };
            };
            const focused = look();
            // A card can draw the outline for the control inside it.
            const card = el.closest(".theme-sheet-card");
            const onCard = !!card && getComputedStyle(card).outlineStyle !== "none";
            el.blur();
            const plain = look();
            el.focus();
            // High-contrast mode removes shadows and backgrounds, so only an outline counts.
            const shown =
              focused.outline || onCard || (!highContrast && focused.rest !== plain.rest);
            const name = el.getAttribute("aria-label") || el.textContent || el.tagName;
            return { shown, name: `${el.tagName} ${name.trim().slice(0, 60)}` };
          }, forcedColors === "active");
          if (!stop) break;
          if (!stop.shown) missing.add(stop.name);
        }
        expect([...missing]).toEqual([]);
      });
    }
  }
});

test.describe("400% zoom (a 320 pixel wide view)", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  /** Controls and text that stick out sideways with no way to scroll to them. */
  const cutOff = (page: Page) =>
    page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const found: string[] = [];
      if (document.documentElement.scrollWidth > width) found.push("the page scrolls sideways");
      for (const el of document.querySelectorAll<HTMLElement>(
        "a, button, input:not([type=color]), select, textarea, h1, h2, h3, p, label, summary"
      )) {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (!box.width || !box.height || style.visibility === "hidden") continue;
        if (el.closest(".sr-only") || (box.right <= width + 1 && box.left >= -1)) continue;
        let scroller = el.parentElement;
        while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowX))
          scroller = scroller.parentElement;
        if (scroller && scroller !== document.body && scroller !== document.documentElement)
          continue;
        found.push(
          `${el.tagName} ${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 60)}`
        );
      }
      return found;
    });

  for (const tab of TABS) {
    test(`${tab} fits`, async ({ page }) => {
      await openTab(page, tab);
      expect(await cutOff(page)).toEqual([]);
      await expandSections(page, tab);
      expect(await cutOff(page)).toEqual([]);
    });
  }

  test("no id is used twice", async ({ page }) => {
    await openTab(page, "apply");
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll("[id]")].filter((el) => !el.closest("svg")).map((el) => el.id)
    );
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  test("the Apply menus and dialogs fit", async ({ page }) => {
    await openTab(page, "apply");
    await page.getByRole("button", { name: "Edit diagram code" }).click();
    await typeButton(page).click();
    await expect(page.getByRole("menu", { name: "Override diagram family" })).toBeInViewport({
      ratio: 1,
    });
    await page.keyboard.press("Escape");
    await downloadButton(page).click();
    await expect(page.getByRole("menu", { name: "Download" })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Prompt Scaffold", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Generate Prompt Pattern" });
    await expect(dialog).toBeVisible();
    for (const control of await dialog.getByRole("button").all()) {
      await control.scrollIntoViewIfNeeded();
      await expect(control).toBeInViewport({ ratio: 0.9 });
    }
  });
});

test("the page lets readers zoom in", async ({ page }) => {
  await openTab(page, "apply");
  const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewport).not.toMatch(/maximum-scale|user-scalable/);
});

test.describe("Wider text spacing", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const tab of TABS) {
    test(`${tab} does not cut text off`, async ({ page }) => {
      await openTab(page, tab);
      await expandSections(page, tab);
      // The values of WCAG 1.4.12.
      await page.addStyleTag({
        content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`,
      });
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("button, a, label, h1, h2, h3, p, summary")]
          .filter((el) => {
            if (!el.offsetParent || el.closest(".sr-only, svg")) return false;
            if (getComputedStyle(el).overflow === "visible") return false;
            return el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2;
          })
          .map((el) => `${el.tagName} ${el.textContent?.trim().slice(0, 60)}`)
      );
      expect(cut).toEqual([]);
    });
  }
});

test("reduced motion stops transitions and animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openTab(page, "apply");
  const slow = await page.evaluate(() =>
    [...document.querySelectorAll("body *")]
      .filter((el) => {
        const s = getComputedStyle(el);
        return [s.transitionDuration, s.animationDuration]
          .flatMap((value) => value.split(","))
          .some((value) => parseFloat(value) > 0.01);
      })
      .map((el) => el.tagName)
  );
  expect(slow).toEqual([]);
});
