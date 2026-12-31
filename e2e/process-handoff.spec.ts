import { test, expect, type Locator } from "@playwright/test";
import { readFileSync } from "node:fs";

async function readDownload(button: Locator) {
  const [download] = await Promise.all([button.page().waitForEvent("download"), button.click()]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const original = readFileSync("docs/process-handoff/two-desks.md", "utf8");

test("matches each Hold to its source process, even though both labels match", async ({ page }) => {
  const xml = readFileSync("docs/process-handoff/two-desks.bpmn", "utf8");
  const holds = await page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    return Array.from(doc.querySelectorAll("process"), (process) => {
      const end = process.querySelector('endEvent[name="Hold"]')!;
      const incoming = process.querySelector(`sequenceFlow[targetRef="${end.id}"]`)!;
      return [process.id, process.getAttribute("name"), incoming.getAttribute("sourceRef"), end.id];
    });
  }, xml);
  expect(holds).toEqual([
    ["Intake", "Parcel intake", "ok", "stop"],
    ["Returns", "Return screening", "tag", "wait"],
  ]);
  const [card, , , imported] = original
    .split("~~~mermaid\n")
    .slice(1)
    .map((s) => s.split("\n~~~")[0]);
  for (const [id, name, from, to] of holds) {
    const group = card.split(`subgraph ${id}["${name}"]`)[1].split("\n  end")[0];
    const arrow = id === "Intake" ? "-->|No|" : "-->";
    expect(group).toContain(`${from} ${arrow} ${to}["Hold"]`);
    expect(imported).toContain(`end ${to} "Hold"`);
    expect(imported.split("\n")).toContain(`${from} --> ${to}${id === "Intake" ? ': "No"' : ""}`);
    expect(imported).not.toContain(name);
  }
});

test("keeps the two desks distinct when the destination changes", async ({ page }) => {
  await page.goto("./#apply");
  await page.getByRole("button", { name: "Theme a document", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Theme a document" });
  const source = dialog.getByRole("textbox", { name: "Markdown source" });
  const target = dialog.getByRole("combobox", { name: "Document destination" });
  const check = dialog.getByRole("button", { name: "Check diagrams" });
  const report = dialog.getByRole("button", { name: "Save report" });
  const save = dialog.getByRole("button", { name: "Save Markdown" });
  await source.fill(original);
  for (const [profile, flow, message, count] of [
    ["github", "ready", "incompatible", 1],
    ["confluence", "review", "review", 0],
    ["notion", "ready", "incompatible", 1],
    ["mermaid-13", "ready", "ready", 2],
  ] as const) {
    await target.selectOption(profile);
    await expect(report).toBeDisabled();
    await expect(source).toHaveValue(original);
    await check.click();
    await expect(report).toBeEnabled({ timeout: 20000 });
    const evidence = await readDownload(report);
    expect(evidence).not.toMatch(
      /Parcel intake|Check seal|Return screening|recordReturn|holdNotice|Tag for review|Two desks/
    );
    const { diagrams } = JSON.parse(evidence);
    expect(diagrams).toMatchObject([
      { family: "flowchart", included: flow === "ready", status: flow },
      { family: "zenuml", included: message === "ready", status: message },
      { family: "flowchart", included: false, status: "protected" },
      { family: "bpmn-beta", included: false, status: "unsupported" },
    ]);
    if (!count) {
      await expect(save).toBeDisabled();
      continue;
    }
    const output = await readDownload(save);
    // The default export inserts one directive and a stamp per selected block.
    const header = /^%%\{init: [^\n]+\}%%\n%% MTB document theme [a-f0-9]+\n/gm;
    expect(output.match(header)).toHaveLength(count);
    expect(output.replace(header, "")).toBe(original);
    expect(output.slice(output.indexOf("## Author's routing note"))).toBe(
      original.slice(original.indexOf("## Author's routing note"))
    );
  }
});
