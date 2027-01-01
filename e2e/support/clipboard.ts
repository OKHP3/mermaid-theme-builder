/**
 * Only Chromium lets a test grant both clipboard permissions. Elsewhere the page still makes the
 * real copy, with the browser's own rules on when a page may copy, and reading returns the last
 * text that the browser accepted.
 */
import type { BrowserContext, Page } from "@playwright/test";

type WithCopied = typeof globalThis & { copied?: string };

const isChromium = (context: BrowserContext) =>
  context.browser()?.browserType().name() === "chromium";

/** Covers the pages that are open now and every page after them. */
export async function allowClipboard(context: BrowserContext): Promise<void> {
  if (isChromium(context)) {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    return;
  }
  const keepCopies = () => {
    const { clipboard } = navigator;
    if (!clipboard) return;
    const write = clipboard.writeText.bind(clipboard);
    clipboard.writeText = async (text) => {
      await write(text);
      (globalThis as WithCopied).copied = text;
    };
    clipboard.readText = async () => (globalThis as WithCopied).copied ?? "";
  };
  await context.addInitScript(keepCopies);
  for (const page of context.pages()) await page.evaluate(keepCopies);
}

/** Puts text on the clipboard without a click, which only Chromium allows. */
export async function seedClipboard(page: Page, text: string): Promise<void> {
  await page.evaluate(
    ([value, real]) => {
      if (real) return navigator.clipboard.writeText(value as string);
      (globalThis as WithCopied).copied = value as string;
    },
    [text, isChromium(page.context())] as const
  );
}
