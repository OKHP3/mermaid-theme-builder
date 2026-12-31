import { expect, test } from "@playwright/test";

type PlausibleEvent = {
  n: string;
  v: number;
  u: string;
  d: string;
  r: null;
};

test("Plausible sends exactly one sanitized pageview", async ({ page }) => {
  const events: Array<{
    payload: PlausibleEvent;
    headers: Record<string, string>;
  }> = [];

  await page.route("https://plausible.io/api/event", async (route) => {
    events.push({
      payload: JSON.parse(route.request().postData() ?? "{}") as PlausibleEvent,
      headers: route.request().headers(),
    });
    await route.fulfill({ status: 202, body: "" });
  });

  await page.goto("/?private-query=diagram-secret#shared-palette-payload");

  await expect.poll(() => events).toHaveLength(1);
  await page.waitForTimeout(250);
  expect(events).toHaveLength(1);

  const [{ payload, headers }] = events;
  expect(payload).toEqual({
    n: "pageview",
    v: 36,
    u: "http://localhost:4173/mermaid-theme-builder/",
    d: "okhp3.github.io",
    r: null,
  });
  expect(headers.referer).toBeUndefined();
  expect(headers.cookie).toBeUndefined();
  expect(JSON.stringify({ payload, headers })).not.toContain("private-query");
  expect(JSON.stringify({ payload, headers })).not.toContain("shared-palette-payload");
});

test("no request carries diagram text through preview and every download", async ({ page }) => {
  const SECRET = "Zanzibar";
  const requests: string[] = [];
  await page.route(
    (url) => url.hostname !== "localhost",
    async (route) => {
      const request = route.request();
      const headers = JSON.stringify(await request.allHeaders());
      requests.push(`${request.url()} ${headers} ${request.postData() ?? ""}`);
      await route.fulfill({ status: 202, body: "" });
    }
  );

  await page.goto("./#apply");
  await page
    .getByLabel("Mermaid diagram code input")
    .fill(`flowchart LR\n  A[${SECRET}] --> B[End]`);
  await expect(page.locator('#tabpanel-apply [id^="mermaid-preview-"] svg').first()).toContainText(
    SECRET,
    { timeout: 30_000 }
  );
  for (const format of [".mermaid", ".md", ".svg", ".png", ".css", ".theme.json"]) {
    await page.getByRole("button", { name: "Download" }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: format }).first().click();
    expect((await download).suggestedFilename()).toContain(format.replace(".theme", ""));
  }

  // In base64 the text looks different at each of three offsets. The first and last characters
  // also depend on what is next to it, so leave them out.
  const encoded = [
    SECRET,
    ...["", "a", "ab"].map((before) =>
      btoa(before + SECRET)
        .slice(before.length ? 4 : 0)
        .replace(/=+$/, "")
        .slice(0, -1)
    ),
  ];
  for (const text of ["{", " {", "  {"]) {
    const sample = btoa(`${text}${SECRET}}`);
    expect(encoded.some((value) => sample.includes(value))).toBe(true);
  }
  expect(requests.filter((text) => encoded.some((value) => text.includes(value)))).toEqual([]);
  const hosts = new Set(requests.map((text) => new URL(text.split(" ")[0]).hostname));
  for (const host of hosts) {
    expect(["plausible.io", "fonts.googleapis.com", "fonts.gstatic.com"]).toContain(host);
  }
});
