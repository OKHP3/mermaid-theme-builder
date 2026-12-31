---
name: Playwright test isolation for this app
description: How to keep e2e tests isolated from localStorage state and strict-mode locator pitfalls specific to this app's tab/settings structure
---

## Rule
Keep the `storageState` in `playwright.config.ts`. It starts every test with no cookies and seeds one localStorage key, `mtb.firstVisit=true`, for the preview origin. Do not replace it with an empty state.

**Why:** Without the seed, the first-visit route selector covers the app and blocks specs that do not test it. Without a fixed starting state, saved tabs and settings from one test change what the next one sees.

**How to apply:**
- A spec that calls `localStorage.clear()` must set `mtb.firstVisit` again afterward.
- Use `exact: true` with short button names such as "Settings". Playwright matches substrings by default, so another label that contains the word causes a strict-mode error.
- The default tab in `App.tsx` must remain `"apply"`, to match `expect(["#apply", "#"]).toContain(initialHash)`.
