import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { DIAGRAM_CAPABILITIES } from "../src/data/mermaid-capabilities";
import { allowClipboard } from "./support/clipboard";

const heading = "# Private process 4927";
const prose = "Private prose 4927 must survive the export.";
const flowLabel = "Private intake 4927";
const sequenceLabel = "Private handoff 4927";
const malformed = ["```mermaid", "flowchart LR", "  A[Broken private label 4927", "```"].join("\n");
const bpmn = ["```mermaid", "process-map", 'start s "Private BPMN label 4927"', "```"].join("\n");
const sequence = ["~~~~mermaid", "sequenceDiagram", `  Alice->>Bob: ${sequenceLabel}`, "~~~~"].join(
  "\n"
);
const configured = [
  "```mermaid",
  "---",
  "config:",
  "  flowchart:",
  "    curve: stepBefore",
  "---",
  "flowchart LR",
  "  A[Private configured label 4927] --> B[Review]",
  "```",
].join("\n");
const literalExample = [
  "````markdown",
  "```mermaid",
  "flowchart LR",
  "  A[Literal example 4927]",
  "```",
  "````",
].join("\n");
const markdown = [
  heading,
  "",
  prose,
  "",
  "```mermaid",
  "flowchart LR",
  `  A[${flowLabel}] --> B[Review]`,
  "```",
  "",
  sequence,
  "",
  bpmn,
  "",
  malformed,
  "",
  configured,
  "",
  literalExample,
  "",
].join("\n");

