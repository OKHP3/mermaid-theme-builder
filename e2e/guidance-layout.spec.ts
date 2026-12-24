import { expect, test } from "@playwright/test";

for (const width of [1280, 640, 320]) {
  test(`destination and syntax guidance fit the source pane at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("./#apply");
    if (width < 768) await page.getByRole("button", { name: "Edit diagram code" }).click();
    const source = page.getByRole("complementary", { name: "Diagram source and compatibility" });
    const input = source.getByLabel("Mermaid diagram code input");
    await input.fill("flowchart LR\n  A[Draft] --> B[Publish]");
    const target = source.getByLabel("Select target renderer");
    const handDrawn = source.getByRole("button", { name: "Hand Drawn", exact: true });
    const checkControls = async () => {
      const pane = await source.boundingBox();
      if (!pane) throw new Error("The source pane is hidden");
      for (const control of [target, handDrawn]) {
        await expect(control).toBeVisible();
        const box = await control.boundingBox();
        if (!box) throw new Error("The destination control is hidden");
        expect.soft(box.x).toBeGreaterThanOrEqual(pane.x);
        expect.soft(box.x + box.width).toBeLessThanOrEqual(pane.x + pane.width);
      }
    };
    await checkControls();
    await target.selectOption("github");
    await handDrawn.click();
    await checkControls();
    for (const [family, code] of [
      ["Flowchart", "flowchart LR\n  A --> B"],
      ["Sequence Diagram", "sequenceDiagram\n  Alice->>Bob: Hello"],
    ]) {
      await input.fill(code);
      const note = source.getByRole("note", { name: `Syntax tips for ${family}` });
      await expect(note).toBeVisible();
      const heading = note.getByText(`${family} syntax`, { exact: true });
      expect.soft(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      const example = note.getByLabel(`${family} syntax example`);
      expect.soft(await example.evaluate((el) => el.clientWidth)).toBeGreaterThan(180);
      expect.soft(await note.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
  });
}
