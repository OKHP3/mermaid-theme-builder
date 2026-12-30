import assert from "node:assert/strict";
import test from "node:test";
import {
  parseLockfile,
  dependencyVersion,
  versionStatus,
  stableVersion,
  actionStatus,
  auditPackages,
  createJsonFetcher,
  needsReview,
  renderMarkdown,
} from "./lib/technology-versions.mjs";

test("lockfile importer isolation, scoped keys, peers, empty workspace, and multiple resolutions", () => {
  const lock = parseLockfile(`lockfileVersion: '9.0'
importers:
  .:
    dependencies:
      '@scope/ui':
        specifier: 'catalog:'
        version: 1.2.3(react@19.0.0)
  artifacts/empty: {}
  artifacts/demo:
    devDependencies:
      '@scope/ui':
        specifier: ^2.0.0
        version: 2.0.1
packages:
  '@scope/ui@1.2.3':
    resolution: {integrity: abc}
  '@scope/ui@2.0.1': {}
  helper@1.0.0-beta.2: {}
snapshots:
  '@scope/ui@1.2.3(react@19.0.0)': {}
`);
  assert.equal(lock.importers["."]["@scope/ui"], "1.2.3");
  assert.equal(lock.importers["artifacts/demo"]["@scope/ui"], "2.0.1");
  assert.deepEqual(lock.importers["artifacts/empty"], {});
  assert.equal(lock.packages.length, 3);
  assert.equal(lock.packages[2].current, "1.0.0-beta.2");
});

test("standalone skill pins are compared as declarations and never replace workspace locks", async () => {
  const skill = "skills/publish";
  const workspace = 'packages:\n  - "."\n  - "artifacts/*"\n\ncatalog:\n  demo: 2.0.0\n';
  const version = (dir, pins = {}, yaml = workspace, specifier = "1.0.0") =>
    dependencyVersion(`${dir}/package.json`, "demo", specifier, pins, yaml);
  const rows = [
    version(skill),
    version(skill, { [skill]: { demo: "2.0.0" } }),
    version(skill, { [skill]: {} }),
    version("artifacts/workbench"),
    version(skill, {}, workspace.replace("artifacts/*", "skills/*")),
    version(skill, {}, "packages: ['skills/*']"),
    version(skill, {}, workspace, "^1.0.0"),
  ].map((evidence) => ({ name: "demo", ...evidence }));
  const results = await auditPackages(rows, async () => ({ version: "2.0.0" }));
  assert.equal(results[0].declared, "1.0.0");
  assert.equal(results[0].current, undefined);
  assert.equal(results[0].status, "update-available");
  assert.equal(dependencyVersion("package.json", "demo", "1.0.0", {}, workspace).current, null);
  assert.equal(results[1].current, "2.0.0");
  assert.equal(results[1].status, "current");
  for (const row of results.slice(2, 6)) assert.match(row.error, /lockfile/);
  assert.match(results[6].error, /exact.*pin/i);
});

test("unsupported lockfile versions and malformed package records fail visibly", () => {
  assert.throws(() => parseLockfile("lockfileVersion: '10.0'\n"), /Unsupported/);
  assert.throws(
    () => parseLockfile("lockfileVersion: '9.0'\nimporters:\n  .: {}\npackages:\n  surprise: {}\n"),
    /package key/
  );
});

test("only stable versions compare; missing versions and ahead versions cannot become upgrades", () => {
  assert.equal(stableVersion("1.2.3-rc.1"), null);
  assert.equal(versionStatus(null, "1.2.3"), "unknown");
  assert.equal(versionStatus("2.0.0", "1.9.9"), "ahead-of-latest");
  assert.equal(versionStatus("1.2.9", "1.2.10"), "update-available");
  assert.equal(versionStatus("1.2.3", "1.2.3"), "current");
  assert.equal(versionStatus("1.2.3-beta.1", "1.2.3"), "prerelease-in-use");
});

test("floating action refs are channels, not installed patch versions", () => {
  assert.equal(actionStatus("v6", "v6.1.2"), "tracking-latest-major");
  assert.equal(actionStatus("v5", "v6.1.2"), "update-available");
  assert.equal(actionStatus("v6.0.1", "v6.1.2"), "update-available");
  assert.equal(actionStatus("main", "v6.1.2"), "unknown");
  assert.equal(actionStatus("v7", "v6.1.2"), "ahead-of-latest");
});

test("network failures, prerelease latest tags, and missing locks cannot report a clean audit", async () => {
  const rows = [
    { name: "offline", current: "1.0.0" },
    { name: "preview", current: "1.0.0" },
    { name: "missing", current: null },
  ];
  const results = await auditPackages(rows, async (url) => {
    if (url.includes("offline")) throw new Error("network unavailable");
    return { version: url.includes("preview") ? "2.0.0-rc.1" : "1.0.0" };
  });
  assert.deepEqual(
    results.map((r) => r.status),
    ["error", "error", "unknown"]
  );
  assert.ok(results.every((r) => r.error));
});

