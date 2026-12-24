// Keep this guide read-only. Only the sample palette and the brief change here.
const byId = (id) => document.getElementById(id);
const task = byId("task");
const theme = byId("theme");
const host = byId("host");
const source = byId("source");

function writeBrief() {
  const intent = {
    single: "to the attached Mermaid. Return one fenced Mermaid block.",
    chapter:
      "to the selected Markdown diagrams. Leave all other blocks and prose unchanged. Return the Markdown and counts of changed and preserved blocks.",
    audit: "as the comparison standard. Return findings only. Do not edit the source.",
  };
  const split = task.value === "split";
  host.disabled = theme.disabled = split;
  const palette = theme.value === "Supplied theme file" ? "the supplied theme file" : theme.value;
  const request = split
    ? "Separate this diagram in Extract. Verify the unchanged round trip. Return the paired content, style JSON and combined Mermaid."
    : `${task.value === "audit" ? "Use" : "Apply"} ${palette} for ${host.value} ${intent[task.value]}`;
  byId("brief").textContent =
    request +
    " Preserve labels, IDs, links, branches and direction. Report any warnings and what you actually checked. Keep it private.";
}

document
  .querySelectorAll(".controls select")
  .forEach((select) => select.addEventListener("change", writeBrief));
writeBrief();

const palettes = document.querySelectorAll("[data-palette]");
for (const button of palettes) {
  button.addEventListener("click", () => {
    for (const choice of palettes) choice.setAttribute("aria-pressed", String(choice === button));
    byId("sample").src = byId("zoom").href = button.dataset.palette + ".jpg";
    byId("chosen").textContent = button.textContent;
    if (!theme.disabled) {
      theme.value = button.textContent;
      writeBrief();
    }
  });
}

let timeout;
function announce(message) {
  clearTimeout(timeout);
  byId("notice").textContent = message;
  timeout = setTimeout(() => {
    byId("notice").textContent = "";
  }, 4500);
}

for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const chapter = button.dataset.copy === "chapter";
    const target = byId(button.dataset.copy);
    const text = chapter
      ? `# Review\n~~~mermaid\n${source.textContent}\n~~~\n## Appendix\n~~~mermaid\njson\n{"stage":"proof"}\n~~~\n`
      : target.textContent;
    try {
      await navigator.clipboard.writeText(text);
      announce("Copied. Paste it where you need it.");
    } catch {
      if (chapter) return announce("Open the sample Markdown link and copy its contents.");
      window.getSelection()?.selectAllChildren(target);
      announce("Text selected. Use your device’s Copy command.");
    }
  });
}

const printButton = document.querySelector(".print");
printButton.addEventListener("click", () => window.print());
document.querySelectorAll("[hidden]").forEach((element) => {
  element.hidden = false;
});

const links = [...document.querySelectorAll("nav li a")];
function showPosition() {
  const active =
    links.findLast((link) => byId(link.hash.slice(1)).getBoundingClientRect().top <= 130) ??
    links[0];
  for (const link of links) {
    if (link === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
document.addEventListener("scroll", showPosition, { passive: true });
showPosition();

// A local checkout can open the guide without a web server. App links still
// need a running build, so use the published application in this case.
if (location.protocol === "file:") {
  for (const link of document.querySelectorAll('a[href^="../"]:not([href="../llms.txt"])')) {
    link.href = "https://okhp3.github.io/mermaid-theme-builder/" + link.hash;
  }
  // A PDF should never expose local paths to screenshots or exercises.
  const localLinks = [...document.links].filter(
    (link) => link.protocol === "file:" && !link.getAttribute("href").startsWith("#")
  );
  window.addEventListener("beforeprint", () => {
    for (const link of localLinks) {
      link.dataset.restore = link.getAttribute("href");
      link.removeAttribute("href");
    }
  });
  window.addEventListener("afterprint", () => {
    for (const link of localLinks) {
      link.setAttribute("href", link.dataset.restore);
      delete link.dataset.restore;
    }
  });
}
