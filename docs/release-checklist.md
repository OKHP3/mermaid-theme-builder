# Release Checklist — Mermaid Theme Builder

Use this checklist before tagging and deploying any release.

---

## Pre-release: brand firewall

- [ ] Search the codebase for employer names and employer color names. Expect none outside the disclaimer.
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
- [ ] `pnpm check:older-mermaid` passes. It draws every example with a theme in the last releases of Mermaid 10, 11 and 12, and in the versions and settings of Notion and Loop. It needs the network and takes about half a minute
- [ ] `pnpm check:real-diagrams --mermaid <old>,<new>` shows nothing unexpected. It draws about 4,500 diagrams from Mermaid's own repository in both versions. See [legibility](legibility.md#check-a-change-on-real-diagrams)

---

## Pre-release: functionality

Run the following manual test scenarios:

### Test A — Flowchart (full theme support)
- [ ] Paste a flowchart diagram
- [ ] The detection chip in Apply shows "Flowchart"
- [ ] No blue capability note appears
- [ ] Select a brand preset — preview updates
- [ ] Click "Styled Code" — valid `%%{init}%%` Mermaid code copied
- [ ] Click "Markdown" — Markdown block with metadata copied
- [ ] Click "Prompt Scaffold" — prompt with style rules copied
- [ ] Toggle metadata comments off — metadata block absent from output
- [ ] Attribution badge is off at first
- [ ] Turn it on: a gray badge node is added to the copied code. Turn it off: it is gone

### Test B — Sequence diagram
- [ ] Paste a `sequenceDiagram`
- [ ] The detection chip in Apply shows "Sequence Diagram"
- [ ] No capability note appears
- [ ] Turn the attribution badge on: the copied code does not change, and it draws

### Test C — JSON (beta)
- [ ] Paste `json` on one line and `{"a": 1}` below it
- [ ] The detection chip in Apply shows "JSON & YAML"
- [ ] Capability note shows "Beta" and says that the syntax may still change

### Test D — Unknown input
- [ ] Clear input and type random text
- [ ] Yellow warning: "Could not detect diagram type"
- [ ] No blue capability note
- [ ] Export buttons remain accessible

### Test G — Diagram Inventory
- [ ] In Examples, click **Browse all supported families**
- [ ] Full-screen inventory panel opens
- [ ] Shows "35 Mermaid families · 10 gaps tracked" in header
- [ ] "All" tab shows both Mermaid Families and Capability Gaps sections
- [ ] "Native" tab shows only diagram types that Mermaid draws
- [ ] "Beta" tab shows only JSON & YAML
- [ ] "Gaps & Unsupported" tab shows only CAPABILITY_GAPS entries
- [ ] Search for "bpmn" returns BPMN 2.0 gap entry
- [ ] Search for "flowchart" returns flowchart entry
- [ ] Info button expands a note
- [ ] Close / Back to Builder button dismisses the overlay
- [ ] Flowchart shows "Native" status and "High" confidence
- [ ] BPMN 2.0 shows "Gap" status and "N/A" confidence
- [ ] Org Chart shows "Emulatable" status and "Approx. via flowchart" label

### Test H — ZenUML detection
- [ ] Paste `zenuml\n  title Test\n  A.method()`
- [ ] The detection chip in Apply shows "ZenUML"
- [ ] No capability note appears

### Test E — Brand presets
- [ ] OverKill Hill P³ preset loads and renders visually
- [ ] AskJamie preset loads and renders visually
- [ ] Glee-fully preset loads and renders visually
- [ ] Each utility preset (Ocean Depth, Forest Sage, Slate Ember, Violet Mist) loads correctly

### Test F2 — Example library
- [ ] In Examples, the search box and each sidebar group list examples
- [ ] Selecting an example draws it in the active palette. Changing the palette redraws it
- [ ] **Load into Apply Tab** sends the example's source to Apply
- [ ] Load the Rube Goldberg Showcase into Apply
- [ ] Applying a theme to the Showcase replaces its theme, keeps its other settings, and renders the flowchart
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

