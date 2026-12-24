# Release Checklist — Mermaid Theme Builder

Use this checklist before tagging and deploying any release.

---

## Pre-release: brand firewall

- [ ] Search codebase for `BFS`, `Builders FirstSource`, `BuildersFirstSource`, `BFS Light`, `Builders Blue`, `FirstSource`, `employer`, `daytime employer` — none found
- [ ] Search for `Walmart`, `Starbucks`, `Apple Theme`, `Microsoft Theme`, `Target Theme`, `Home Depot Theme` — none found
- [ ] Canonical disclaimer present in README and major docs
- [ ] No real-company brand presets in palette list

---

## Pre-release: Mermaid dependency

- [ ] `mermaid` version in `package.json` is the intended pinned version
- [ ] `pnpm-lock.yaml` is up to date (run `pnpm install` to confirm)
- [ ] `MERMAID_VERSION_VERIFIED` in `src/data/mermaid-capabilities.ts` matches installed Mermaid version
- [ ] Capability registry reviewed against Mermaid release notes for this version
- [ ] Any new or promoted diagram types added to `DIAGRAM_CAPABILITIES` and to `DiagramFamily` union
- [ ] `CAPABILITY_GAPS` reviewed — no gap entries have moved to native support
- [ ] `docs/mermaid-capability-registry.md` table updated to match
- [ ] Record the review date in the capability registry and its documentation

---

## Pre-release: functionality

Run the following manual test scenarios:

### Test A — Flowchart (full theme support)
- [ ] Paste a flowchart diagram
- [ ] Header chip shows "Flowchart"
- [ ] No blue capability note appears
- [ ] Select a brand preset — preview updates
- [ ] Click "Styled Code" — valid `%%{init}%%` Mermaid code copied
- [ ] Click "Markdown" — Markdown block with metadata copied
- [ ] Click "Prompt Scaffold" — prompt with style rules copied
- [ ] Toggle metadata comments off — metadata block absent from output
- [ ] Toggle attribution badge on — badge node appended to diagram
- [ ] Attribution badge toggle off — badge removed from diagram

### Test B — Sequence diagram (partial support)
- [ ] Paste a `sequenceDiagram`
- [ ] Header chip shows "Sequence Diagram"
- [ ] Header shows "Native" and "Medium" badges
- [ ] Blue capability note appears with "Partial theme support", "Stable", "Native", and "Theme: Medium" badges
- [ ] Warning text: "Supported natively, but styling surface is narrower than flowchart..."
- [ ] Attribution badge toggle is disabled

### Test C — Gantt (limited support)
- [ ] Paste a `gantt` diagram
- [ ] Header chip shows "Gantt Chart"
- [ ] Blue capability note appears with "Limited theme support"

### Test D — Unknown input
- [ ] Clear input and type random text
- [ ] Yellow warning: "Could not detect diagram type"
- [ ] No blue capability note
- [ ] Export buttons remain accessible

### Test G — Diagram Inventory
- [ ] Click "Inventory" button in header
- [ ] Full-screen inventory panel opens
- [ ] Shows "35 Mermaid families · 10 gaps tracked" in header
- [ ] "All" tab shows both Mermaid Families and Capability Gaps sections
- [ ] "Native" tab shows only native support entries
- [ ] "Gaps & Unsupported" tab shows only CAPABILITY_GAPS entries
- [ ] "Beta / Partial" tab shows beta/partial entries (Sankey, XY Chart, etc.)
- [ ] "Experimental" tab shows experimental entries (Treemap, Venn, etc.)
- [ ] Search for "bpmn" returns BPMN 2.0 gap entry
- [ ] Search for "flowchart" returns flowchart entry
- [ ] Warning triangle button expands a warning popover
- [ ] Close / Back to Builder button dismisses the overlay
- [ ] Flowchart shows "Native" status and "High" confidence
- [ ] BPMN 2.0 shows "Gap" status and "N/A" confidence
- [ ] Org Chart shows "Emulatable" status and "Approx. via flowchart" label

### Test H — ZenUML detection
- [ ] Paste `zenuml\n  title Test\n  A.method()`
- [ ] Header chip shows "ZenUML"
- [ ] Support badge shows "Native"

### Test E — Brand presets
- [ ] OverKill Hill P³ preset loads and renders visually
- [ ] AskJamie preset loads and renders visually
- [ ] Glee-fully preset loads and renders visually
- [ ] Each utility preset (Ocean Depth, Forest Sage, Slate Ember, Violet Mist) loads correctly

### Test F2 — Example library
- [ ] "Load example ▾" dropdown opens for all brand and utility palettes
- [ ] Brand palettes: Flowchart and Sequence options load correct palette-matched examples
- [ ] Utility palettes: Generic option loads the basic flowchart sample
- [ ] All palettes: "Rube Goldberg Showcase" option appears below a separator
- [ ] Loading Showcase: YAML frontmatter warning appears in the input pane
- [ ] Loading Showcase: "Advanced" badge is visible on the menu item
- [ ] Applying a theme to the Showcase strips the YAML frontmatter and renders the flowchart with the selected palette's %%{init}%% applied
- [ ] Showcase renders or fails gracefully with an actionable Mermaid error

