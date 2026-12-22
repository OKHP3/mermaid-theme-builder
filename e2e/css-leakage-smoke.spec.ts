import { expect, test, type Page } from "@playwright/test";

const flowchart = {
  id: "flowchart-basic",
  search: "Flowchart",
  diagramType: "flowchart",
  label: "Process A",
};

const examples = [
  {
    id: "zenuml-council-prototype-flow",
    search: "ZenUML",
    diagramType: "zenuml",
    label: "Council to Prototype Flow",
  },
  {
    id: "gantt-basic",
    search: "Gantt",
    diagramType: "gantt",
    label: "Mermaid Theme Builder Roadmap",
  },
  {
    id: "venn-governance-triangle",
    search: "Venn",
    diagramType: "venn",
    label: "The Governance Triangle",
  },
];

async function renderExample(page: Page, example: typeof flowchart) {
  await page.getByRole("searchbox", { name: "Search examples" }).fill(example.search);
  await page.locator(`[data-example-id="${example.id}"]`).click();
  const svg = page
    .locator("#tabpanel-examples")
    .locator(`[id^="mermaid-preview-"] svg[aria-roledescription="${example.diagramType}"]`);
  await expect(svg).toContainText(example.label, { timeout: 30_000 });
  return svg;
}

async function headStyles(page: Page) {
  return page
    .locator("head > style")
    .evaluateAll((styles) => styles.map((style) => style.outerHTML));
}

for (const example of examples) {
  test(`rendering ${example.search} leaves head styles and the next flowchart fill intact`, async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem("mtb.firstVisit", "true"));
    await page.goto("./#examples");
    await page.locator("#examples-palette-tile-overkill-hill").click();

    const initial = await renderExample(page, flowchart);
    const initialNode = initial.locator('g.node[data-id="A"] > rect');
    // The OKHP3 palette supplies #111827 to this unstyled node.
    await expect(initialNode).toHaveCSS("fill", "rgb(17, 24, 39)");
    const baseline = await headStyles(page);

    await renderExample(page, example);
    expect(await headStyles(page)).toEqual(baseline);

    const restored = await renderExample(page, flowchart);
    await expect(restored.locator('g.node[data-id="A"] > rect')).toHaveCSS(
      "fill",
      "rgb(17, 24, 39)"
    );
    expect(await headStyles(page)).toEqual(baseline);
  });
}
