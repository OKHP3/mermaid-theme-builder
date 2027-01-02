# Renderer Compatibility

How each place that draws Mermaid treats a themed diagram. The app reads the first table from `src/data/renderer-parity.ts` and uses it for the warnings in Apply.

---

## Destinations in the app

| Destination | Mermaid | Init directive | Theme variables | Classes | CSS | Custom fonts | Neo | Hand-drawn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mermaid Live Editor | latest | Full | Full | Full | Full | Full | Full | Full |
| GitHub | 12.4.1 (seen 2026-12-23) | Full | Full | Full | None | None | Full | Full |
| GitLab | 12 on GitLab.com (documented) | Full | Full | Full | None | None | Unknown | Unknown |
| Notion | 12.1.0 (seen 2026-12-31) | Full | Partial | Full | None | None | Unknown | Unknown |
| Obsidian | Pele, follows Mermaid 12.1 (Obsidian 1.15 and later) | Partial | Partial | Full | Partial | Partial | Unknown | Unknown |
| Confluence + Plugin | varies by app (11.10 to 12.x in three checked) | Partial | Partial | Partial | None | None | None | None |
| Mermaid CLI (mmdc) | 12.x with CLI 12.2.0 (seen 2026-12-23) | Full | Full | Full | Full | Full | Full | Full |
| Microsoft 365 / Loop / Copilot | 11.16.1 in Loop (seen 2026-12-31) | Full | Partial | Partial | None | None | Unknown | Unknown |

A test, `src/__tests__/doc-tables.test.ts`, keeps this table equal to the data.

How each row was checked:

- **GitHub:** themed diagrams were drawn with GitHub's own renderer on 2026-12-23. Init directives, front matter, theme variables and all three looks applied. ZenUML and JSON diagrams did not draw.
- **GitLab:** the version comes from [GitLab's documentation](https://docs.gitlab.com/user/markdown/#mermaid). Nothing was drawn there.
- **Obsidian:** the [1.15 release notes](https://obsidian.md/changelog/2026-11-02-desktop-v1.15.0/) say that it draws with Pele, its own renderer. Pele takes only series colors from a diagram's theme. Set the other colors with a CSS snippet.
- **Mermaid CLI:** version 12.2.0 installs Mermaid 12.
- **Notion and Microsoft Loop:** the versions were read on 2026-12-31 from the Mermaid code that each web app serves. `pnpm check:older-mermaid` draws every example in those versions, with each app's own Mermaid settings. Nobody has drawn a themed diagram in the apps themselves for this project, so what they do to a finished drawing is unknown. Copilot was not checked.
- **Confluence:** from research in May and June 2026. Nobody has drawn a diagram there for this project.
- **Confluence versions:** checked on 2026-12-31 from what each app's maker says. There is no single version to record:

| Confluence app | Hosting | Mermaid | Source |
| --- | --- | --- | --- |
| Mermaid Charts & Diagrams for Confluence, 1.2.12 | Data Center | 12.2.0 (2026-10-21) | [Version history](https://marketplace.atlassian.com/apps/1222572/mermaid-charts-diagrams-for-confluence/version-history) |
| Mermaid Plus Diagrams for Confluence, 3.9.0 | Cloud | 12, no exact version given | [Marketplace page](https://marketplace.atlassian.com/apps/1236814/mermaid-plus-diagrams-for-confluence?tab=overview) |
| Mermaid diagrams viewer | Cloud | 11.10.0 (2025-08-27) | [Developer community](https://community.developer.atlassian.com/t/mermaid-diagrams-viewer-mermaid-version-support-information/94825) |

To see the version on your own site, draw a diagram there that holds only the word `info`. Mermaid 10 to 13 answer with their version number. Enter it under Target in Apply for Confluence or a self-managed GitLab. It is what you report, not something this project checked.

---

## What this means for your diagram

- Code works on Mermaid 10 to 13, whichever destination you choose. It carries the Mermaid 13 theme plus the few names that only older versions read. Code for Mermaid Live is the exception: it is for Mermaid 13.
- Hosted pages are light or dark, whichever the reader chose, and a diagram cannot tell. In code for a named host, text outside shapes is a mid-tone that can be read on both.
- Neo shows in Mermaid 11.14 to 12. Mermaid 13 reads it from another setting, `theme: neo`, which only the code for Mermaid Live has. Without it, Mermaid 13 draws Classic.
- GitHub, GitLab, Notion, Confluence and Microsoft 365 block web fonts, so the reader gets the next font in the list. End the list with a common one, such as `sans-serif`.
- Loop refuses a diagram that has a line of more than 200 characters. Code for Microsoft 365 spreads the theme over several lines. Keep your own labels under that too.
- Notion puts its own light or dark theme in front of a diagram's code. A theme in an init directive keeps its colors. In front matter, Notion's theme changes some colors in most of the examples.
- A pie with `legendPosition: center` can be hard to read in Confluence if the app there runs Mermaid 11.16 or later. The version depends on the app, so the code assumes that the legend is beside the pie until you enter your version under Target. Apply lists this under its checks. Any other legend position is fine.
- External CSS does not reach diagrams on these hosts. Use the theme and `classDef`.
- For Notion and Microsoft 365, use the init directive.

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
