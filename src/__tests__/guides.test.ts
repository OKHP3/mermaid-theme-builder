import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import packageJson from "../../package.json";
import { DIAGRAM_CAPABILITIES, MERMAID_VERSION_VERIFIED } from "@/data/mermaid-capabilities";
import {
  getCopyFormat,
  getRendererDefaultOutputFormat,
  RENDERER_PROFILES,
} from "@/data/renderer-parity";
import { bpmnPluginHeader } from "@/lib/bpmn-plugin";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import { paletteToCompleteTheme } from "@/lib/theme-library";

const SKILL = resolve("skills/okhp3-mermaid-theme-builder");
const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const llms = read("public/llms.txt");
const quickstart = read("docs/agent-quickstart.md");
const visualGuide = read("docs/visual-guide.md");
const lessons = read("public/guide/index.html");

const PALETTES = BUILTIN_PALETTES.map(({ id }) => id).sort();
const DESTINATIONS = RENDERER_PROFILES.map(({ id }) => id).sort();
const codes = (text = "") => [...text.matchAll(/`([^`]+)`/g)].map(([, code]) => code!);

/** The rows of the table whose header line starts with `start`, as cells. */
function rowsOf(text: string, start: string): string[][] {
  const lines = text.slice(text.indexOf(`\n${start}`) + 1).split("\n");
  return lines
    .slice(2, lines.indexOf(""))
    .map((line) => line.split("|").slice(1, -1))
    .map((cells) => cells.map((cell) => cell.trim()));
}

describe("the names in the guides", () => {
  it("are the app's palettes and destinations in llms.txt", () => {
    const palettes = rowsOf(llms, "| Palette |");
    expect(palettes.flatMap(([, id]) => codes(id)).sort()).toEqual(PALETTES);
    for (const [name, id] of palettes) {
      const palette = BUILTIN_PALETTES.find((entry) => id === `\`${entry.id}\``);
      expect(name!.split(",")[0]).toBe(palette?.name);
    }
    expect(
      rowsOf(llms, "| Destination |")
        .flatMap(([, id]) => codes(id))
        .sort()
    ).toEqual(DESTINATIONS);
    const loop = llms.match(/^for t in ([^;]+);/m)?.[1]!.split(" ");
    expect(loop?.sort()).toEqual(PALETTES);
  });

  it("are the app's palettes and destinations in the quickstart", () => {
    const line = (label: string) =>
      quickstart.match(new RegExp(`^- \\*\\*${label}:\\*\\* (.*)`, "m"));
    expect(codes(line("Palettes")?.[1]).sort()).toEqual(PALETTES);
    expect(codes(line("Destinations")?.[1]).sort()).toEqual(DESTINATIONS);
  });

  it("are names the app has in the brief of the interactive guide", () => {
    const options = (id: string) =>
      [
        ...lessons
          .match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`))![1]!
          .matchAll(/<option[^>]*>([^<]+)</g),
      ].map(([, name]) => name!.trim());
    const known = [...BUILTIN_PALETTES, { name: "Supplied theme file" }].map(({ name }) => name);
    expect(known).toEqual(expect.arrayContaining(options("theme")));
    const hosts = [...RENDERER_PROFILES, { displayName: "Generic Mermaid" }];
    expect(hosts.map((host) => host.displayName)).toEqual(expect.arrayContaining(options("host")));
  });

  it("have the format that the app writes for each destination in the visual guide", () => {
    const formats = rowsOf(visualGuide, "| Destination | Recommended format |");
    expect(formats.map(([, format]) => format)).toEqual(
      RENDERER_PROFILES.map((host) =>
        getRendererDefaultOutputFormat(host.id) === "frontmatter"
          ? "YAML frontmatter"
          : "`%%{init}%%` directive"
      )
    );
  });

  it("have the current versions and number of families in llms.txt", () => {
    expect(llms).toContain(
      `Version ${packageJson.version} runs Mermaid ${MERMAID_VERSION_VERIFIED} and detects ${DIAGRAM_CAPABILITIES.length} diagram families.`
    );
  });
});

describe("the controls in the guides", () => {
  const source = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx") && !file.includes("__tests__"))
    .map((file) => read(join("src", file)))
    .join("\n");

  // A bold path such as **Apply → Theme a document** names a control in each step.
  const named = (guide: string) =>
    [...guide.matchAll(/\*\*([^*]+)\*\*/g)].flatMap(([, text]) => text!.split(" → "));

  it.each([
    ["llms.txt", llms, ["Colors for this process map", "Copy header", "Check and rejoin"]],
    ["the quickstart", quickstart, ["Theme a document", "Separate style", "Copy header"]],
    [
      "the visual guide",
      visualGuide,
      ["Keep your theme changes?", "Discard draft and switch", "Mermaid Agent Skills"],
    ],
  ])("that %s names are in the app", (_, guide, controls) => {
    for (const control of controls) {
      expect(named(guide)).toContain(control);
      expect(source).toContain(control);
    }
  });
});

const folders: string[] = [];
afterAll(() => folders.forEach((path) => rmSync(path, { recursive: true, force: true })));

const FLOW = "flowchart LR\n  A[Draft] --> B{Ready?}\n  B -->|Yes| C[Publish]\n  B -->|Revise| A\n";
const PAGE = `# Page\n\n\`\`\`mermaid\n${FLOW}\`\`\`\n\nText\n\n\`\`\`mermaid\npie\n  "a": 1\n\`\`\`\n`;

/** A folder with the files that the guides name, and the clone that llms.txt asks for. */
function workFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), "guides-"));
  folders.push(folder);
  mkdirSync(join(folder, "mermaid-theme-builder/skills"), { recursive: true });
  symlinkSync(
    SKILL,
    join(folder, "mermaid-theme-builder/skills/okhp3-mermaid-theme-builder"),
    "junction"
  );
  for (const name of ["diagram.mmd", "review.mmd"]) writeFileSync(join(folder, name), FLOW);
  writeFileSync(join(folder, "page.md"), PAGE);
  return folder;
}

