## [Unreleased]

### Fixed
- Make small rust text readable in light mode. Six links, badges and buttons, and two more on hover, used the button rust, about 3:1 against the page. They now use the darker text rust that the shared tokens already hold, 4.7:1 or better. The numbers in the preview hints and the delete buttons also meet WCAG AA now.
- Keep buttons working while the app saves in the background. A click on a button in the clear or theme switch dialog could be lost in that moment.
- Show the app's standard focus outline on the renderer list.
- Correct the guides for people and agents. They said that a `process-map` diagram can't take a theme, and it can. They also left out what people ran into: the question when you switch palettes, the target that goes back to Generic, the destination that a theme check needs, and the colors that Obsidian ignores.
- Say that a copy failed when the browser refuses it. Most copy buttons said "Copied" anyway. The message now says what to do instead.
- Stop announcing every automatic save to screen readers while you type. A save that you ask for is still announced.
- Give the Reference tables names, column headings and row headings for screen readers. The buttons that expand the code editor and the preflight report now say if they are open.
- Write plain colors into the publish skill's SVG files. They held CSS variables, so LibreOffice, `rsvg-convert` and other programs that are not browsers drew black shapes. `--live-colors` keeps the variables for a web page that changes them.
- Show the right picture and description when someone shares a link to the app. The picture was a screenshot of 0.3 with colors the app no longer has, and its address was relative, which many sites can't read.

### Changed
- Shorten `AGENTS.md`. The folder map is now in `docs/repo-map.md`, and the project snapshot and release notes are in `docs/project-context.md`. No rule changed.
- Gather the evidence that the v1.0.0 readiness review asked for on core journeys, palettes and saved profiles, with new browser tests. The release cadence gate now starts at 0.17.0.
- Draw every format in the publish skill, now 0.5.0, without a browser. PNG used mermaid-cli, which downloads one and cannot draw a type that is new in Mermaid 13. The script also draws `process-map` diagrams, ELK layouts, the Hand-Drawn look and math, and fetches a package only when the diagram needs it. Its third argument, a browser config, is ignored with a note.
- The BPMN diagram skill (okhp3-mermaid-bpmn 0.5.1) says in its description that it also covers personal and household processes, such as a morning routine, a move or trip planning.

### Added
- Check the theme of every diagram in a pull request with a GitHub Action. It marks each diagram that has no theme or another one, and lists them in the job summary. See `docs/theme-check-action.md`.
- Say in the README how to install the Mermaid skills as a Claude Code plugin.
- Test the nine Mermaid skills as they ship on 18 new requests, twice on each of two models, and test whether the right skill gets chosen. The skills help the smaller model most. Requests, grades and limits are in `docs/skill-release-test/`, and `docs/skill-maturity-review.md` sums them up.
- Check a change to the theme engine, or a Mermaid update, on about 4,500 real diagrams with `pnpm check:real-diagrams`. It draws those whose code changed, before and after, and lists the ones that got worse.
- Enter the Mermaid version that your Confluence app or self-managed GitLab runs, under Target in Apply or in the document review. A centered pie legend then gets a color that can be read there, and the checks for diagram types use that version. A diagram that holds only `info` shows the version on any Mermaid host. The app remembers it in this browser only and leaves it out of themes and share links.
- Ask for `agentflow-beta` in the document review when a host runs Mermaid older than 12.4, such as Notion. Those versions do not read the plain name.
- Take the same version in the theme builder skill, now 0.7.9: `--mermaid-version` for `check-drift.mjs`, `mermaid-version` for the GitHub Action, and a fourth argument for `apply-theme.mjs`. `validate-theme.mjs` also warns when the words on a flowchart's arrows are hard to read on their own background.
- Recognize `process-map` and `bpmn-beta` diagrams in the theme builder skill, now 0.7.10. `apply-theme.mjs` writes the header that Apply offers for them, where it used to warn that it found no known diagram type. A process map that an older version of the skill themed can now show up as a different theme in `check-drift.mjs`. Run `apply-theme.mjs` on it again.
- Name a palette as the app shows it, such as "Ocean Depth", in every script of the skill and in the GitHub Action. A name that is unknown gets the list of palettes.
- Finish short requests, such as "Ocean Depth for GitHub", from `llms.txt` alone. It now has the exact commands, the palette and destination names, and what to do when one isn't given.
- Run the commands shown in the guides in a test, and compare the names there with the app.
- Open Apply or Compose straight from the icon of the installed app.
- Run the tests that depend on the browser in Firefox and in WebKit, the engine of Safari, at desktop and iPhone size. A release runs the whole suite in Firefox and WebKit. All tests ran in Chromium only.

### Removed
- Remove two retired Replit cleanup skills, `okhp3-repl-repo-janitor` and `okhp3-replit-repl-janitor`, and the unused `.canvas/` image. `okhp3-replit-repository-janitor` in OKHP3/skillz replaces both skills.

---

## [0.17.0] - 2026-12-31

**What's new**

- Class names now say what a step is, such as `step`, `decision` and `external`. The Class Library finds old names in a saved diagram and renames three of them, each with one click.
- Extract splits a diagram into a content file and a style file. Change the colors, then rejoin the two with the content untouched.
- A theme now reaches diagrams inside other diagrams, where some labels used to disappear.
- Microsoft Loop accepts the exports. It used to refuse every one, because of a line that was too long.
- Menus and dialogs work from the keyboard, and phones can zoom in.
- A shared theme can no longer put a script in an SVG download.

