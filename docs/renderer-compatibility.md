# Renderer Compatibility

How each place that draws Mermaid treats a themed diagram. The app reads the first table from `src/data/renderer-parity.ts` and uses it for the warnings in Apply.

---

## Destinations in the app

| Destination | Mermaid | Init directive | Theme variables | Classes | CSS | Custom fonts | Neo | Hand-drawn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mermaid Live Editor | latest | Full | Full | Full | Full | Full | Full | Full |
| GitHub | 12.4.1 (seen 2026-12-23) | Full | Full | Full | None | None | Full | Full |
| GitLab | 12 on GitLab.com (documented) | Full | Full | Full | None | None | Unknown | Unknown |
| Notion | 10.x (pinned, rarely updated) | Partial | Partial | Full | None | None | None | None |
| Obsidian | Pele, follows Mermaid 12.1 (Obsidian 1.15 and later) | Partial | Partial | Full | Partial | Partial | Unknown | Unknown |
| Confluence + Plugin | varies by plugin (often 10.x) | Partial | Partial | Partial | None | None | None | None |
| Mermaid CLI (mmdc) | 12.x with CLI 12.2.0 (seen 2026-12-23) | Full | Full | Full | Full | Full | Full | Full |
| Microsoft 365 / Loop / Copilot | varies (pinned internally, may lag current release) | Partial | Partial | Partial | None | None | None | None |

A test, `src/__tests__/doc-tables.test.ts`, keeps this table equal to the data.

How each row was checked:

- **GitHub:** themed diagrams were drawn with GitHub's own renderer on 2026-12-23. Init directives, front matter, theme variables and all three looks applied. ZenUML and JSON diagrams did not draw.
- **GitLab:** the version comes from [GitLab's documentation](https://docs.gitlab.com/user/markdown/#mermaid). Nothing was drawn there.
- **Obsidian:** the [1.15 release notes](https://obsidian.md/changelog/2026-11-02-desktop-v1.15.0/) say that it draws with Pele, its own renderer. Pele takes only series colors from a diagram's theme. Set the other colors with a CSS snippet.
- **Mermaid CLI:** version 12.2.0 installs Mermaid 12.
- **Notion, Confluence and Microsoft 365:** from research in May and June 2026. Nobody has drawn a diagram there for this project.

---

## What this means for your diagram

- Code works on Mermaid 10 to 13, whichever destination you choose. It carries the Mermaid 13 theme plus the few names that only older versions read. Code for Mermaid Live is the exception: it is for Mermaid 13.
- Hosted pages are light or dark, whichever the reader chose, and a diagram cannot tell. In code for a named host, text outside shapes is a mid-tone that can be read on both.
- Neo shows in Mermaid 11.14 to 12. Mermaid 13 reads it from another setting, `theme: neo`, which only the code for Mermaid Live has. Without it, Mermaid 13 draws Classic.
- GitHub, GitLab, Notion, Confluence and Microsoft 365 block web fonts, so the reader gets the next font in the list. End the list with a common one, such as `sans-serif`.
- External CSS does not reach diagrams on these hosts. Use the theme and `classDef`.
- For Microsoft 365, use the init directive. Front matter may not be read there.

Which types take classes and looks is in the [capability registry](mermaid-capability-registry.md).

---

## Other places that draw Mermaid

These are not in the app. The rows come from market research in May 2026 and have not been checked since.

| Renderer | Init directive | Theme variables | Classes | CSS | Custom fonts |
|---|---|---|---|---|---|
| Mermaid Chart | Full | Full | Full | Full | Partial |
| Docusaurus (`@docusaurus/theme-mermaid`) | Full | Full | Full | Partial | Partial |
| Hugo (theme-relearn, theme-stack) | Full | Full | Full | Partial | Partial |
| VS Code (bierner extension) | Full | Full | Full | Partial | None |
| Lucidchart | In the code only | In the code only | In the code only | None | None |

On a site that you run with Mermaid 13, the **Page theme** stylesheet from Compose can color every diagram at once.

Issues reported at the time: broken mindmap colors on GitHub's dark page (community discussion #189152), sequence label bugs in Hugo themes (mermaid #611), and no theme switching per variant in Hugo themes (mermaid #219).
