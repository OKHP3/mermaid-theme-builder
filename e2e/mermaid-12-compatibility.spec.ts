import { expect, test, type Page } from "@playwright/test";

// Require visible diagram content from the installed renderer.
const cases = [
  { name: "flowchart", marker: "ReviewFlow", code: "flowchart TD\n  A[ReviewFlow] --> B[Done]" },
  {
    name: "class",
    marker: "ReviewClass",
    code: "classDiagram\n  class ReviewClass\n  ReviewClass --> Result",
  },
  {
    name: "state",
    marker: "ReviewState",
    code: "stateDiagram-v2\n  [*] --> ReviewState\n  ReviewState --> [*]",
  },
  {
    name: "entity relationship",
    marker: "REVIEW_ENTITY",
    code: "erDiagram\n  REVIEW_ENTITY ||--o{ RESULT : creates",
  },
  {
    name: "requirement",
    marker: "ReviewRequirement",
    code: "requirementDiagram\n  requirement ReviewRequirement {\n    id: 1\n    text: Review\n    risk: low\n    verifymethod: test\n  }",
  },
  {
    name: "use case beta",
    marker: "ReviewUseCase",
    code: "usecase-beta\n  actor Reader\n  Read(ReviewUseCase)\n  Reader --> Read",
  },
  { name: "built-in ZenUML", marker: "ReviewActor", code: "zenuml\n  ReviewActor.method()" },
  {
    name: "mindmap labels",
    marker: "ReviewMindmap",
    code: "mindmap\n  root((ReviewMindmap))\n    First\n    Second",
  },
  {
    name: "circle label sizing",
    marker: "ReviewCircleLabel",
    code: "flowchart LR\n  A((ReviewCircleLabel)) --> B(((Done)))",
  },
  {
    name: "adjacent edge IDs",
    marker: "ReviewEdgeId",
    code: "flowchart LR\n  A[ReviewEdgeId]e1@--> B@{ shape: circle, label: Done }e2@--> C[Result]",
  },
  {
    name: "BPMN shapes within a flowchart",
    marker: "ReviewEvent",
    code: `flowchart LR
  A@{ shape: bpmn-start, label: ReviewEvent }
  B@{ shape: bpmn-activity, label: ReviewTask }
  C@{ shape: bpmn-gateway, label: ReviewChoice }
  D@{ shape: bpmn-end, label: ReviewEnd }
  E@{ shape: bpmn-intermediate, label: ReviewIntermediate }
  F@{ shape: bpmn-boundary, label: ReviewBoundary }
  G@{ shape: bpmn-data, label: ReviewData }
  H@{ shape: bpmn-data-store, label: ReviewStore }
  I@{ shape: bpmn-annotation, label: ReviewNote }
  A --> B --> C --> D
  E --> F
  G --> H --> I`,
  },
];

for (const item of cases) {
  test(`Mermaid 13 renders ${item.name} through the Apply pipeline`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.addInitScript(() => {
      localStorage.clear();
      localStorage.setItem("mtb.firstVisit", "true");
      sessionStorage.clear();
    });
    await page.goto("./#apply");
    await page.getByLabel("Mermaid diagram code input").fill(item.code);
    const preview = page.locator('section[aria-label="Diagram preview"] [id^="mermaid-preview-"]');
    const svg = preview.locator("svg[data-mermaid-version]");
    await expect(svg).toBeVisible({ timeout: 30000 });
    await expect(svg).toHaveAttribute("data-mermaid-version", /^13\./);
    await expect(svg).toContainText(item.marker, { timeout: 30000 });
    const dimensions = await svg.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return { width: bounds.width, height: bounds.height };
    });
    expect(dimensions.width).toBeGreaterThan(0);
    expect(dimensions.height).toBeGreaterThan(0);
    if (item.name === "circle label sizing") {
      const circle = svg.locator('g.node[data-id="A"] > circle');
      const label = svg.getByText(item.marker, { exact: true });
      const labelBounds = await label.boundingBox();
      const circleBounds = await circle.boundingBox();
      expect(circleBounds!.width).toBeGreaterThan(labelBounds!.width);
    }
    if (item.name === "adjacent edge IDs") {
      await expect(svg.locator('.flowchart-link[data-id="e1"] > path[d]')).not.toHaveCount(0);
      await expect(svg.locator('.flowchart-link[data-id="e2"] > path[d]')).not.toHaveCount(0);
    }
    if (item.name === "BPMN shapes within a flowchart") {
      await expect(svg.locator("g.node")).toHaveCount(9);
      await expect(svg.locator(".flowchart-link")).toHaveCount(6);
    }
    await expect(preview.getByText("Render Error", { exact: true })).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
}

async function renderSteps(page: Page) {
  await page.goto("./#apply");
  await page.getByLabel("Mermaid diagram code input").fill(`flowchart LR
  A[ReviewSteps]e1@--> B[ReviewResult]
  B e2@--> C[ReviewFinish]
  e1@{ step: 1 }
  e2@{ step: 2 }`);
  const svg = page.locator('section[aria-label="Diagram preview"] svg[aria-roledescription]');
  await expect(svg).toContainText("ReviewSteps", { timeout: 30000 });
  return svg;
}