test("a rate-limited origin shares one retry delay while another origin remains available", async () => {
  const registry = "https://registry.npmjs.org";
  const requests = [];
  const waits = [];
  const waiting = Promise.withResolvers();
  const resume = Promise.withResolvers();
  let time = 0;
  const getJson = createJsonFetcher({
    fetchResponse: async (url) => {
      requests.push(url);
      if (requests.length === 1)
        return new Response(null, { status: 429, headers: { "Retry-After": "2" } });
      return Response.json({ url });
    },
    now: () => time,
    wait: async (milliseconds) => {
      waits.push(milliseconds);
      waiting.resolve();
      await resume.promise;
      time += milliseconds;
    },
  });

  const first = getJson(`${registry}/first`);
  await waiting.promise;
  const second = getJson(`${registry}/second`);
  const independent = await getJson("https://nodejs.org/dist/index.json");
  assert.equal(independent.url, "https://nodejs.org/dist/index.json");
  assert.deepEqual(requests, [`${registry}/first`, independent.url]);
  assert.deepEqual(waits, [2000]);

  resume.resolve();
  assert.deepEqual(await Promise.all([first, second]), [
    { url: `${registry}/first` },
    { url: `${registry}/second` },
  ]);
});

test("a Retry-After HTTP date outside the retry budget suppresses further requests and reports each URL", async () => {
  const base = Date.parse("2026-12-24T06:25:00Z");
  const registry = "https://registry.npmjs.org";
  let time = base;
  let requests = 0;
  const getJson = createJsonFetcher({
    fetchResponse: async () => {
      requests++;
      return requests === 1
        ? new Response(null, {
            status: 429,
            headers: { "Retry-After": new Date(base + 550_000).toUTCString() },
          })
        : Response.json({ version: "1.0.0" });
    },
    now: () => time,
    wait: async () => assert.fail("exceeded retry budget"),
  });

  await assert.rejects(getJson(`${registry}/first`), {
    message: `HTTP 429 from ${registry}/first (retry after 550s)`,
  });
  await assert.rejects(getJson(`${registry}/second`), {
    message: `HTTP 429 from ${registry}/second (retry after 550s)`,
  });
  assert.equal(requests, 1);

  time += 550_000;
  assert.deepEqual(await getJson(`${registry}/second`), { version: "1.0.0" });
  assert.equal(requests, 2);
});

test("a 429 with no Retry-After uses a short delay and reports persistent failures", async () => {
  let time = 0;
  let requests = 0;
  const getJson = createJsonFetcher({
    fetchResponse: async () => {
      requests++;
      return new Response(null, { status: 429 });
    },
    now: () => time,
    wait: async (milliseconds) => {
      time += milliseconds;
    },
  });
  await assert.rejects(getJson("https://registry.npmjs.org/demo"), {
    message: "HTTP 429 from https://registry.npmjs.org/demo (retry after 1s)",
  });
  assert.equal(time, 1000);
  assert.equal(requests, 2);
});

test("report renders missing versions explicitly and escapes table cells", () => {
  const markdown = renderMarkdown({
    generatedAt: "2026-09-18",
    sourceCommit: "abc",
    summary: { errors: 1 },
    runtimes: [],
    actions: [],
    catalogOnly: [],
    manifests: [],
    npm: [
      {
        name: "demo",
        current: null,
        latest: "1.0.0",
        status: "unknown",
        manifest: "a|b",
        source: "https://registry.npmjs.org/demo/latest",
      },
      { name: "pin", declared: "1.2.0", latest: "1.2.0", status: "current" },
    ],
    transitive: [],
  });
  assert.match(markdown, /unknown/);
  assert.match(markdown, /1\.2\.0 \(declared\)/);
  assert.match(markdown, /a\\\|b/);
});

test("the audit runner, Replit selector, and CI pin are reported separately", () => {
  const markdown = renderMarkdown({
    auditRunner: { node: "v26.15.1", platform: "linux-x64" },
    runtimes: [
      {
        name: "Node.js Replit selector",
        declared: "24",
        latest: "v26.15.1",
        status: "requires-host-verification",
        note: "Installed Replit version requires a host check.",
      },
      { name: "Node.js CI pin", declared: "26.15.1", latest: "v26.15.1", status: "current" },
    ],
    npm: [],
    actions: [],
    catalogOnly: [],
    manifests: [],
    transitive: [],
  });
  assert.match(markdown, /Audit runner: Node\.js v26\.15\.1 on linux-x64\./);
  assert.match(
    markdown,
    /Node\.js Replit selector \| 24 \| v26\.15\.1 \| requires-host-verification/
  );
  assert.match(markdown, /Node\.js CI pin \| 26\.15\.1 \| v26\.15\.1 \| current/);
  assert.ok(needsReview({ status: "requires-host-verification" }));
});

test("a prerelease latest tag falls back to the highest published stable version", async () => {
  const rows = await auditPackages([{ name: "demo", current: "1.0.0" }], async (url) =>
    url.endsWith("/latest")
      ? { version: "2.0.0-beta.1" }
      : { versions: { "1.2.9": {}, "1.2.10": {}, "2.0.0-beta.1": {} } }
  );
  assert.equal(rows[0].latest, "1.2.10");
  assert.equal(rows[0].status, "update-available");
});

test("a package that only publishes suffixed versions is an explicit review item", async () => {
  const rows = await auditPackages([{ name: "demo", current: "1.0.0-0" }], async (url) =>
    url.endsWith("/latest")
      ? { version: "2.0.0-0" }
      : { versions: { "1.0.0-0": {}, "2.0.0-0": {} } }
  );
  assert.equal(rows[0].latest, null);
  assert.equal(rows[0].latestTag, "2.0.0-0");
  assert.equal(rows[0].status, "no-stable-release");
  assert.equal(rows[0].error, undefined);
});
