---
name: Mermaid and Vite entry points
description: Why Mermaid needs no alias or optimizeDeps exclusion in Vite
---

## Rule
Import `mermaid` normally. Do not alias it to a minified build, and do not exclude it from `optimizeDeps`.

**Why:** Mermaid 13 resolves through its package exports to `dist/index.js`, and Vite can bundle that for the dev server. ZenUML is built into Mermaid 13, so the separate `mermaid-zenuml` package is gone. An older version of this note asked for aliases to `.esm.min.mjs` files. That was for Mermaid 11 and no longer applies.

**How to apply:** After a Mermaid upgrade, draw a diagram on the dev server as well as in the production build. See `docs/foundation-maintenance.md`.