### Test F. Original and themed previews
- [ ] Check the generated SVG has an accessible name and preserves an explicit `accTitle`.
- [ ] Verify an ignored setting shows a warning in Original and correcting the source clears it.
- [ ] Check hand-drawn outlines, explicit ELK layouts, actual palette colors, and responsive PNG dimensions.
- [ ] "Original" tab shows unstyled Mermaid diagram
- [ ] "Themed" tab shows diagram with applied theme colors

---

### Test I. Legibility

- [ ] Run `pnpm exec playwright test e2e/legibility.spec.ts`. Every built-in
      theme must pass the gallery sweep with zero labels below AA.
- [ ] After a Mermaid upgrade, treat a sweep failure as a capability change.
      Fix the overlay in `src/lib/family-theming.ts`, not the test.
- [ ] Open a preview badge and confirm the pairings list, the outline option,
      and the color vision selector. See `docs/legibility.md`.

## Pre-release: internal link validation

Run the internal Markdown link checker before tagging. This catches broken relative links (renamed files, moved docs) before they reach main.

```bash
bash scripts/check-links.sh
```

- [ ] `bash scripts/check-links.sh` exits 0 — no broken internal doc links found
- [ ] If it fails: fix each broken relative link reported, then re-run

> External URLs (http/https) are intentionally skipped by the checker to avoid rate-limit failures. CI enforces this gate on every push to `main` and on every PR targeting `main` (see `.github/workflows/link-check.yml`). Checked scope: `docs/`, `skills/`, `README.md`, `CHANGELOG.md`, `AGENTS.md`.

---

## Pre-release: version strings

Run the automated check first — it catches the most common drift:

```bash
pnpm run check:version-strings
```

- [ ] `pnpm run check:version-strings` exits 0 (CI also runs this on every PR)
- [ ] `TOOL_VERSION` in `src/lib/theme-engine.ts` matches the new `package.json` version
- [ ] `docs/attribution.md` sample attribution line (`%% Created with: Mermaid Theme Builder vX.Y.Z`) updated to new version
- [ ] `PALETTE_TOOL_VERSION` in `src/lib/palettes.ts` updated if the palette schema version changed — all other production files (`src/lib/exporters.ts`, `src/lib/extractor.ts`, `src/App.tsx`) import this single constant, so a schema bump is a one-line change (note: palette schema version is independent of the app version — only bump if palette output format changed)

---

## Pre-release: screenshot

Retake the README screenshot for the release version and update the stable
`docs/screenshot-latest.jpg` README alias:

```bash
pnpm build && pnpm serve &
pnpm run capture-screenshot
# then: git add docs/screenshot-vX.Y.Z.jpg docs/screenshot-latest.jpg
#       git commit -m "chore: refresh README screenshot for vX.Y.Z"
```

Alternatively, the `capture-screenshot` job in `release-gate.yml` runs automatically
on every version tag, uploads the refreshed image as a GitHub Actions artifact
(retained 30 days), and opens a pull request when the image changed. It attempts
to queue that PR for automatic squash merge, so protected `main` rules remain in
effect and the release job never pushes to `main`.

If the repository does not allow automatic merges, the queue attempt is
non-blocking and the PR remains available for a maintainer to review and merge
manually. Enable GitHub's **Allow auto-merge** repository setting to let these
updates merge automatically after required checks and approvals pass.

- [ ] `docs/screenshot-vX.Y.Z.jpg` visually reflects the release UI and preserves prior release screenshots
- [ ] README.md `![screenshot]` link resolves through `docs/screenshot-latest.jpg`

---

## Pre-release: documentation

- [ ] **CHANGELOG.md** — move all items from `[Unreleased]` into a new `## [x.y.z] — YYYY-MM-DD` section; add the comparison link in the footer block (e.g. `[x.y.z]: https://github.com/OKHP3/mermaid-theme-builder/compare/vPREV...vNEXT`); confirm an empty `[Unreleased]` section remains for future development items
- [ ] README.md reflects current feature list
- [ ] ROADMAP.md updated with released / deferred items
- [ ] docs/mermaid-capability-registry.md version tag updated
- [ ] AGENTS.md current

---

## Pre-release: build

- [ ] `pnpm --filter @workspace/mermaid-theme-builder run build` succeeds with no TypeScript errors
- [ ] No console errors in browser on fresh load
- [ ] Production build renders the default example correctly

---

## Release: tag and deploy

- [ ] Run CHANGELOG gate locally: `bash scripts/check-changelog.sh v{major}.{minor}.{patch}` — must exit 0 before tagging (CI also enforces this on tag push)
- [ ] Create a git tag: `git tag v{major}.{minor}.{patch}`
- [ ] Push tag to GitHub: `git push origin v{major}.{minor}.{patch}`
- [ ] Deploy build to hosting target
- [ ] Verify health check (see `docs/DEPLOYMENT.md`)

---

## Post-release

- [ ] Update `TOOL_VERSION` in `src/lib/theme-engine.ts` if version changed
- [ ] Note the release in ROADMAP.md under completed milestones
- [ ] Confirm Dependabot is active (`.github/dependabot.yml`)