async function openDocumentDialog(page: Page) {
  await page.addInitScript(() => localStorage.setItem("mtb.firstVisit", "true"));
  await page.goto("./#apply");
  await page.getByRole("button", { name: "Theme a document", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Theme a document", exact: true });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function downloadText(page: Page, button: Locator, extension: RegExp) {
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(download.suggestedFilename()).toMatch(extension);
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

test("checks every registry example together and keeps Tree View labels readable", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const dialog = await openDocumentDialog(page);
  const source = DIAGRAM_CAPABILITIES.map(
    ({ exampleFile }) =>
      "~~~mermaid\n" + readFileSync("examples/" + exampleFile, "utf8").trimEnd() + "\n~~~"
  ).join("\n\n");
  await dialog.getByRole("textbox", { name: "Markdown source" }).fill(source);
  await dialog.getByRole("button", { name: "Check diagrams" }).click();
  const save = dialog.getByRole("button", { name: "Save report" });
  await expect(save).toBeEnabled({ timeout: 120_000 });
  const { diagrams } = JSON.parse(await downloadText(page, save, /\.json$/));
  expect(diagrams.map((row: { family: string }) => row.family)).toEqual(
    DIAGRAM_CAPABILITIES.map((cap) => cap.id)
  );
  expect(diagrams.filter((row: { status: string }) => row.status === "error")).toEqual([]);
  for (const family of ["treeView", "eventModeling", "cynefin", "railroad"]) {
    const row = diagrams.find((entry: { family: string }) => entry.family === family);
    expect(row.after.total, family).toBeGreaterThan(0);
    expect(row.after.failed, family).toBe(0);
  }
});

test("checks multiple Mermaid families, exports edited Markdown, and downloads source-free evidence", async ({
  page,
  context,
}) => {
  await allowClipboard(context);
  const dialog = await openDocumentDialog(page);
  const source = dialog.getByRole("textbox", { name: "Markdown source" });
  const check = dialog.getByRole("button", { name: "Check diagrams", exact: true });
  const saveMarkdown = dialog.getByRole("button", { name: "Save Markdown", exact: true });
  const saveReport = dialog.getByRole("button", { name: "Save report", exact: true });
  const copyMarkdown = dialog.getByRole("button", { name: "Copy Markdown", exact: true });

  await expect(source).toHaveCount(1);
  await expect(source).toHaveValue("");
  await source.fill(markdown);
  const example = dialog.getByRole("button", { name: "Try an example", exact: true });
  if ((await example.isVisible()) && (await example.isEnabled())) await example.click();
  await expect(source).toHaveValue(markdown);
  await check.click();
  await expect(saveMarkdown).toBeEnabled({ timeout: 20_000 });
  await expect(
    dialog.getByText("This diagram needs the BPMN for Mermaid plugin. Source preserved.")
  ).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Open BPMN for Mermaid" })).toHaveAttribute(
    "href",
    "https://okhp3.github.io/mermaid-diagram-bpmn/"
  );

  const output = await downloadText(page, saveMarkdown, /\.md$/);
  expect(output).toContain(`${heading}\n\n${prose}\n`);
  expect(output).toContain(`A[${flowLabel}] --> B[Review]`);
  expect(output).toContain(`Alice->>Bob: ${sequenceLabel}\n~~~~`);
  expect(output).toContain(malformed);
  expect(output).toContain(bpmn);
  expect(output).toContain(configured);
  expect(output).toContain(literalExample);
  expect(output.split(bpmn)[0].match(/themeVariables/g)).toHaveLength(2);
  expect(output).not.toBe(markdown);

  await copyMarkdown.click();
  await expect(dialog.getByRole("status")).toHaveText("Markdown copied.");
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.replaceAll("\r\n", "\n")).toBe(output.replaceAll("\r\n", "\n"));

  const reportText = await downloadText(page, saveReport, /\.json$/);
  const report = JSON.parse(reportText);
  expect(report.diagrams).toHaveLength(5);
  for (const entry of report.diagrams) {
    expect(Object.keys(entry).sort()).toEqual(
      ["index", "line", "family", "status", "included", "before", "after", "destination"].sort()
    );
    expect(entry.index).toEqual(expect.any(Number));
    expect(entry.line).toBeGreaterThan(0);
  }
  expect(report.diagrams.map((entry: { included: boolean }) => entry.included)).toEqual([
    true,
    true,
    false,
    false,
    false,
  ]);
  expect(report.diagrams.slice(2).map((entry: { status: string }) => entry.status)).toEqual([
    "unsupported",
    "error",
    "protected",
  ]);
  for (const entry of report.diagrams.slice(0, 2)) {
    expect(entry.before.total).toBeGreaterThan(0);
    expect(entry.after.total).toBeGreaterThan(0);
    expect(entry.after.worstRatio).toEqual(expect.any(Number));
    expect(entry.before.warnings).toEqual(expect.any(Number));
    expect(entry.after.warnings).toEqual(expect.any(Number));
  }
  expect(reportText).not.toMatch(
    /private label|private process|private prose|private intake|private handoff|errorMessage/i
  );

  const brief = await downloadText(
    page,
    dialog.getByRole("button", { name: "Save style brief", exact: true }),
    /\.txt$/
  );
  expect(brief.match(/themeVariables/g)).toHaveLength(2);
  expect(brief).not.toMatch(/private |literal example 4927/i);

  const firstRow = dialog.getByRole("listitem").first();
  await firstRow.getByRole("button", { name: "Preview change", exact: true }).click();
  const comparison = firstRow.getByRole("group", { name: "Compare diagram" });
  const original = comparison.getByRole("button", { name: "Original", exact: true });
  const themed = comparison.getByRole("button", { name: "Themed", exact: true });
  await expect(themed).toHaveAttribute("aria-pressed", "true");
  await expect(firstRow.locator("svg[aria-roledescription]")).toBeVisible();
  await original.click();
  await expect(original).toHaveAttribute("aria-pressed", "true");
  await themed.click();
  await expect(themed).toHaveAttribute("aria-pressed", "true");
  await firstRow.getByRole("button", { name: "Hide preview", exact: true }).click();

  await dialog.getByRole("checkbox", { name: "Include diagram 2", exact: true }).uncheck();
  const partialOutput = await downloadText(page, saveMarkdown, /\.md$/);
  expect(partialOutput).toContain(sequence);
  expect(partialOutput.split(bpmn)[0].match(/themeVariables/g)).toHaveLength(1);
  expect(partialOutput).toContain(malformed);

  await source.fill(output);
  await expect(saveMarkdown.and(page.locator(":enabled"))).toHaveCount(0);
  await expect(saveReport.and(page.locator(":enabled"))).toHaveCount(0);
  await expect(copyMarkdown.and(page.locator(":enabled"))).toHaveCount(0);
  await check.click();
  await expect(saveReport).toBeEnabled({ timeout: 20_000 });
  const checkedAgain = JSON.parse(await downloadText(page, saveReport, /\.json$/));
  expect(checkedAgain.diagrams).toHaveLength(5);
  for (const entry of checkedAgain.diagrams.slice(0, 2)) {
    expect(entry.status).toBe("current");
    expect(entry.before.total).toBeGreaterThan(0);
    expect(entry.after).toEqual(entry.before);
  }
  await expect(saveMarkdown.and(page.locator(":enabled"))).toHaveCount(0);

  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(stored).not.toContain("Private ");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await page.getByRole("button", { name: "Theme a document", exact: true }).click();
  await expect(source).toHaveValue("");
});

