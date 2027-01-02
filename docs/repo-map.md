# Repository map

This page says what each folder and workflow in this repo is for. It was Sections
2, 2.2.1 and 9.6 of [`AGENTS.md`](../AGENTS.md), which keeps the placement rules. Any
section number on this page refers to `AGENTS.md`.

`pnpm check:doc-truth` compares this page with the repo. Update it in the same
change when you add, rename or remove a top-level folder or a workflow.

## Folder tree

```
<repo-root>/
|-- .agents/                  Replit Agent working memory (committed; canonical)
|-- .github/
|   |-- workflows/
|   |   |-- ci.yml                    tests, typecheck, builds, formatting, doc and version checks
|   |   |-- deploy-pages.yml          GitHub Pages build and deploy (active)
|   |   |-- e2e.yml                   Playwright end-to-end tests
|   |   |-- foundation-updates.yml    exact-pin update proposals
|   |   |-- link-check.yml            internal Markdown links and source references
|   |   |-- release-gate.yml          CHANGELOG, version, CI, E2E, link and skill checks, then a draft release and the README screenshot, on tag push. Run by hand, it rehearses a release
|   |   |-- skill-tests.yml           Node.js skill package tests
|   |   |-- sync-forge-tokens.yml     weekly upstream token check (see Section 9.5)
|   |   |-- technology-version-audit.yml scheduled dependency and runtime audit
|   |-- actions/setup-pnpm/   composite action the workflows share
|   |-- dependabot.yml
|   |-- FUNDING.yml
|   +-- copilot-instructions.md
|-- .gitignore
|-- .node-version             CI Node.js pin
|-- .npmrc
|-- .prettierrc
|-- .prettierignore
|-- .python-version           CI Python pin
|-- .replit
|-- .replitignore
|-- AGENTS.md                 agent rules
|-- CHANGELOG.md
|-- CONTRIBUTING.md
|-- DECISIONS_NEEDED.md       owner decisions, open and settled
|-- DISTRIBUTION.md           directory submissions and their status
|-- LAUNCH.md                 launch checklist and copy
|-- LICENSE
|-- README.md
|-- action.yml                the GitHub Action, run by scripts/check-theme-action.mjs
|-- artifacts/
|   |-- mermaid-theme-builder/
|   |   |-- .replit-artifact/
|   |   |   +-- artifact.toml         Replit platform registration only -- not source code
|   |   |-- package.json              Replit workspace package shell
|   |   +-- public/opengraph.jpg      Replit artifact preview asset
|   +-- mermaid-theme-workbench/      separate workspace package
|-- brand-styles/             brand style registry data (used by agent skills, not by the app)
|-- .canvas/                  Replit Canvas asset metadata
|-- docs/                     human-authored design, product, and process docs
|-- e2e/                      Playwright end-to-end test specs
|-- examples/                 .mmd authoring reference files (not compiled;
|                             content is inlined into src/data/example-library.ts)
|-- index.html                Vite entry point
|-- package.json              app package (@workspace/mermaid-theme-builder)
|-- playwright.config.ts
|-- pnpm-lock.yaml
|-- pnpm-workspace.yaml       Replit scaffold + catalog: version pins
|-- public/                   static assets (copied verbatim into dist/public/ by Vite)
|-- replit.md                 Replit-specific project notes
|-- scripts/                  build and maintenance scripts
|-- skills/                   distributable agent skills; okhp3-mermaid-theme-builder/
|                             is the headless skill package for this app
|-- src/                      APPLICATION SOURCE (all app code lives here)
|   |-- __tests__/            unit and component tests (Vitest)
|   |   +-- __snapshots__/    generated snapshots (regenerable; gitignore or accept)
|   |-- components/           PascalCase React components
|   |-- data/                 static data files (kebab-case)
|   |-- hooks/                React hooks (camelCase useFoo.ts)
|   |-- lib/                  pure logic modules (kebab-case)
|   |-- pages/
|   |   +-- tabs/             tab-level route components and sub-components
|   |       +-- apply/        Apply tab sub-components
|   |-- styles/
|   |   +-- forge-tokens.css  synced from OKHP3/OverKill-Hill upstream; do not hand-edit
|   |-- App.tsx
|   |-- index.css
|   |-- main.tsx
|   +-- vite-env.d.ts
|-- standards/                process standards and reference checklists
|-- tsconfig.base.json        shared strict TypeScript defaults
|-- tsconfig.json             app typecheck config (extends tsconfig.base.json)
|-- vite.config.ts            base path injected via BASE_PATH env var; throws if missing
+-- vitest.config.ts
```