test("Mermaid 13 applies the Hand Drawn look to actual node geometry", async ({ page }) => {
  await page.goto("./#apply");
  await page.getByLabel("Mermaid diagram code input").fill("flowchart LR\n  A[ReviewSketch] --> B");
  const svg = page.locator('section[aria-label="Diagram preview"] svg[aria-roledescription]');
  await expect(svg).toContainText("ReviewSketch", { timeout: 30_000 });
  const node = svg.locator('g.node[data-id="A"]');
  await expect(node.locator(":scope > rect")).toHaveCount(1);

  await page.getByRole("button", { name: "Hand Drawn", exact: true }).click();
  const sketch = node.locator(":scope > g > path[d]").first();
  await expect(sketch).toBeVisible({ timeout: 30_000 });
  const length = await sketch.evaluate((path) =>
    (path as unknown as SVGPathElement).getTotalLength()
  );
  expect(length).toBeGreaterThan(0);
  await expect(node.locator(":scope > rect")).toHaveCount(0);
});

test("Mermaid 13 animates the two steps in order through strict preview rendering", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const svg = await renderSteps(page);
  const first = svg.locator('circle.edge-step-dot[data-step="1"]');
  const second = svg.locator('circle.edge-step-dot[data-step="2"]');
  await expect(first).not.toHaveCSS("display", "none");
  await expect(second).not.toHaveCSS("display", "none");
  // Compare the moving dots against their respective starting points while
  // the first step plays and the second step is still waiting.
  const movement = await svg.evaluate((element) => {
    const diagram = element as unknown as SVGSVGElement;
    const dots = [...diagram.querySelectorAll<SVGCircleElement>("circle.edge-step-dot")];
    diagram.pauseAnimations();
    diagram.setCurrentTime(0);
    const start = dots.map((dot) => dot.getCTM()!.e);
    diagram.setCurrentTime(0.5);
    return dots.map((dot, index) => ({
      step: dot.getAttribute("data-step"),
      distance: dot.getCTM()!.e - start[index],
    }));
  });
  expect(movement.map(({ step }) => step)).toEqual(["1", "2"]);
  expect(movement[0].distance).toBeGreaterThan(0);
  expect(movement[1].distance).toBeCloseTo(0);
});

test("Mermaid 13 hides step animation when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const svg = await renderSteps(page);
  const dots = svg.locator("circle.edge-step-dot");
  await expect(dots).toHaveCount(2);
  for (const dot of await dots.all()) await expect(dot).toHaveCSS("display", "none");
  const highlights = svg.locator("path.edge-step-highlight");
  await expect(highlights).toHaveCount(2);
  for (const highlight of await highlights.all())
    await expect(highlight).toHaveCSS("display", "none");
  await expect(svg).toBeVisible();
});

test("Mermaid 13 renders nested ELK edges, and a theme keeps the layout the author chose", async ({
  page,
}) => {
  await page.goto("./#apply");
  const input = page.getByLabel("Mermaid diagram code input");
  const body = `flowchart TB
  subgraph outer[ReviewOuter]
    subgraph inner[ReviewInner]
      da[ReviewSource]
    end
    a[ReviewTarget]
  end
  outer --> a
  da --> a`;
  const dagreSource = `%%{init: {"layout":"dagre"}}%%\n${body}`;
  const elkSource = `%%{init: {"layout":"elk"}}%%\n${body}`;
  await input.fill(dagreSource);
  const svg = page.locator('section[aria-label="Diagram preview"] svg[aria-roledescription]');
  const positions = () =>
    svg
      .locator("g.node")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("transform")));
  const edgePaths = svg.locator(".flowchart-link > path[d]:not(.marker)");
  await expect(svg).toContainText("ReviewTarget", { timeout: 30000 });
  await expect(edgePaths).toHaveCount(2);
  const themedPositions = await positions();
  const themedId = await svg.getAttribute("id");
  expect(themedId).toBeTruthy();
  await page.getByRole("tab", { name: "original", exact: true }).click();
  await expect(svg).not.toHaveAttribute("id", themedId!);
  await expect(svg).toContainText("ReviewTarget");
  await expect(edgePaths).toHaveCount(2);
  const originalDagreId = await svg.getAttribute("id");
  const originalDagrePositions = await positions();
  expect(originalDagrePositions).toHaveLength(2);

  await input.fill(elkSource);
  await expect(svg).not.toHaveAttribute("id", originalDagreId!);
  await expect(svg).toContainText("ReviewTarget");
  await expect(edgePaths).toHaveCount(2);
  const elkPositions = await positions();
  expect(elkPositions).toHaveLength(2);
  expect(elkPositions).not.toEqual(originalDagrePositions);
  const originalElkId = await svg.getAttribute("id");

  await page.getByRole("tab", { name: "themed", exact: true }).click();
  await expect(svg).not.toHaveAttribute("id", originalElkId!);
  await expect(svg).toContainText("ReviewTarget", { timeout: 30000 });
  await expect(edgePaths).toHaveCount(2);
  // Same theme, same nodes: only the author's layout can move them.
  expect(await positions()).not.toEqual(themedPositions);
  await expect(input).toHaveValue(elkSource);
});

test("Mermaid 13 preserves rejected edge IDs and recovers after an explicit correction", async ({
  page,
}) => {
  await page.goto("./#apply");
  const input = page.getByLabel("Mermaid diagram code input");
  const source = "flowchart LR\n  A e[1]@--> B";
  await input.fill(source);
  const preview = page.getByRole("region", { name: "Diagram preview", exact: true });
  await expect(preview.getByText("Render Error", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(input).toHaveValue(source);
  await input.fill("flowchart LR\n  A[ReviewCorrected] e1@--> B");
  await expect(preview.locator("svg[aria-roledescription]")).toContainText("ReviewCorrected", {
    timeout: 30000,
  });
  await expect(preview.locator('.flowchart-link[data-id="e1"] > path[d]')).not.toHaveCount(0);
  await expect(preview.getByText("Render Error", { exact: true })).toHaveCount(0);
});
