import { expect, test, type Locator, type Page } from "@playwright/test";
import { allowClipboard } from "./support/clipboard";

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

/** Wait for the preview, because its controls arrive after the page does. */
async function waitForPreview(page: Page, tab: (typeof TABS)[number]): Promise<void> {
  const zoom = page.locator(`#tabpanel-${tab}`).getByRole("button", { name: "Zoom out" });
  if (tab === "examples") await expect(zoom.first()).toBeVisible();
  if (tab !== "apply" && tab !== "compose") return;
  const badge = page.locator(`#tabpanel-${tab}`).getByRole("button", { name: /^Contrast: all/ });
  await expect(badge.first()).toBeVisible();
}

/** Text that its own box cuts off. */
const clippedText = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("button, a, label, h1, h2, h3, p, summary")]
      .filter((el) => {
        if (!el.offsetParent || el.closest(".sr-only, svg")) return false;
        if (getComputedStyle(el).overflow === "visible") return false;
        return el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2;
      })
      .map((el) => `${el.tagName} ${el.textContent?.trim().slice(0, 60)}`)
  );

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
    await page.keyboard.type("svg");
    await expect(menu.getByRole("menuitem", { name: /^\.svg/ })).toBeFocused();
    await page.keyboard.press("Home");
    const download = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    expect((await download).suggestedFilename()).toMatch(/\.mermaid$/);
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("holding Enter opens a menu and picks nothing", async ({ page }) => {
    await openTab(page, "apply");
    let downloads = 0;
    page.on("download", () => downloads++);
    await downloadButton(page).focus();
    // Pressing a key that is already down sends a repeat.
    for (let i = 0; i < 6; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(page.getByRole("menu", { name: "Download" })).toBeVisible();
    expect(downloads).toBe(0);
    await page.keyboard.press("Escape");

    await typeButton(page).focus();
    for (let i = 0; i < 6; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(page.getByRole("menu", { name: "Override diagram family" })).toBeVisible();
  });

  test("the prompt dialog reaches every control with a preview open, and says that it copied", async ({
    page,
    context,
  }) => {
    await allowClipboard(context);
    await openTab(page, "apply");
    await page.getByRole("button", { name: "Prompt Scaffold", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Generate Prompt Pattern" });
    await dialog.getByRole("button", { name: "Preview Format A scaffold" }).click();
    for (const key of ["Tab", "Shift+Tab"]) {
      await dialog.getByRole("button", { name: "Close" }).focus();
      const reached = new Set<string>();
      for (let press = 0; press < 12; press++) {
        await page.keyboard.press(key);
        reached.add(
          await page.evaluate(() => {
            const el = document.activeElement!;
            return el.getAttribute("aria-label") ?? el.textContent ?? "";
          })
        );
      }
      // Close, target, three cards, three preview buttons, the preview and its copy button.
      expect(reached.size, key).toBe(10);
    }

    const copy = dialog.getByRole("button", { name: "Copy Format A scaffold" });
    await copy.focus();
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("status")).toHaveText("Prompt copied");
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await expect(dialog).toBeHidden();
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
        await waitForPreview(page, tab);
        // Start from the top. After a click, Tab would go on from the clicked place.
        await page.evaluate(() => {
          // A style read during a transition would still show the old value.
          const sheet = new CSSStyleSheet();
          sheet.replaceSync("* { transition: none !important; }");
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
          document.body.tabIndex = -1;
          document.body.focus();
        });
        const missing = new Set<string>();
        for (let i = 0; i < 250; i++) {
          await page.keyboard.press("Tab");
          const stop = await page.evaluate((highContrast) => {
            const el = document.activeElement as HTMLElement | null;
            if (!el || el === document.body) return null;
            el.dataset.reached = "";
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

        const skipped = await page.evaluate(() =>
          [
            ...document.querySelectorAll<HTMLElement>(
              "a[href], button, input, select, textarea, summary, [tabindex='0']"
            ),
          ]
            .filter(
              (el) =>
                el.dataset.reached === undefined &&
                el.tabIndex >= 0 &&
                !el.matches(":disabled") &&
                !el.closest("[inert]") &&
                el.checkVisibility({ visibilityProperty: true }) &&
                // Arrow keys move inside a group of radio buttons.
                !(el instanceof HTMLInputElement && el.type === "radio")
            )
            .map((el) => `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent}`)
        );
        expect(skipped, "Tab never reached these").toEqual([]);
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
      expect(await clippedText(page)).toEqual([]);
    });
  }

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
    await dialog.getByRole("button", { name: "Preview Format A scaffold" }).click();
    // 256 pixels is what 400% zoom leaves of a screen that is 1024 pixels high.
    for (const height of [640, 256]) {
      await page.setViewportSize({ width: 320, height });
      for (const control of await dialog.locator("button, select").all()) {
        await control.scrollIntoViewIfNeeded();
        await expect(control).toBeInViewport({ ratio: 0.9 });
      }
    }
  });
});

test("a slow copy does not touch a prompt dialog that was closed and reopened", async ({
  page,
}) => {
  await openTab(page, "apply");
  await page.evaluate(() => {
    const writes = { count: 0 };
    Object.assign(window, { writes });
    navigator.clipboard.writeText = () => {
      writes.count++;
      return new Promise((resolve) => setTimeout(resolve, 600));
    };
  });
  const opener = page.getByRole("button", { name: "Prompt Scaffold", exact: true });
  const dialog = page.getByRole("dialog", { name: "Generate Prompt Pattern" });
  await opener.click();
  const card = dialog.getByRole("button", { name: /Format A .*directive/ });
  await card.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  // Longer than the slow copy plus the 1.2 seconds after which a copy closes the dialog.
  await page.waitForTimeout(2200);
  await expect(dialog).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { writes: { count: number } }).writes.count)
  ).toBe(1);
});