## Directory inventory

Surveyed 2026-12-31. This table has no file counts, because they went stale
within days. `pnpm check:doc-truth` fails when a top-level folder is missing from
it, when a workflow is missing from the tree above, or when a path named in the
current guidance does not exist.

| Directory | Current state | Notes |
| ----------------------------- | --------------------------------------------- | --------------------------------------------------- |
| `src/` | Full application source | All app code; see structure above |
| `src/__tests__/` | Unit and component test files | Hand-authored. Put new tests here. Vitest runs every `*.test.ts` and `*.test.tsx` file under `src/` |
| `src/__tests__/__snapshots__/` | Snapshot files | Generated; safe to delete and regenerate |
| `src/components/` | React components | All PascalCase .tsx |
| `src/data/` | TypeScript modules and JSON files | mermaid-capabilities.ts is the capability registry; semantic-classes.json is an unchanged copy of the ReFolDec role registry; the other JSON files are measured from Mermaid by tests |
| `src/hooks/` | Hooks | useThemeMode.ts, useCodeEditorOverride.ts, useThemeLibrary.ts |
| `src/lib/` | Logic modules | kebab-case; importErrorFormat.tsx is the camelCase exception. Includes the Markdown scanner, theme planner and document renderer |
| `src/pages/tabs/` | Tab-level route components | ApplyTab, ComposeTab, ExamplesTab, ExtractTab, ReferenceTab |
| `src/pages/tabs/apply/` | Apply tab sub-components | Includes DocumentThemes and PreflightPanel |
| `src/styles/` | Stylesheets | Document styles are local. Never hand-edit synced `forge-tokens.css`. |
| `docs/` | Top-level docs plus `adr/`, `gallery/`, `mermaid-review/` and `process-handoff/` | Human-authored product, design, process, and research documentation |
| `e2e/` | Playwright spec files | Includes document export, privacy and keyboard checks |
| `examples/` | `.mmd` files plus `emulated/` | All 35 registered families have a tested authoring reference. The gallery is separate. |
| `public/` | Static web assets, including 3 generated PNGs | PNGs are generated by scripts/generate-icons.mjs |
| `scripts/` | Maintenance scripts plus `lib/` | Includes the technology-version audit, skill core build, and E2E wrapper |
| `.github/workflows/` | Workflows | CI, deployment, E2E, links, release gate, skill tests, token sync, updates, and version audit |
| `skills/okhp3-mermaid-theme-builder/` | SKILL.md, tests, assets, references, scripts | Full headless skill package; tested via skill-tests.yml |
| `standards/` | Markdown docs | mermaid-theme-builder-standard.md, render-safety-checklist.md |
| `artifacts/mermaid-theme-builder/` | artifact registration, package shell, and preview asset | Replit platform metadata; not application source |
| `artifacts/mermaid-theme-workbench/` | separate workspace package | Has its own tests (`test:workbench`) |
| `.canvas/` | Tracked Canvas asset | Replit Canvas metadata; not application source |
| `brand-styles/` | `registry.yaml` and `profiles/` | Brand style data for the `okhp3-brand-style-registry` skill. The app doesn't read it |
| `.agents/` | Agent memory, prompts and support skills | Not part of the shipped app or of the `skills/` distribution |

## Notable docs

These files are in `docs/`.

| File | Purpose |
| --------------------------------------- | -------------------------------------------- |
| `mermaid-capability-registry.md` | Required reading before any Mermaid upgrade |
| `release-checklist.md` | Pre-release manual test gate |
| `design-system.md` | OKH Forge UI System reference |
| `mermaid-theming-reference.md` | How a theme gets into a diagram, and what the app writes |
| `threat-model.md` | STRIDE threat model for this app |
| `technical-debt-register.md` | Known tech debt items |
| `roadmap.md` | Feature backlog with completion status |
| `okhp3-visual-language-stack.md` | OKHP³ Visual Language Stack positioning reference |
| `governance-profiles.md` | Governance Profile concept, lifecycle modes, semantic color governance |
| `diagram-output-contract.md` | Structural contract for AI-generated Mermaid output |
| `copilot-prompt-kit.md` | Microsoft 365 / Loop / Copilot renderer profile and prompt templates |
| `legibility.md` | Measured contrast check, the engine's legibility guard, limits, and regression gates |
