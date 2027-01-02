# Accessibility audit

**Audit date:** 2027-01-01 (screen reader preparation), 2026-12-31 (keyboard, zoom and high contrast), 2026-10-26 (axe scans)
**Status:** All automatic checks pass. The [screen reader script](#screen-reader-script) still needs a person.

## Automated scope

The Playwright audit in `e2e/accessibility-audit.spec.ts` scans the visible
first-visit experience for these tabs:

- Apply
- Compose
- Examples
- Reference
- Extract

Each tab is audited in four rendered modes:

- Light desktop (the default release gate)
- Dark desktop
- Light mobile at 390 × 844
- Dark mobile at 390 × 844

Each scan injects axe-core 4.14.1 and evaluates the `wcag2a`, `wcag2aa`, `wcag21a`,
and `wcag21aa` rule sets. Critical and Serious axe findings fail the test.

## Opened and customized states

The same Critical/Serious release-blocker check also opens and scans these states
in both light and dark desktop themes:

- Settings menu and its palette-reset confirmation state
- Apply family menu, download menu, expanded export preview, customized color
  editor dialog, and Prompt Scaffold dialog
- Compose Import Theme, Look, Colors, Typography, Advanced, and Export Theme
  sections; Save Theme and Prompt Pattern dialogs
- Persisted My Theme profile details dialog
- Reference Class Library, Renderer Parity Matrix, Use in…, Agent Skills, and
  Diagram Inventory panels
- Examples Diagram Inventory panel

The expanded Apply code editor is also scanned in light and dark mobile layouts.
The customized fixture hydrates a saved palette color override, custom name, and
YAML output preference. The profile dialog fixture hydrates a saved My Theme
profile. These are representative persisted states, not an exhaustive import or
custom-palette combination matrix.

A failing Critical or Serious result includes the axe rule and impact, help link,
affected selector, element HTML, and axe failure guidance in the test output.

Run it with:

```sh
./scripts/run-e2e.sh e2e/accessibility-audit.spec.ts
```

## Keyboard, zoom and high contrast

axe-core reads the page. It does not press keys, zoom, or notice where focus
goes. `e2e/keyboard-and-zoom.spec.ts` does, in Chromium, Firefox and WebKit:

| Check          | What it covers                                                                                                             | WCAG 2.1        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Menus          | The diagram type and Download menus open, move, choose and close from the keyboard. Focus returns to the button            | 2.1.1, 2.4.3    |
| Dialogs        | The prompt, color editor and save dialogs take focus, keep Tab inside and give focus back                                  | 2.1.2, 2.4.3    |
| Focus          | Every Tab stop on all five tabs, with sections open, looks different when focused. In high-contrast mode it has an outline | 2.4.7           |
| 400% zoom      | At 320 pixels wide, no text or control is cut off on any tab, in the Apply menus or in the prompt dialog                   | 1.4.10          |
| Pinch zoom     | The page does not limit zoom                                                                                               | 1.4.4           |
| Text spacing   | Text keeps its full height and width on every tab when a reader widens the spacing                                         | 1.4.12          |
| Reduced motion | Transitions and animations stop when the system asks for less motion                                                       | None at A or AA |

Other suites cover the theme picker, the settings menu, the tabs and the skip link.

```sh
./scripts/run-e2e.sh e2e/keyboard-and-zoom.spec.ts
```

### What this found on 2026-12-31

These problems were in version 0.16.1, and are fixed:

- The diagram type menu did not take focus or answer the arrow keys, and Escape from inside it lost the reader's place.
- The Download menu did not say that it was a menu or whether it was open.
- The prompt dialog left focus on the page behind it, did not say when it had copied, and could not scroll, so its first controls were out of reach on a short screen.
- In high-contrast mode the skip link, code fields, search box and some lists showed no focus at all. The Compose preview list showed none in any mode.
- The page blocked pinch zoom on phones that honor that setting.
- Class Library descriptions were cut off when text spacing was widened on a narrow screen.
- While Apply was open, a hidden panel used the same id as the visible one.

## Screen reader script

Nobody has done this yet. On 2027-01-01 a script ran the ten steps and read what
Chromium passes to a screen reader: names, roles, states and announcements. All ten
worked after three fixes. Saving in the background is no longer announced after every
edit. The Reference tables have names and headings. The buttons that expand the code
editor and the preflight report say if they are open. This doesn't replace the pass
below: only a person hears if the result makes sense.

It takes about 15 minutes. On a Mac, Cmd+F5 starts and
stops VoiceOver. On Windows, use NVDA with Chrome or Firefox. Leave the mouse alone.

1. Open the live site in a private window. On the welcome screen, hear the heading "What would you like to do?" and the choices. Choose "Skip and go straight to Apply", then reload.
2. Press Tab once and Enter. The skip link moves past the header.
3. On Apply, reach the theme picker. Each theme is read with its name and whether it is selected. An arrow key changes the theme.
4. Open the diagram type menu. The current choice is read as checked. Type `seq`, press Enter, and hear the new type on the button.
5. Paste a diagram with a typing mistake. You hear "Render error" with the line number. Type on, and no message about saving interrupts you.
6. Open Download, move through the list, and press Escape. You are back on the Download button.
7. Open Prompt Scaffold. The dialog title is read. Copy a format and hear that it was copied.
8. On Compose, save a theme under a new name. The name field, the buttons and the result are read.
9. On Extract, paste a themed diagram and choose Extract theme. You hear "Theme extracted" and how many colors and settings were found.
10. On Reference, open Renderer Parity Matrix and move through the table. You hear its name, and the renderer and column with each cell.

Record the date, the screen reader, the browser and any step that failed here.

| Date     | Screen reader and browser | Result |
| -------- | ------------------------- | ------ |
| Not done |                           |        |

## 2026-10-26 result

All 36 Playwright cases passed, covering 66 axe scans with no Critical or Serious
violations: 20 first-visit tab/theme/layout scans and 46 opened-state scans.

The dark and mobile audit also caught and remediated low-contrast mobile disclaimer
text and light-theme tinted export controls. The existing desktop audit remains a
release blocker, and the expanded matrix now blocks the same Critical and Serious
findings in every covered theme/layout combination.

## Boundaries and follow-up

This automated gate is a release-blocker check, not a complete accessibility
certification. The keyboard and zoom checks above run in Chromium, Firefox and WebKit, and none
of this replaces a person using a screen reader. Moderate and Minor axe findings do not fail
this gate and should be triaged when they appear. The dark and mobile modes covered
here are the app's explicit theme and viewport states; arbitrary viewport sizes and
unrepresented imported/custom palette combinations remain outside this automated
scope.