test("preserves CRLF on paste and export, and clears results when edited during a check", async ({
  page,
}) => {
  const dialog = await openDocumentDialog(page);
  const source = dialog.getByRole("textbox", { name: "Markdown source" });
  const check = dialog.getByRole("button", { name: "Check diagrams", exact: true });
  const saveMarkdown = dialog.getByRole("button", { name: "Save Markdown", exact: true });
  const saveReport = dialog.getByRole("button", { name: "Save report", exact: true });
  const copyMarkdown = dialog.getByRole("button", { name: "Copy Markdown", exact: true });
  const original = [
    "# Windows notes",
    "",
    "Use the source line endings.",
    "",
    "```mermaid",
    "flowchart LR",
    "  A[Draft] --> B[Review]",
    "```",
    "",
  ].join("\r\n");

  await expect(source).toHaveValue("");
  await source.evaluate((textarea, pasted) => {
    const clipboard = new DataTransfer();
    clipboard.setData("text/plain", pasted);
    const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    // Firefox drops the clipboardData that is passed to the constructor.
    Object.defineProperty(paste, "clipboardData", { value: clipboard });
    textarea.dispatchEvent(paste);
  }, original);
  await expect(source).toHaveValue(original.replaceAll("\r\n", "\n"));
  await check.click();
  await expect(saveMarkdown).toBeEnabled({ timeout: 20_000 });
  const output = await downloadText(page, saveMarkdown, /\.md$/);
  expect(output).toContain("# Windows notes\r\n\r\nUse the source line endings.\r\n");
  expect(output).toContain("  A[Draft] --> B[Review]\r\n```\r\n");
  expect(output).toContain("themeVariables");
  expect(output.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);

  // Make the edit on the first busy-state DOM commit, before the check can settle.
  await dialog.evaluate((element) => {
    const textarea = element.querySelector("textarea")!;
    const checkButton = [...element.querySelectorAll("button")].find(
      (button) => button.textContent === "Check diagrams"
    )!;
    return new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        const busy = [...element.querySelectorAll("button")].some(
          (button) => button.textContent === "Stop check"
        );
        if (!busy) return;
        observer.disconnect();
        const setter = Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          "value"
        )!.set!;
        setter.call(textarea, "# Edited while checking");
        textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
        resolve();
      });
      observer.observe(element, { childList: true, subtree: true, characterData: true });
      checkButton.click();
    });
  });
  await expect(source).toHaveValue("# Edited while checking");
  await expect(check).toBeDisabled();
  await expect(saveMarkdown).toBeDisabled();
  await expect(saveReport).toBeDisabled();
  await expect(copyMarkdown).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "Save style brief", exact: true })).toBeHidden();
});

test("retargets a mixed chapter without losing text or approving incompatible diagrams", async ({
  page,
}) => {
  const dialog = await openDocumentDialog(page);
  const destination = dialog.getByRole("combobox", { name: "Document destination" });
  const source = dialog.getByRole("textbox", { name: "Markdown source" });
  const check = dialog.getByRole("button", { name: "Check diagrams" });
  const save = dialog.getByRole("button", { name: "Save Markdown" });
  const report = dialog.getByRole("button", { name: "Save report" });
  const secret = '~~~mermaid\njson\n{"privateDetail":"unpublished"}\n~~~';
  const text = "# Overview\n~~~mermaid\nflowchart LR\n  A --> B\n~~~\n## Appendix\n" + secret;
  await source.fill(text);
  await destination.selectOption("github");
  await check.click();
  await expect(save).toBeEnabled({ timeout: 25000 });
  await expect(dialog.getByRole("checkbox", { name: "Include diagram 1" })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Include diagram 2" })).toHaveCount(0);
  await expect(dialog.getByText(/GitHub.*12\.4\.1/).first()).toBeVisible();
  const summary = await downloadText(page, report, /\.json$/);
  expect(summary).not.toMatch(/privateDetail|unpublished|Appendix/);
  expect(JSON.parse(summary).diagrams[1].destination.status).toBe("unsupported");
  const output = await downloadText(page, save, /\.md$/);
  expect(output).toContain(secret);
  expect(output.match(/%% MTB document theme /g)).toHaveLength(1);
  await dialog.getByRole("button", { name: /Needs attention/ }).click();
  await expect(dialog.getByRole("listitem")).toHaveCount(1);
  await dialog.getByRole("button", { name: "Line 7" }).click();
  await expect(source).toBeFocused();
  await destination.selectOption("confluence");
  await expect(source).toHaveValue(text);
  await expect(save).toBeDisabled();
  await expect(report).toBeDisabled();
  await check.click();
  await expect(report).toBeEnabled({ timeout: 25000 });
  await expect(save).toBeDisabled();
  await dialog.getByRole("checkbox", { name: "Include diagram 1" }).check();
  await expect(save).toBeEnabled();
  await destination.selectOption("mermaid-13");
  await expect(save).toBeDisabled();
  await check.click();
  await expect(report).toBeEnabled({ timeout: 25000 });
  await expect(dialog.getByRole("checkbox", { name: "Include diagram 2" })).toBeChecked();
  await expect(source).toHaveValue(text);
});

test("the document dialog fits a 390px screen and can load an example into an empty input", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dialog = await openDocumentDialog(page);
  const source = dialog.getByRole("textbox", { name: "Markdown source" });
  const close = dialog.getByRole("button", { name: "Close", exact: true });

  await expect(source).toHaveValue("");
  await dialog.getByRole("button", { name: "Try an example", exact: true }).click();
  await expect(source).toHaveValue(/mermaid/i);
  expect(
    await dialog.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return (
        bounds.left >= -1 &&
        bounds.right <= innerWidth + 1 &&
        element.scrollWidth <= element.clientWidth + 1 &&
        document.documentElement.scrollWidth <= innerWidth + 1
      );
    })
  ).toBe(true);
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Theme a document", exact: true })).toBeFocused();
});