[Open the app](https://okhp3.github.io/mermaid-theme-builder/) or try the [visual guide](https://okhp3.github.io/mermaid-theme-builder/guide/).

Versions 0.15.0 to 0.16.1 were published without tags, so the comparison link starts at 0.14.0.

### Changed
- Name the classes in the Class Library and the Prompt Scaffold after the roles in the ReFolDec registry, such as `step`, `decision` and `external`. There are 19 instead of 16. `gate` is now `decision`, `outOfScope` is now `external` and `redDash` is now `alert`. The style names `primary`, `secondary`, `tertiary`, `platform`, `accent`, `deepBlue` and `slate` are no longer offered.
- Use the same role names in the governance skill's profile template. Profiles that already declare other names stay valid. The skill is now 1.3.1, refreshed from its home in OKHP3/skillz, with corrected paths to the other Mermaid skills. It checks a diagram's colors with the theme builder's drift check, so a diagram themed for GitHub or Notion can pass, and every result has one grade.
- Suggest a class name for a typo only when more than half of its letters match.
- Find more in the Mermaid repair skill: a flowchart node ID that has two labels, which draws without an error and loses the first label. The skill removes semicolons only where they break a diagram or show up in it. In flowcharts and between sequence statements they are harmless.
- Copy version 2.0.0 of the ReFolDec role registry, where `question` has a palette token of its own. Role names and the colors in this app stay the same.
- Set all footer text at one size, 11 px. It was 9 and 10 px. The links are underlined on hover.
- Make the header buttons slightly brighter, as in BPMN for Mermaid.
- Correct the Mermaid skills where a live test showed a fault. The repair skill delivers a repair apart from content changes. The BPMN skill (0.5.0) no longer writes a BPMN file by hand. The publish skill (0.4.1) says that a mermaid.live link holds the whole diagram. The governance skill does not fail a diagram on a rule that the team's standard lacks. The architecture skill (0.4.1) asks for a protocol only when the source states one. The core skill (0.5.0) lists more reserved words that fail as a node ID, and says which fail only without a label.

### Added
- Check the picture, not only the syntax, in the Mermaid repair skill. It now finds a step drawn in the wrong subgraph and a `linkStyle` number that points at the wrong arrow. Both parse without an error. The skill is now 0.7.0, with a worked example.
- Keep arrow styles on their own arrows in the Mermaid update skill, now 0.5.1. It numbers the arrows again after an edit and writes an arrow that leaves a subgraph after the last `end`.
- Recognize the old class names in saved diagrams. The Class Library shows their class lines and renames the three that have a new name, definition and uses together. Nothing is renamed without a click.
- Copy a theme's colors for a `process-map` or `bpmn-beta` diagram. Apply shows them as a header to paste above the diagram, says which page the theme is made for and links to BPMN for Mermaid, which draws it.
- Open the visual guide from Reference. Practice with a revision loop, choose a file format and copy a short task for an agent.
- Start a new theme with neutral colors and default settings, independent of the current palette.
- Separate a diagram into content and style files in Extract. Edit hex colors visually, compare the content with the styled result and rejoin a matching pair.
- Preview the current Apply diagram in Compose. Switch back to examples without changing the working source. Prompt and example exports keep using their own inputs.
- Say what the app does on the welcome screen, and link the related projects from it.
- Show an install command for every agent skill in Reference, with a copy button. Each command also installs the skills that one needs.
- Test the nine Mermaid skills with 30 requests, each answered with and without the skill. The requests, results and limits ship in each skill's `evals/` and `benchmarks/` folders, and `docs/skill-maturity-review.md` sums them up. Five of the skills changed after their run, and their records say so.

### Fixed
- Install the theme builder skill as a whole folder in Cursor. The README copied `SKILL.md` alone to a rules file, so its script commands had nothing to run. It now lists the skills folder for five agents.
- Leave out class names that stop a diagram from drawing: `note` in class diagrams, and `actor` and `note` in use case diagrams. The Class Library offered `actor` there.
- Keep a centered pie legend readable on its slices. It took the title color, which disappeared on some slices in all seven themes. Code for any Mermaid version gets paler slices, because versions before 11.16 write that legend beside the pie. A donut keeps the page color, because its legend starts in the hole.
- Let the security scan of the theme builder skill read every file to the end. Since 0.7.4, the skill writes its generated core without template literals, and its tests run scripts in a thread instead of starting a program. Generated diagrams do not change. Import errors for palette files now name fields in single quotes.
- Write a theme for Microsoft 365 on several lines. Loop refuses a diagram that has a line of more than 200 characters, and the init directive was longer than that in every export. When one of your own lines is too long, the preflight, the copy and download messages and document review name Loop, the line and its length. Document review leaves that diagram unchanged. The skill's scripts give the same warning.
- Stop the theme builder skill's scripts from hiding a mistake. The skill, now 0.7.8, refuses an unknown renderer, scaffold format or theme color, and says so in one line. `normalize-mermaid.mjs` returns the diagram when other code blocks come before it. `check-drift.mjs` also reads fences in nested lists and quotes, MkDocs containers and MDX components, which it left out without a word. The long-line warning for Loop also appears when the theme file names Loop.
- Correct the skill's guide on which renderers get front matter, on the `unknown` support level and on what fills a node.
- Always copy an init directive for Notion and Microsoft 365 from the "Use in" list in Reference.
- Color a directive that runs over several lines correctly in the code view.
- Record the Mermaid versions that Notion (12.1.0) and Microsoft Loop (11.16.1) run, read on 2026-12-31 from the code that they serve. A centered pie legend now has a readable color in code for both. Apply and document review say when a type is too new for them, and document review selects compatible diagrams there. Neo and Hand-Drawn are listed as unknown instead of unsupported.
- Say in Apply that Notion changes some colors of a theme in YAML front matter. It no longer suggests front matter for Notion.
- Keep a centered pie legend readable in the preview for every destination. The preview runs the bundled Mermaid, so it takes the colors for that version. For Confluence, Apply says that this legend can be hard to read, because the version depends on the app.
- Correct the Mermaid version listed for Confluence. Three checked apps name 11.10 to 12.x, not 10.x. The theme builder skill has the same corrections.
- Keep messages readable in a sequence `rect` with no color. Three themes fell below 4.5:1.
- Keep the guide and other secondary pages out of the offline app shell cache.
- Use edits made in the Code view everywhere. The Live Editor button and the SVG and PNG downloads left them out, although Copy and the other downloads kept them.
- Describe the theme settings correctly in the Markdown export. It named the `%%{init}%%` directive even when the code used front matter.
- Keep branches with unmerged commits in the `git-decrapify` helper of the Replit repository skill. One answer used to delete every `subrepl-*` and `agent/*` branch, merged or not.
- Restore the changelog entries for 0.1.0 to 0.5.0, which a merge dropped on August 5. Use the changelog names for early versions in the project charter and the project history example.
- Check the diagram declaration when planning document themes. Flowchart nodes named `bpmn-beta` stay eligible, and BPMN timers keep their original source.
- Recognize `process-map`, the first word of BPMN for Mermaid diagrams since plugin version 0.4.0. Document review says that the diagram needs the plugin, as it does for `bpmn-beta`, and leaves its source alone. The guides and two skills name the new word.
- Name the BPMN for Mermaid plugin, with a link, when Apply or Extract gets a `process-map` or `bpmn-beta` diagram. Apply called the diagram invalid and said to start with a type such as `flowchart LR`. Document review links to the plugin too, and the BPMN-lite example names it.
- Offer a `process-map` diagram separately when a paste holds several diagrams. It was joined to the one before it, which then failed to draw.
- Keep a flowchart in one piece when an edge starts at a node named after a diagram type, such as `timeline --> B`. Apply took that line for a second diagram.
- Edit individual class colors without rebuilding entire declarations. Preserve widths, dashes, opacity, comments and other properties. Show ambiguous definitions as read-only.
- Name BPMN for Mermaid in the BPMN 2.0 entry of Reference, with a link. The entry named only other tools.
- Send agents that need BPMN to skills that exist. The theme builder skill named `okhp3-bpmn-for-mermaid`, which was never published. It now names `okhp3-visual-process-modeling` and `okhp3-mermaid-bpmn`. A test checks the skill names in every skill.
- Stop asking for a separate diagram for each audience when one text can serve them all. The core skill says to write one foldable `process-map` text for a business process, and keeps separate diagrams for everything else.
- Correct two claims in the BPMN skill. GitHub does make the boxes of a diagram links, and a BPMN tool can open the file that `okhp3-visual-process-modeling` writes. The taxonomy no longer says that no text tool covers BPMN.
- Sync the shared design tokens again. The weekly workflow looked for markers that did not exist, skipped its work and still reported success. It now copies the marked block from OverKill Hill's `theme.css`, and fails when the block is missing or damaged. No token value changes.
- Show the blueprint grid behind the page. The app shell and the welcome screen covered it with a background of their own.
- Make the "Skip" link on the welcome screen readable. It had a contrast of 2.7:1. Its spoken name, and those of the four cards, now match the text on screen.
- Print dark mode with light text throughout. Headings and buttons came out black on the dark page.
- Use the diagram type and Download menus from the keyboard. Focus moves into the menu, arrow keys and typed letters move through it, and Escape or a choice returns to the button. The prompt dialog now takes focus, keeps Tab inside, scrolls on short screens and says when it has copied.
- Show keyboard focus in high-contrast mode, and on the Compose preview list in every mode.
- Allow pinch zoom on phones, and stop cutting off Class Library descriptions when text spacing is widened.
- Say so when **Copy code** in Apply fails, and keep keyboard focus where it was when a browser blocks the clipboard.
- Open the app when a saved preference has the wrong type. It stopped on an error page that a reload could not clear.
- Say to reload the page when a preview needs a file that a newer release replaced.
- Reject a theme link that is too long before decoding it.
- Run CI, the browser tests, the link check and the skill tests on every release tag, and check that the tag matches the version. The release check looked at the changelog only. It can now be rehearsed before the tag, drafts the GitHub release from the changelog, and opens a screenshot pull request only when the tag has no picture.
- Color diagrams inside a flowchart, swimlane or state node. They took only the outer diagram's colors, so labels in 15 types could disappear. The theme builder skill does the same. The type name on a folded block reads too.
- Keep an init directive inside an embedded diagram there. It used to move to the outer diagram and change every other one.
- Keep a diagram whole when the diagrams inside it are not indented. The app split it into broken pieces.
- Keep linked Gantt tasks readable. Mermaid writes them in dark blue, so their bars turn pale. A linked name beside a short bar on a dark page can still be hard to read.
- Keep C4 text readable on a pale or dark fill that you chose. On a mid-tone fill it can fall to about 3.8:1.
- Keep top-level treemap leaves readable on a light or dark page. In code for a named host they reach about 4.3:1.
- Theme a diagram that repeats the opening `---` of its front matter, and one that needs the space at the end of its last line.

### Security
- Keep a script out of the SVG download when a shared or imported theme has a harmful font name. Font names, colors, theme names and descriptions can no longer add lines, tags or Mermaid settings to any export. The theme builder skill has the same fix.

---

## [0.16.1] - 2026-12-24

### Added
- Write the reference files of the Mermaid skill family. Twelve of them were empty outlines: BPMN elements, gateways, swimlanes, sub-processes, C4, architecture, solution patterns, ER and class diagrams, schema documentation, output formats and publishing. A reference for block and packet diagrams and two process examples are new.
- List all 35 diagram types of Mermaid 13 in the core skill, with the word that draws in every version since the type appeared. The list stopped at 27 types and Mermaid 11.15.
- Draw SVG and text in the publish skill with the command that ships with Mermaid 13, without a browser. PNG still uses mermaid-cli. Both versions are pinned.
- Test every diagram in the skill references against Mermaid's grammar, and the list of types against the registry.

### Changed
- Follow BPMN in the `okhp3-mermaid-bpmn` skill: one shape for every task, and a thin, double or thick ring for start, intermediate and end events. Recommend real swimlanes from Mermaid 11.16. Drop the claim that no other skill covers BPMN.
- Bring back the worked examples and renderer tests that only the copies in OKHP3/skillz had.

### Fixed
- Keep a translucent theme background translucent in SVG and PNG downloads.
- Stop the repair skill from moving the diagram type above the front matter.

---

## [0.16.0] - 2026-12-24

### Added
- Switch a Markdown document's destination without losing the working copy. Filter diagrams that need attention. Keep incompatible blocks unchanged and choose explicitly when a host's support is unknown.
- Include the destination, version evidence and reason for each decision in the JSON report. Diagram text and labels stay out of the report.

### Fixed
- Preserve user nodes and edges that share a name with an attribution badge. Keep inline YAML maps and explicit layout choices when applying a theme.
- Use the document's Sankey node colors in previews and exports. Keep private node names out of reusable style briefs.
- Distinguish hosted runtime selectors from the audit runner. Coordinate registry retries and report incomplete lookups.

---

## [0.15.0] - 2026-12-24

### Fixed
- Copied code works for sequence and class diagrams. The attribution badge is flowchart syntax, but it was on by default and went into every diagram type, so Mermaid refused every sequence and class diagram that carried it, and state diagrams got stray boxes. It now goes only into flowcharts and is off until you turn it on.
- Swimlanes keep their lanes and mindmaps their shape in code for GitHub and the other named destinations. Every such export set the `dagre` layout, which takes both away. Theming an older export again removes that setting.
- The preview and the diff show the code that you copy. Both used Mermaid 13 code for every destination.
- The Neo look takes its outlines from the theme. In 11 diagram types they ran from Mermaid's own blue to red.
- A theme's font reaches the diagram. Mermaid blanks a theme variable that holds a hyphen, as in `sans-serif`, so no theme's font ever showed. The preview now loads the font before it sizes shapes, and SVG and PNG downloads carry it.
- Charts can be told apart in the brand themes. Two series could share a color, and a bar or the largest pie slice could match the page. Series, slices, branches, people, flows, treemap sections and event kinds now get distinct colors that start from the theme's own. The distances are checked for red-green color blindness.
- Themes with dark nodes on a light page, or light nodes on a dark one, keep node text and page text apart. One color served both, so one of them was hard to read.
- Prompt scaffolds hold only examples that Mermaid draws. Six of 35 did not parse, 16 taught flowchart classes for another diagram type, and one named a keyword that does not exist. They are also shorter.
- Reset on a saved theme goes back to its last save. It loaded the colors of another palette before.
- Syntax warnings agree with Mermaid's own parser. They no longer appear on diagrams that draw, and they catch brackets in an unquoted label.
- Applying a theme keeps your diagram's title, layout, curve and other settings. Before, they were deleted, and theming a diagram twice with the badge on could break its syntax.
- SVG downloads are drawn with fixed colors, so they work outside browsers. Since 0.12.0 they were solid black with no text in librsvg and resvg, because Mermaid 13 writes CSS variables.
- PNG and SVG downloads paint the theme's background. Dark themes no longer export as light text on a white PNG.
- A render error points at the line in your own code and offers to take you there.
- A single edited color can be reset in Compose and Apply. The reset button did not appear before.
- The `.css` download now changes diagrams. The old file used names Mermaid never read.

### Security
- Resolve es-toolkit to 1.54.0 and postcss-selector-parser to 6.1.6 in the Workbench package for GHSA-mc5p-3gj7-h877 and GHSA-67xj-gfww-g738.

### Added
- **Page theme** (Compose, under Export Theme, and the `.css` download): a stylesheet that recolors every Mermaid 13 diagram on a site. Optional dark mode follows the reader's system or the site's own switch.
- **What each color controls** in Reference, measured from Mermaid. A color picker also says when its color does nothing for the diagram on screen.
- Every diagram type has a gallery example. Cynefin, Railroad, Swimlane, Use Case and Tree View did not.
- `pnpm check:older-mermaid` draws every example with a theme in Mermaid 10, 11 and 12, which the app does not bundle.
- The headless skill package runs the app's own engine and palettes, so its output is as readable as the app's. It includes `check-drift.mjs`, which finds diagrams in a repository that lost the team theme.

### Changed
- **Theme a document** writes headers that work on Mermaid 10 to 13, like the rest of Apply, and names the versions or the destination that they are for. Its check draws the exported colors.
- 18 diagram types are no longer labeled beta or experimental, because Mermaid 13 took them out of beta. Only JSON and YAML still are.
- Syntax tips show one checked sample for each of 34 diagram types, with the notes from the capability registry.
- The preview can show a light page, a dark page or the theme's background, and the contrast badge measures against the one you choose.
- The Legibility section in Compose also checks body text on nodes and on edge labels. The preflight report in Apply says when a theme's own text is hard to read.
- **Compare samples** shows all 34 themeable diagram types at once, in the theme you are editing.
- Every Mermaid 13 diagram type with its own color variables is themed, with text colors chosen to be readable on their fill.
- Compose and Apply give the diagram more room. On a 1280 by 800 screen the Apply preview was 152 pixels high and is now 416.
- "Primary (nodes)" is now **Primary** and "Main background" is now **Node fill**, because Mermaid fills flowchart, class and ER nodes from `mainBkg`.
- Preflight warns when a destination's Mermaid is too old for the diagram type. The oldest version for each type was measured on every minor release from 10.2 to 13.0. A `c4-beta` diagram gets a note that only Mermaid 13 draws it.
- The 500-character warning for GitHub theme directives is gone. On 2026-12-23 GitHub applied a theme at every length tested, from 564 to 50,984 characters.

### Exports look different
- The default export works on Mermaid 10 to 13. It was for Mermaid 13 only, which few hosts run. It now carries the Mermaid 13 theme plus the few names that older versions read. For code without those names, choose Mermaid Live.
- Code for GitHub, GitLab, Notion, Obsidian, Confluence, CLI and Microsoft 365 is made the same way, so it keeps working when a destination upgrades.
- In code for a named destination, text outside shapes is now a mid-tone so that it reads on both light and dark pages. It reaches 4.3:1 on white and on `#0d1117`, below the 4.5:1 AA level, because no single color reaches 4.5:1 on both. Journeys, use cases, Gantt task states, and sequence diagrams with a figure use one color inside and outside their shapes, so their shapes turn pale or dark enough to carry it.
- C4 diagrams are colored through `config.c4`, from a dark person to a lighter component. External elements are gray.
- Types that first had a `-beta` name, such as Sankey, XY Chart, Radar and Architecture, are written with it, because every version since draws it. The plain names came later. Mermaid 10, for example, draws `sankey-beta` but not `sankey`.

---

## [0.14.0] - 2026-12-23

### Added
- Apply one theme to multiple diagrams in a Markdown document. Preview the original and themed diagrams, compare measured label contrast, and choose which changes to include.
- Copy or save the resulting Markdown with prose, existing settings, and skipped diagrams intact. Reapply another theme without stacking generated headers.
- Save a reusable style brief with the selected families' headers and a separate JSON report with counts and contrast measurements. Both omit diagram bodies.
- All 35 registered families now have a source example tested with Mermaid 13. Added Cynefin, Railroad, Swimlane and Use Case examples.
- The visual guide in `docs/visual-guide.md` uses seven themed diagrams to explain starting points, the four steps, what Apply changes, the legibility check, exports, and the wider stack.
- Agent quickstart in `docs/agent-quickstart.md` and an `llms.txt` served at the site root, so an agent can route a styling request without a long prompt.

### Changed
- Refresh `docs/okhp3-visual-language-stack.md` with a rendered stack map, current skill names, version pointers and the one-owner rule for skill packages.

### Compatibility
- Checks run locally in Mermaid 13.0.0. Legacy exports use a Mermaid 13 equivalent for preview. Verify the result in the destination renderer. Existing single-diagram exports and saved themes keep their formats.

### Fixed
- Repair five examples rejected by the Mermaid 13 renderer and update the related syntax hints. Set readable label colors for Tree View, Event Modeling, Cynefin and Railroad without changing declared palette colors.
- Measure labels inside a faded group the way SVG draws them. A readable label that shares an `opacity` group with its shape is no longer reported below AA.
- Include CSS backgrounds painted by HTML labels in the contrast measurement. A label on a CSS gradient or image counts as not measured.

---

## [0.13.0] - 2026-12-23

### Added
- Measure text contrast in every diagram preview. A badge reports how many labels reach WCAG AA. Its details list each color pairing with its ratio and can outline low-contrast labels on the diagram.
- Check a theme's own colors in Compose. The Legibility section shows every text color on every fill and fixes a low-contrast pairing in one step.
- Simulate protanopia, deuteranopia, tritanopia, and no color in any preview. The simulation is never stored and never applied to exports.

### Changed
- Keep derived labels readable. Family-specific colors such as actor labels, pie slices, branch labels, and scale slots now reach AA on the fill they are drawn on. Colors a palette declares are never rewritten.
- Color Mermaid 13 mindmaps and treemaps from the palette. Packet and Venn labels now follow dark themes.
- Darken the Glee-fully title color from `#d94f63` to `#d02d44`. The coral stays as the border and line color.

### Fixed
- Stop Ocean Depth, Forest Sage, and Violet Mist from drawing dark labels on dark fills in sequence, state, Gantt, journey, quadrant, timeline, mindmap, C4, and Git diagrams. A sweep of every built-in theme and gallery example found 1,135 of 8,436 labels below AA before this release and 10 after, all in one example that hard-codes its own label colors.
- Remove a race in the Examples scroll-restore browser check.

See [legibility check and guard](docs/legibility.md) for the method, limits, and regression gates.

---

## [0.12.1] - 2026-12-22

### Fixed
- Keep the destination picker and all three diagram looks visible in the Apply source pane. Announce the selected look to assistive technology.
- Stack syntax examples and class guidance when space is limited. Check flowcharts and sequence diagrams at phone, tablet, and laptop widths.

---

## [0.12.0] - 2026-12-22

### Added
- Preview Mermaid 13 diagrams with built-in ZenUML, ELK layouts, and hand-drawn outlines. Inspect renderer warnings without losing the diagram.
- Recognize Agentflow, JSON and YAML diagrams, the version display, and additional declaration aliases in pasted diagrams. Try four new examples.

### Changed
- Share a strict renderer across previews and image downloads. Use Mermaid 13 theme settings for generic and Mermaid Live exports and retain legacy settings for other destinations.
- Refresh the application, Workbench, test tools, and CI runtime pins. Preserve saved themes and the one-day installation policy.

### Fixed
- Use the full SVG viewBox for responsive PNG downloads, keep diagram titles accessible, and apply typography to Mermaid 13 labels.
- Update the test environment to ws 8.23.4 for GHSA-37g9-w4hg-h9qr.

---

## [0.11.1] - 2026-11-04

### Fixed
- Keep arrow, Home, and End keys on theme-management buttons from changing the selected theme. Preserve modified keyboard shortcuts and normal theme-radio navigation.
- Restore lost keyboard focus after confirmed theme deletion without interrupting a user who has moved to another control.
- Add regression checks for keyboard selection, delayed deletion, canceled deletion, focus ownership, and preserved theme and diagram data.

Increment 5 is a bounded keyboard-safety repair. Theme storage, export contracts,
the Forge design, and all dependency pins are unchanged.

---

## [0.11.0] - 2026-11-04

### Changed
- Pin Mermaid to stable 12.3.0 after compatibility review, retaining Classic/Dagre defaults and all existing theme data and export contracts.
- Support vendor flowchart step animation and BPMN element shapes without claiming formal BPMN support or adding a new diagram family.
- Resolve ELK to 0.12.1 and remove Mermaid's unused uuid dependency. DOMPurify remains at the already-patched 3.4.17 resolution.
- Add rendering checks for adjacent edge IDs, BPMN shapes, ordered steps, reduced motion, and nested ELK graphs alongside existing preservation tests.

---

## [0.10.1] - 2026-11-04

### Fixed
- Scope offline caches to this application, preserving sibling applications and ambiguous legacy caches.
- Fetch current page content online, cache only validated production pages and hashed assets, and avoid freezing development modules.
- Verify a warmed offline reload and return online without changing saved themes or diagram source.
- Restore the editor when mobile Theme focus is selected during comparison, and remove an inactive gallery control reference.
- Use shared spacing tokens for the gallery without changing its default dimensions.

---

## [0.10.0] - 2026-11-04

### Added
- Compare one theme across Flowchart, Sequence, and ER samples on demand, with family and destination guidance.
- Prepare the next diagram paste without clearing existing source or changing the selected theme.

### Fixed
- Use the selected sample's actual family and the complete theme's output format in Compose previews.
- Serialize Mermaid preview initialization, rendering, and style cleanup; skip obsolete queued renders.
- Keep the comparison preview usable on compact screens and preserve the full catalog selection when closing it.

---

## [0.9.0] - 2026-11-04

### Added
- Complete local themes with isolated appearance, typography, destination, export, and provenance settings.
- Explicit save and copy actions, recoverable drafts, searchable collections, reviewed imports, complete share links, and saved-library backup and restore.
- Additive legacy recovery, verified browser writes, cross-tab conflict protection, and separately labeled workspace recovery downloads.

### Changed
- Remove the three-theme limit while preserving existing diagram, preview, export, and legacy import workflows.
- Export complete theme JSON from Apply and Compose. Keep the color-only legacy export separately labeled.

Increment 2 was approved by the owner for gated merge and release on 2026-11-04.

---

## [0.8.0] - 2026-11-03

### Changed
- Introduce a theme-first workspace with named-theme actions, a larger diagram area, focused mobile views, and preserved routes and storage contracts.
- Replace misleading rendering choices and universal readiness wording with destination-aware guidance. Keep valid saved preview samples; use a compact starter for new sessions.

### Fixed
- Keep the desktop diagram preview usable when a saved export-code panel is open.
- Associate the theme-name field with its label and keep the Save theme dialog keyboard-contained with focus return.
- Migrate pnpm's build policy to its current allow/deny map, explicitly deny dependency-driven Git hook setup, and verify repeat frozen installations in CI.

---

## [0.7.0] - 2026-11-02

### Changed
- Pin Mermaid 12.2.0 and stable workspace dependencies, with a daily exact-pin update proposal workflow and capability-review gate.
- Migrate to native pnpm 12.16.1, test CI on Node 26 LTS and Python 3.15, and retain Replit's supported Node 24 host until its system-library migration is verified.
- Patch source-map-js, PostCSS selector parsing, and Vitest mocker advisories without bypassing the release-age policy.
- Keep visible control text in accessible names and support Replit's native npm wrapper with the pinned package-manager launcher.
- Let Vite optimize Mermaid's nested CommonJS dependencies and verify all nine compatibility cases through both production and development servers.
- Repair the Mermaid 12 lockfile, pair it with ZenUML 1.0.1, and retain the existing sanitizer and release-age security controls.
- Pin Classic and Dagre in preview initialization and both export formats rather than inherit changed renderer defaults.
- Recognize the new use case beta family with limited-support guidance. Its bundled example and broader styling validation remain pending.
- Add positive browser-render checks for the changed layout families and ZenUML.
- Require the Mermaid 12 browser floor: ES2024 and Safari 17.4 or newer. Node 24 remains the project runtime.
- This compatibility release does not mark the broader Governance Profiles roadmap or v1.0 gates complete.

---

## [0.6.4] - 2026-10-26

### Fixed
- Recover invalid saved output formats with the selected renderer's recommendation and clear stale override flags. Keep explicit valid choices and hide redundant reset actions.
- Select the pinned pnpm through Node 24's bundled Corepack in CI and Pages, caching its verified download to avoid repeated registry outages and the stalled action self-installer.
- Run the dependency-free link and source-reference checks without installing the workspace, so package-manager setup cannot exhaust their five-minute job limit.
- Keep overlay controls, customized palette labels, and expanded reference content readable in both themes. Make the export preview keyboard-scrollable and separate the Compose color reset from its section toggle.

### Added
- Verify direct mobile tab bookmarks and saved-format recovery with regression tests.
- Scan menus, dialogs, persisted profiles, customized states, and the mobile expanded editor for Critical and Serious WCAG findings.

---

## [0.6.3] - 2026-09-20

### Fixed
- Patch the dependency-level DOMPurify, selector parser, and Vitest advisories; use official core renderer entry points and document the remaining ZenUML embedded-sanitizer review.
- Reconcile supported dependency and Actions updates, including Mermaid 11.17.2 rendering fixes. Keep ZenUML on its compatible pinned release.
- Typecheck the retained preview scaffold in CI and migrate its calendar, chart, and resizable-panel wrappers to their current APIs.
- Restore the missing Apply workspace layout styles and refresh the release screenshot while preserving older release images.

### Changed
- Audit all workspace dependencies, locked packages, runtimes, and GitHub Actions daily; group related Dependabot updates and maintain one review issue for unresolved version changes.
- Use the project's Corepack-selected pnpm in commit and Replit post-merge hooks.
- **Palette schema version is now a single constant** (`PALETTE_TOOL_VERSION` in `src/lib/palettes.ts`). All production files that embed a palette `toolVersion` field now import this constant instead of repeating the string literal, so a palette schema bump is a one-line change. The `check:version-strings` consistency guard continues to catch any drift automatically.
- **Privacy-respecting analytics**: Plausible records one aggregate pageview with only the origin and pathname. Query strings, hash fragments, Mermaid code, palette data, localStorage values, and custom properties are excluded.

### Added
- Technology inventory, source-linked version report, and a GitHub/Replit/Windows synchronization runbook.
- **Plausible pageview script**: the first-party transport sends only the sanitized pageview created by `src/lib/privacy-analytics.ts`, with a null referrer and `no-referrer` request policy.

### Fixed
- Discover source references with Node on Windows and preserve Windows line endings when checking or regenerating the skill catalog.
- Keep simulated component tests independent of external font stylesheet downloads; browser tests retain real rendering coverage.

---

## [0.6.2] - 2026-09-04

### Fixed
- Restore the final newline in family syntax hints data so CI and Pages formatting checks pass.
- Use the full Forge foreground token for the preview zoom counter to meet text contrast requirements.

---

## [0.6.1] - 2026-08-05

Privacy integrity fix, process governance scaffolding, renderer-aware init-directive length warning, and skills catalog truth sync.

### Removed
- **Google Analytics (GA4)**: measurement ID `G-VJ1BKXS27H` removed from `index.html`; `usePageTracking` hook deleted and all call sites removed from `App.tsx`. The app now makes zero outbound network requests during normal use. This corrects a contradiction between the public "no data collection" claim and the actual runtime behaviour.

### Changed
- **Privacy copy**: README feature list updated to state explicitly that Mermaid code, palette data, and exports stay in the browser and no data is sent to any server.
- **Skills catalog reconciled**: `src/data/skills-catalog.ts` now registers all 10 skills on disk. `okhp3-skill-promotion` v0.1.0 was present in `skills/` and listed in the README auto-catalog but missing from the app's Reference tab source. Added. Stale drift notes removed from `README.md`.

### Added
- **`DECISIONS_NEEDED.md`**: standing process record at repo root. Any future proposal to add analytics must open an entry here and wait for explicit owner sign-off before any tracking code is written. Analytics policy entry included and resolved.
- **Renderer-aware init-directive length warning**: `src/lib/init-directive-length.ts` new utility; `initDirectiveSafeLength` field added to all 8 renderer profiles (GitHub/GitLab: 500 chars field-observed; mermaid.live/Obsidian/CLI: unlimited; Notion/Confluence/M365: unverified). Advisory wired into `exportAdvisories` in `ApplyTab.tsx`; fires when directive exceeds renderer ceiling. 28 unit tests added.

---

## [0.6.0] - 2026-08-04

Phase 2 P0 capability fixes, plus documentation truth sync across all public surfaces.

### Added
- **Extract tab restored**: dedicated Extract nav tab re-registered in `AppTab`, `TAB_CONFIG`, and the hash router. `#extract` URL resolves to the tab. The embedded Extract shortcut in Compose is retained for Compose-flow users.
- **Renderer-aware output format toggle**: `%%{init}%%` / YAML frontmatter two-button pill in the Apply tab ExportToolbar. Defaults to the renderer-recommended format (`getRendererDefaultOutputFormat` in `renderer-parity.ts`): frontmatter for mermaid.live, GitHub, Obsidian; `%%{init}%%` for all others. User preference persisted to localStorage.
- **Stroke/border width control**: "Node border width" button group (Default / 1 px / 2 px / 3 px / 4 px) in the Compose tab Look section, matching the existing font-size stepper pattern. Wired through `buildClassDefLibrary` / `buildClassDefString` in `theme-engine.ts` as a global classDef `stroke-width` override.
- **YAML frontmatter generation**: `buildFrontmatter()` extended to accept `family`, `look`, `fontSize`, and `typography`, applying the same overlay logic as `buildInitDirective`. `generateThemedCode()` now respects `options.outputFormat`.

### Changed
- **Renderer parity matrix**: README and Reference tab now correctly show 8 renderers; m365-loop / Microsoft 365 / Loop row added to the README summary table.
- **Skills catalog (README)**: auto-generated README catalog block regenerated to 10 skills; `okhp3-mermaid-governance` v1.1.0 and `okhp3-skill-promotion` v0.1.0 now appear in the README table. Note: registration of `okhp3-skill-promotion` in `src/data/skills-catalog.ts` (app Reference tab) was completed in v0.6.1.
- **README**: family count updated from "27+" to "31 (18 native, 13 partial/beta) + 10 documented gaps"; Exports section rewritten to document all 8 Download formats; Tabs table updated to include Extract.
- **package.json**: version bumped to 0.6.0.

### Removed
- **Neutral Enterprise palette**: references removed from planning documents. The palette was never implemented in code. No user-facing change.

### Version tag evaluation - v1.0.0 gate check

| Gate | Status | Evidence |
|------|--------|---------|
| Extract tab accessible | Pass | `AppTab` includes "extract"; `TAB_CONFIG` entry present; `#extract` resolves |
| Renderer-aware format generation | Pass | `getRendererDefaultOutputFormat` in `renderer-parity.ts`; `outputFormat` wired through App to ExportToolbar |
| Stroke/border width control | Pass | Button group in Compose Look section; `buildClassDefLibrary` accepts `strokeWidth` |
| All tests pass | Pass | 2585 unit tests; typecheck clean |
| Privacy-respecting analytics | Pass | Plausible pageview script with sanitized URL; `src/lib/privacy-analytics.ts` tests exclude query strings and hash fragments |
| WCAG 2.1 AA accessibility audit | Pass | `docs/accessibility-audit.md`; axe-core 4.12.1 Playwright audit passes across Apply, Compose, Examples, Reference, and Extract |
| GitHub release cadence established | Pass | This release. Version policy added to `AGENTS.md` |

**Verdict: v0.6.0.** v1.0.0 remains blocked by its other roadmap gates; the WCAG 2.1 AA automated audit gate now passes.

---

## [0.5.0] - 2026-05-12

### Added
- **OKH Forge UI System v0.1.0**: `src/index.css` restructured into 8 labeled sections (raw palette tokens, Tailwind bridge, semantic light/dark tokens, base layer, forge utility classes, elevation helpers, print). New canonical design tokens: `--okh-forge-*`, `--forge-header-*`, `--forge-footer-*`, `--forge-mobile-nav-*`. New utility classes: `.forge-shell`, `.forge-footer`, `.forge-mobile-nav`, `.forge-card`, `.forge-tabs`, `.forge-tab`, `.forge-tab-active`
- **`docs/design-system.md`**: OKH Forge UI System reference document
- **Pan and zoom on all diagram previews**: drag-to-pan, scroll-wheel zoom (10%–800%), touch pinch-to-zoom, double-click reset. Floating control toolbar with zoom-out, percentage readout, zoom-in, and reset buttons. Applies to Apply, Compose, and Examples tabs

### Changed
- `src/App.tsx` structural elements migrated to Forge utility classes (`.forge-shell`, `.forge-mobile-nav`, `.forge-footer`)

### Fixed
- GitHub Pages CI/CD pipeline now deploys correctly. Removed conflicting `version: 10` from `pnpm/action-setup@v6` workflow steps; action now reads version from `"packageManager"` in `package.json`
- Build command corrected from `pnpm --filter @workspace/mermaid-theme-builder run build` to `pnpm run build` (pnpm v10 filter fails on root packages)
- Upgraded GH Actions: `actions/checkout@v6`, `actions/setup-node@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`, `actions/configure-pages@v6`

### Security
- Upgraded `@types/node` to `^25.6.0`
- Upgraded `tailwindcss` to `^4.2.4`

---

## [0.4.0] - 2026-05-05

### Added
- **Reference tab**: `ReferenceTab.tsx` hosting `DiagramInventory` and `ClassBrowser` as a standalone tab
- **URL routing**: tab state encoded in URL hash for deep-linking
- **`DiagramInventory`**: filterable/searchable diagram capability registry with All / Native / Beta+Partial / Experimental / Gaps filter tabs; search across name, ID, description, best-used-for
- **`ClassBrowser`**: collapsible CSS class reference panel
- **`MermaidReferral`** component: attribution and link-back to Mermaid.ai

### Changed
- Version bumped to 0.5.0 in package.json (reflecting rapid iteration across 0.2–0.5 milestones)

---

## [0.3.0] - 2026-05-05

### Added
- **App icon**: custom "Forked Flow" SVG icon (`src/components/AppIcon.tsx`). Dark navy background, cream input node, rust-orange fork connectors, orange themed output node. PNG rasters generated via `scripts/generate-icons.mjs`
- **Touch compatibility**: improved touch event handling for mobile preview interactions
- **Corrected OKHP3 palette colors**: accurate hex values for OverKill Hill, AskJamie, and Glee-fully palettes

### Fixed
- Requirements diagram rendering error
- Sequence, requirement, and fishbone diagram render errors
- Comma parsing errors in requirement diagrams

---

## [0.2.0] - 2026-04-25

### Added
- **Diagram Capability Registry**: `src/data/mermaid-capabilities.ts` tracking 27 Mermaid families with Support Status, Theme Confidence, Notation Compliance, style strategy, description, best-used-for, warning, and example reference
- **10 capability gap entries**: BPMN 2.0, ArchiMate, SysML, VSM, Service Blueprint, OKR Alignment, DFD, Decision Tree, Org Chart, Threat Model DFD (honest "not supported" tracking)
- **ZenUML and Radar** added to detection engine and capability registry
- **OverKill Mermaid Example Pack**: 26-entry example metadata registry with inlined `.mmd` content
- **Examples tab** (`ExamplesTab.tsx`): browse brand-matched examples per palette
- **`CapabilityNote`** component: inline blue info note for non-full-support diagram families
- **`WarningBanner`** component: yellow warning for init directive conflicts, non-printable chars, long labels
- **localStorage persistence**: palette edits survive browser reload
- **URL-encoded palette sharing**: hash-fragment encoding of current palette state
- **Import/export palette** as JSON file; export all palettes as bundle; export as CSS custom properties
- **Dark/light/system mode toggle**: independent of diagram theme
- **Keyboard shortcut** `Ctrl+Shift+C` → copy Styled Code
- **Diagram family override**: manual selector when auto-detect fires wrong
- **Reset individual color swatch** without resetting entire palette
- **Download as `.md`** (Markdown Bootstrap) and **`.txt`** (Prompt Scaffold) files
- **Compose tab** (`ComposeTab.tsx`): build and edit custom palettes with live preview
- **`DiffView`** component: three-mode preview: Original / Themed / Diff
- **Multi-diagram splitting** (`diagramSplit.ts`): handles multi-block pastes
- **Extract mode**: pull theme from existing `%%{init}%%` directive in pasted Mermaid code
- **Family-specific theming overlays** (`familyTheming.ts`): per-family themeVariable corrections for sequence, ER, and other families
- **Prompt Scaffold v2**: classDefs, YAML frontmatter, repair templates (`docs/copilot-prompt-kit.md`)
- **Documentation suite**: `AGENTS.md`, `docs/product-brief.md`, `docs/brand-presets.md`, `docs/attribution.md`, `docs/legal.md`, `docs/mermaid-capability-registry.md`, `docs/mermaid-theming-reference.md`, `docs/release-checklist.md`, `docs/theme-metadata.md`, `docs/deployment.md`, `standards/`
- **`MERMAID_VERSION_VERIFIED`** governance constant in `mermaid-capabilities.ts`
- **Ko-fi funding** link (`.github/FUNDING.yml`)
- **`robots.txt`**, **`sitemap.xml`**, **`opengraph.jpg`**, **PWA manifest** (`manifest.webmanifest`), **service worker** (`sw.js`)

### Fixed
- Removed third-party color values and brand references across all source and documentation

---

## [0.1.0] - 2026-04-23

### Added
- Initial static React + Vite + Tailwind CSS v4 application
- Core pipeline: paste Mermaid code → auto-detect diagram family → apply palette → preview → export
- 15 diagram family auto-detection (`src/lib/detector.ts`)
- 7 built-in palettes: OverKill Hill P³, AskJamie, Glee-fully, Ocean Depth, Forest Sage, Slate Ember, Violet Mist
- Live side-by-side preview (Original / Themed tabs) via `MermaidPreview.tsx`
- Three export formats: Styled Code (copy), Markdown Bootstrap, Prompt Scaffold
- Two-way live color editor (`ColorSwatch.tsx`)
- Attribution system: metadata comments in all exports; optional badge node for flowchart diagrams
- Custom theme naming
- Palette schema with brand metadata (`src/lib/palettes.ts`)
- `src/lib/themeEngine.ts`: palette → `%%{init}%%` directive generation
- MIT license, README, `docs/product-brief.md`
- GitHub Pages deployment via CI (`deploy-pages.yml`, `ci.yml`)

[Unreleased]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.17.0...HEAD
[0.17.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.14.0...v0.17.0
[0.14.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.12.1...v0.13.0
[0.12.1]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.10.1...v0.11.0
[0.10.1]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.6.4...v0.7.0
[0.6.4]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.6.3...v0.6.4
[0.6.3]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/OKHP3/mermaid-theme-builder/compare/v0.5.0...v0.6.0