const shellBlocks = (text: string) =>
  [...text.matchAll(/^```sh\n([\s\S]*?)^```/gm)].map(([, code]) => code!).join("");
const decoded = (html = "") =>
  html.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");

// The commands are for a Unix shell, as the guides say.
describe.skipIf(process.platform === "win32")("the commands in the guides", () => {
  it.each([
    ["llms.txt", shellBlocks(llms), ["themed.mmd", "page-themed.md"]],
    ["the quickstart", shellBlocks(quickstart), ["themed.mmd"]],
    [
      "the interactive guide",
      decoded(lessons.match(/<pre class="terminal">\n([\s\S]*?)<\/pre>/)?.[1]),
      ["styled.mmd"],
    ],
  ])(
    "of %s run as written",
    (_, commands, written) => {
      const lines = commands.trim().split("\n");
      expect(lines.length).toBeGreaterThan(3);
      const folder = workFolder();
      // Nothing is downloaded: the folder above stands in for the clone.
      const script = [
        "git() { :; }",
        ...lines.map(
          (line) =>
            `${line.replace("/path/to", resolve("skills"))}\necho "exit $? from "${JSON.stringify(line).replace(/[$`]/g, "\\$&")}`
        ),
      ].join("\n");
      const { stdout, stderr } = spawnSync("sh", ["-c", script], { cwd: folder, encoding: "utf8" });
      expect(stderr).toBe("");

      const exits = [...stdout.matchAll(/^exit (\d+) from (.*)$/gm)];
      expect(exits).toHaveLength(lines.length);
      for (const [, status, line] of exits) {
        // The drift check finds differences in the page, which has no theme.
        const differs = /^node \S*check-drift\.mjs(?!.*--fix)/.test(line!);
        expect(`${status} ${line}`).toBe(`${differs ? 1 : 0} ${line}`);
      }
      for (const name of written) {
        expect(readFileSync(join(folder, name), "utf8")).toContain("themeVariables");
      }
      expect(readFileSync(join(folder, "page.md"), "utf8")).toBe(PAGE);
    },
    60_000
  );

  it("name only scripts that the skill has", () => {
    const scripts = readdirSync(join(SKILL, "scripts"));
    for (const guide of [llms, quickstart, visualGuide, lessons]) {
      const named = guide.match(/[a-z-]+\.mjs/g) ?? [];
      expect(scripts).toEqual(expect.arrayContaining(named));
    }
  });
});

describe("a process map", () => {
  it.each(BUILTIN_PALETTES)("gets the same $name header from Apply and the skill", (palette) => {
    const map = 'process-map LR\n  start s "Go"\n  s --> e';
    const folder = workFolder();
    writeFileSync(join(folder, "map.mmd"), map);
    for (const renderer of ["github", "notion"]) {
      const themed = execFileSync(
        process.execPath,
        [join(SKILL, "scripts/apply-theme.mjs"), palette.id, "map.mmd", renderer],
        { cwd: folder, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
      );
      const host = RENDERER_PROFILES.find(({ id }) => id === renderer)!;
      const header = bpmnPluginHeader(map, {
        palette,
        diagramFamily: "unknown",
        includeMetaComments: false,
        includeBadge: false,
        typography: paletteToCompleteTheme(palette).typography,
        rendererTarget: host.id,
        outputFormat: getCopyFormat(host, getRendererDefaultOutputFormat(host.id)),
      });
      expect(themed).toBe(`${header}\n${map}\n`);
    }
  });
});
