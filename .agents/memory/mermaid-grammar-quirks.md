---
name: Mermaid diagram grammar quirks
description: Grammar constraints that catch people out, checked with mermaid.parse on 13.0.0
---

## Block-beta
- `block:Id["Label"]:N` is a COMPOSITE block requiring
  `children + end`. Plain named nodes use `Id["Label"]:N` directly.
- The SIZE token (`:N`) after node ID sets column span.
- `end` keyword closes composite blocks.

## Architecture-beta
- No `end` token exists in the architecture-beta grammar. Nested
  `group ... service ... end` is invalid.
- Use flat `service X(icon)[Label] in groupId` syntax instead.
- Connections: `service:DIR -- DIR:service`. `-->` also parses on 13.
- On Mermaid 11, a dot inside a `[...]` label failed. It parses on 13. Leave it out
  when the diagram must draw on older hosts.

## Flowchart (v11+)
- `:::className` is invalid after `@{ shape, label }`.
- Use `class nodeId className` statements instead.

## Venn-beta
- Grammar uses literal `set` and `union` keywords, not plain identifiers.
- Correct syntax: `set A ["Label"]` and `union A,B ["Label"]`. The comma is required.
- `A[Measure]` without `set` is a parse error.
- `title` is supported in venn-beta.

## EventModeling
- The grammar does not support the `title` keyword.

## Punctuation in labels
- Em dash (U+2014) parses in flowchart, sequence, Venn and architecture labels
  on 13.0.0. Older versions failed on it in several types.

## How to diagnose grammar issues
- Call `await mermaid.parse(code)` in a small Vitest file with
  `// @vitest-environment happy-dom`. The error names the line and what was expected.
