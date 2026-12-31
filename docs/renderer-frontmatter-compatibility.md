# Renderer × Frontmatter Compatibility Matrix

> **Status:** Phase 1 Discovery output — evidence-first. Every value is sourced from
> `src/data/renderer-parity.ts` (where the `mermaidVersionApprox` fields were researched
> when the profiles were authored), cross-checked against platform documentation where cited.
> Values marked **Unverified** require manual confirmation before being used in Phase 2
> generated warnings.

---

## Background: when was YAML frontmatter introduced?

Mermaid **10.5.0** (released 2023-10-24) introduced the `---` YAML frontmatter block with a
`config:` key as the preferred alternative to `%%{init}%%` directives for renderers that
support it. Any renderer running Mermaid **< 10.5.0** cannot process YAML frontmatter.

Source: [Mermaid CHANGELOG](https://github.com/mermaid-js/mermaid/blob/develop/CHANGELOG.md),
entry for 10.5.0: "feat(config): add support for YAML frontmatter configuration block."

---

## Compatibility table

| Renderer                | `mermaidVersionApprox` (from renderer-parity.ts)       | ≥ 10.5.0?                                              | YAML frontmatter supported                                                                                                                                                                                                       | Confidence                                                                |
| ----------------------- | ------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **mermaid-live**        | `latest`                                               | Yes (always)                                           | **Yes**: reference renderer, all features                                                                                                                                                                                        | High                                                                      |
| **GitHub**              | `12.4.1 (seen 2026-12-23)`                             | Yes                                                    | **Yes**: init directives and frontmatter both applied (checked 2026-12-23)                                                                                                                                                       | High                                                                      |
| **GitLab**              | `12 on GitLab.com (documented)`                        | Yes on GitLab.com. Self-managed instances may be older | **Expected** from the version [GitLab documents](https://docs.gitlab.com/user/markdown/). Not tested there                                                                                                                       | Medium for GitLab.com, Low for self-managed                               |
| **Notion**              | `12.1.0 (seen 2026-12-31)`                             | Yes                                                    | **Read, but not recommended**: Notion puts its own theme after the front matter, which changes some of the colors. Use `%%{init}%%`                                                                                              | Medium: checked in the same version with Notion's settings, not in Notion |
| **Obsidian**            | `Pele, follows Mermaid 12.1 (Obsidian 1.15 and later)` | Yes (syntax level)                                     | **Not tested**. Obsidian 1.15 and later draws Mermaid code with [Pele](https://pele.run/theming), which takes only series colors from a diagram's theme ([changelog](https://obsidian.md/changelog/2026-11-02-desktop-v1.15.0/)) | Medium                                                                    |
| **Confluence + Plugin** | `varies by app (11.10 to 12.x in three checked)`       | Unverified: plugin-dependent                           | **Unverified**: completely plugin-dependent; older plugins may run Mermaid < 10.5.0 and will silently ignore the frontmatter block                                                                                               | Low                                                                       |
| **CLI (mmdc)**          | `12.x with CLI 12.2.0 (seen 2026-12-23)`               | Yes with 12.2.0, which depends on `mermaid ^12.2.0`    | **Yes** with the current CLI. An older install needs Mermaid 10.5.0 or later                                                                                                                                                     | High                                                                      |
| **M365 / Loop**         | `11.16.1 in Loop (seen 2026-12-31)`                    | Yes in Loop                                            | **Expected** in Loop from the version. Copilot was not checked, so prefer `%%{init}%%`                                                                                                                                           | Medium for Loop, Low for Copilot                                          |

---

## Init-directive (`%%{init}%%`) length

The app does not warn about directive length. Loop refuses any line of more than 200 characters, so code for Microsoft 365 spreads the directive over several lines. No other host in this table has a known limit.

- **GitHub:** measured on 2026-12-23 with GitHub's live renderer (Mermaid 12.4.1). A theme
  applied at every length from 564 to 50,984 characters. An earlier report of a failure at
  597 characters did not reproduce.
- **GitLab:** not measured. The 500-character figure used before had been copied from GitHub.
- **Loop:** no limit on the directive, but no line may have more than 200 characters.
- **Other hosts:** not measured.

---

## Recommended export defaults per renderer

| Renderer             | Recommended format | Rationale                                                                           |
| -------------------- | ------------------ | ----------------------------------------------------------------------------------- |
| mermaid-live         | Either             | Full support for both; default to frontmatter for new exports                       |
| GitHub               | Frontmatter        | Both work; frontmatter is cleaner for Markdown files                                |
| GitLab (cloud)       | Frontmatter        | Both work; frontmatter preferred                                                    |
| GitLab (self-hosted) | `%%{init}%%`       | Safer across version range                                                          |
| Notion               | `%%{init}%%`       | Notion's own theme changes some colors of a theme in frontmatter                    |
| Obsidian             | Frontmatter        | The app's default. Not tested with Pele                                             |
| Confluence           | `%%{init}%%`       | Plugin compatibility varies; init is safer                                          |
| CLI (≥ 10.5.0)       | Either             | Both work when version ≥ 10.5.0                                                     |
| M365 / Loop          | `%%{init}%%`       | Works in Loop, split over lines of 200 characters or fewer. Copilot was not checked |

---

_Phase 1 produced: 2026-08-04 — read-only investigation_
_Updated 2026-12-23: GitHub, GitLab, Obsidian and CLI rows. Length ceilings removed._
_Updated 2026-12-31: Notion, Confluence and M365 / Loop rows. Loop's line limit added._