> External URLs (http/https) are intentionally skipped by the checker to avoid rate-limit failures. CI runs this check on every pull request (see `.github/workflows/link-check.yml`). Checked scope: every tracked Markdown file. `#heading` anchors are not checked.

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
export PORT=4173 BASE_PATH=/mermaid-theme-builder/
pnpm build
pnpm serve &
# Wait until http://localhost:4173/mermaid-theme-builder/ opens, then:
pnpm run capture-screenshot
# then: git add docs/screenshot-vX.Y.Z.jpg docs/screenshot-latest.jpg
#       git commit -m "chore: refresh README screenshot for vX.Y.Z"
```

The `capture-screenshot` job in `release-gate.yml` also takes the picture on
every version tag and keeps it as a GitHub Actions artifact for 30 days. When the
tagged commit already has `docs/screenshot-vX.Y.Z.jpg`, that's all it does. When
the file is missing, it opens a pull request to add it. That pull request needs
a maintainer to merge it, unless **Allow auto-merge** is on in the repository
settings. The job never pushes to `main`.

- [ ] `docs/screenshot-vX.Y.Z.jpg` visually reflects the release UI and preserves prior release screenshots
- [ ] README.md `![screenshot]` link resolves through `docs/screenshot-latest.jpg`

---

## Pre-release: documentation

- [ ] **CHANGELOG.md** — move all items from `[Unreleased]` into a new `## [x.y.z] — YYYY-MM-DD` section; add the comparison link in the footer block (e.g. `[x.y.z]: https://github.com/OKHP3/mermaid-theme-builder/compare/vPREV...vNEXT`); confirm an empty `[Unreleased]` section remains for future development items
- [ ] When the entry is long, start it with a short **What's new** list for readers who won't read it all. It becomes the top of the release notes
- [ ] README.md reflects current feature list
- [ ] `docs/roadmap.md` updated with released / deferred items
- [ ] docs/mermaid-capability-registry.md version tag updated
- [ ] AGENTS.md current

---

## Pre-release: build

- [ ] `pnpm typecheck` passes, and `PORT=4173 BASE_PATH=/mermaid-theme-builder/ pnpm run build` succeeds. The build alone does not check types
- [ ] Offline: load the production build, reload it once online, then go offline and reload. The app opens. `e2e/offline-reliability.spec.ts` covers this automatically
- [ ] No console errors in browser on fresh load
- [ ] Production build renders the default example correctly

---

## Release: tag and deploy

Every version gets a tag and a GitHub release, starting with 0.17.0. Versions
0.5.0 to 0.16.1 that have no tag stay without one. Don't tag them later: a tag
runs the release workflow stored in the tagged commit, which is an old one there.

- [ ] Run CHANGELOG gate locally: `bash scripts/check-changelog.sh v{major}.{minor}.{patch}` — must exit 0 before tagging
- [ ] Rehearse the release: open [Release gate](https://github.com/OKHP3/mermaid-theme-builder/actions/workflows/release-gate.yml), choose **Run workflow** on `main` and enter the version, such as `v0.17.0`. It runs every check below, shows the release notes in the run summary, and creates no tag, pull request or release. Start it when the other checks on `main` have finished, and don't merge until it ends. A rehearsal and a push to `main` cancel each other's checks. Tag the commit that you rehearsed
- [ ] Create a git tag: `git tag v{major}.{minor}.{patch}`
- [ ] Push tag to GitHub: `git push origin v{major}.{minor}.{patch}`
- [ ] Wait for **Release gate** to pass on the tag. It checks the CHANGELOG entry and the version in `package.json`, then runs CI, the browser tests, the link check and the skill tests on the tagged commit. It can't take back a tag that fails
- [ ] Open the draft in [Releases](https://github.com/OKHP3/mermaid-theme-builder/releases), read it and publish it. The release gate writes it from the CHANGELOG entry and never publishes it. To see the same text locally, run `node scripts/release-notes.mjs v{major}.{minor}.{patch}`
- [ ] Deploy build to hosting target
- [ ] Verify health check (see `docs/deployment.md`)

---

## Post-release

- [ ] Update `TOOL_VERSION` in `src/lib/theme-engine.ts` if version changed
- [ ] Note the release in `docs/roadmap.md` under completed milestones
- [ ] Confirm Dependabot is active (`.github/dependabot.yml`)