test("no id is used twice", async ({ page }) => {
  for (const tab of TABS) {
    await openTab(page, tab);
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll("[id]")].filter((el) => !el.closest("svg")).map((el) => el.id)
    );
    expect(
      ids.filter((id, index) => ids.indexOf(id) !== index),
      tab
    ).toEqual([]);
  }
});

test("the Download menu stays on screen on a phone held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openTab(page, "apply");
  await waitForPreview(page, "apply"); // The button moves when it arrives.
  await downloadButton(page).click();
  const box = await page.getByRole("menu", { name: "Download" }).boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);

  // Turning the phone moves the button, so the menu closes.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("menu", { name: "Download" })).toBeHidden();
});

test.describe("What a screen reader is told", () => {
  test("editing a diagram reports the drawing and not every automatic save", async ({ page }) => {
    await openTab(page, "apply");
    await waitForPreview(page, "apply");
    await page.evaluate(() => {
      const spoken: string[] = [];
      Object.assign(window, { spoken });
      new MutationObserver((changes) => {
        for (const { target } of changes) {
          const el = target instanceof Element ? target : target.parentElement;
          const region = el?.closest('[aria-live="polite"], [role="status"], [role="alert"]');
          if (region?.textContent) spoken.push(region.textContent);
        }
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    const spoken = () =>
      page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.join("\n"));
    const source = page.getByRole("textbox", { name: "Mermaid diagram code input" });
    await source.fill("flowchart TD\n  A[Start --> B[Finish]");
    await expect.poll(spoken).toContain("Render error on line 2");
    await source.fill("flowchart TD\n  A[Start] --> C[Done]");
    await expect.poll(spoken).toContain("Diagram rendered");
    // The draft is stored by now, and that is the moment that used to be read out.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("mtb.state.v2") ?? ""))
      .toContain("C[Done]");
    expect(await spoken()).not.toContain("Saving");
  });

  test("Reference tables have names, and headings for columns and rows", async ({ page }) => {
    await openTab(page, "reference");
    for (const [section, tables] of [
      ["Renderer Parity Matrix", ["Renderer Parity Matrix"]],
      ["What each color controls", ["What each color controls"]],
      ["Diagram Inventory", ["Mermaid families", "Capability gaps"]],
    ] as const) {
      await page
        .locator("summary, button[aria-expanded]")
        .filter({ hasText: section })
        .first()
        .click();
      for (const name of tables) {
        const table = page.getByRole("table", { name });
        await expect(table).toBeVisible();
        expect(await table.locator("thead th:not([aria-hidden]):not([scope=col])").count()).toBe(0);
        expect(await table.getByRole("rowheader").count()).toBeGreaterThan(7);
      }
    }
  });

  test("the buttons that open the code editor and the report say if they are open", async ({
    page,
  }) => {
    await openTab(page, "apply");
    const expand = page.getByRole("button", { name: "Expand code editor" });
    await expect(expand).toHaveAttribute("aria-expanded", "false");
    await expand.click();
    const collapse = page.getByRole("button", { name: "Collapse code editor" });
    await expect(collapse).toHaveAttribute("aria-expanded", "true");
    await collapse.click();

    const report = page.getByRole("button", { name: "Expand preflight report details" });
    await expect(report).toHaveAttribute("aria-expanded", "false");
    await report.click();
    await expect(page.getByRole("button", { name: "Collapse preflight report" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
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
      // The values of WCAG 1.4.12. The app removes style tags that appear while it draws a
      // diagram, so this uses a sheet that it can't remove.
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(`* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important; transition: none !important; }
          p { margin-bottom: 2em !important; }`);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      });
      const heading = page.locator(`#tabpanel-${tab}`).locator("button, h2").first();
      const spacing = () =>
        heading.evaluate((el) => {
          const style = getComputedStyle(el);
          return parseFloat(style.letterSpacing) / parseFloat(style.fontSize);
        });
      expect(await spacing()).toBeCloseTo(0.12, 2);
      expect(await clippedText(page)).toEqual([]);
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
