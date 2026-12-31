# Mermaid Theme Builder Standard

**Version:** 0.1  
**Owner:** OverKill Hill P³ / Jamie Hill  
**Status:** Active

This document defines the technical and design standards that all features, palettes, exports, and documentation in Mermaid Theme Builder must conform to.

---

## 1. Identity standard

### 1.1 Project identity

- This is a personal project of Jamie Hill / OverKill Hill P³
- It is not affiliated with any employer, Builders FirstSource, BFS, Mermaid, Mermaid Chart, or Mermaid.ai
- The canonical disclaimer (see AGENTS.md) must appear in README and major docs

### 1.2 Brand restrictions

The following may never appear in any file in this repository:

- Builders FirstSource, BFS, BFS Light, Builders Blue, FirstSource
- Any employer or workplace reference
- Any major retail/tech company brand theme (Walmart, Starbucks, Apple, Microsoft, Target, Home Depot, etc.)

### 1.3 Approved ecosystem

The only brand-specific palettes permitted are:
- OverKill Hill / OKHP3
- AskJamie
- Glee-fully

---

## 2. Architecture standard

### 2.1 Static-only

The app is permanently static. Adding a backend, authentication, payment, or cloud storage violates this standard and requires explicit justification and approval.

### 2.2 No Mermaid fork

Mermaid is used exclusively as an npm dependency. The source is never copied, patched, or bundled manually.

### 2.3 No runtime CDN loads for Mermaid

Mermaid is bundled at build time. Do not load it from a CDN at runtime in production.

### 2.4 Core workflow preservation

All changes must preserve the core workflow:

```
paste Mermaid → detect diagram family → select/edit theme → generate themed Mermaid → preview → copy/export
```

---

## 3. Palette standard

### 3.1 Palette schema

All palettes must conform to the `Palette` TypeScript interface in `src/lib/palettes.ts`.

Required fields:
- `id` — lowercase kebab-case slug, unique across all palettes
- `name` — human-readable display name
- `description` — one-sentence description of the palette's use case
- `colors` — array of `{ key, label, value }` objects; all keys must be valid Mermaid themeVariable names

Optional fields:
- `brandFamily` — `"okhp3"` for ecosystem palettes
- `isBrandPreset` — `true` for OKHP3 palettes
- `sourceUrls` — URLs from which color values were derived
- `themeIntent` — array of intended diagram use case strings
- `version` — semantic version string

### 3.2 Color values

- All hex values use 6-digit lowercase format: `#rrggbb`
- No hardcoded color names (e.g. `red`, `blue`) in palette color values
- OKHP3 brand palette values must be derived from publicly available CSS on GitHub
- If values are inferred or approximate, they must be labeled as `derived` in docs

### 3.3 Generic palettes

Generic utility palettes (Ocean Depth, Forest Sage, etc.) must be:
- Original — not named after real companies or brands
- Documented with a clear use case description

---

## 4. Capability registry standard

### 4.1 Registry authority

`src/data/mermaid-capabilities.ts` is the single source of truth for:
- Which diagram families exist (`DiagramFamily` union type)
- How each detects its declaration keyword (`declarations` RegExp)
- What level of theming each supports (`styleStrategy`, `themeConfidence`)
- What support status each family has (`supportStatus`)
- Which capability gaps are tracked (`CAPABILITY_GAPS`)

No other file may hardcode diagram type lists or assume theming support without reading from this registry.

### 4.2 Accuracy

- `styleStrategy` values must accurately reflect what Mermaid's themeVariables actually control, tested against `MERMAID_VERSION_VERIFIED`
- Do not mark any diagram type as `"full"` unless all standard themeVariables apply reliably
- `stability` values must reflect Mermaid's own stability designation for the diagram type
- `themeConfidence` values must reflect actual rendering test results, not aspirational ratings
- `notes` must accurately describe the specific limitations
- `warning` must be actionable and honest — do not omit warnings to make the tool seem more capable

### 4.3 Gap entry standard

- `CAPABILITY_GAPS` entries represent diagram notations that are **not natively supported** in Mermaid
- Tracking a gap entry is not a claim that the app implements the notation
- Gap entries must include an honest `warning` field explaining the limitation
- Gap entries may reference an `approximatedBy` diagram family if a Mermaid approximation exists
- Gap entries must set `exampleFile: null` and `examplePending: true` until a verified example is documented
- **Do not add gap entries for Mermaid-native families** even if their theming is limited

### 4.4 Version governance

- `MERMAID_VERSION_VERIFIED` must match the Mermaid version in `package.json`
- `DEPENDENCY_GOVERNANCE.lastCapabilityRegistryUpdate` must be updated on every registry change
- The registry must be reviewed after every Mermaid dependency upgrade
- See `docs/MERMAID_CAPABILITY_REGISTRY.md` for the update process

### 4.5 Scope restrictions

The capability registry must never include:
- Custom BPMN parser implementations or grammar
- Custom ArchiMate or SysML grammars
- Any Mermaid replacement or fork behavior
- Server-side rendering integrations
- AI-generated diagram content
- Employer-related workflows or schema (BFS, Builders FirstSource, or similar)

---

## 5. Detection standard

### 5.1 Detection source

Diagram detection uses the `declarations` regex from the capability registry. Detection must not duplicate, diverge from, or shadow the registry.

### 5.2 Detection result

`DetectionResult` must include:
- `family` — the matched `DiagramFamily` or `"unknown"`
- `label` — human-readable display name from the capability
- `hasThemeInit` — whether the input contains an existing init block
- `warnings` — array of user-visible warning strings
- `capability` — the matched `DiagramCapability` or `null`

### 5.3 Warning standards

Warnings must be:
- Factual and specific
- Written in plain language (user-facing, non-technical)
- Not alarming for common valid inputs

---

## 6. Export standard

### 6.1 Styled Code export

Must produce:
- Valid Mermaid code that renders in any compliant Mermaid renderer
- A `%%{init: ...}%%` block using `JSON.stringify` (not string concatenation)
- Metadata comments (when enabled) using `%% ` prefix

### 6.2 Markdown Bootstrap export

Must include:
- Theme name, ID, version
- Fenced Mermaid code block
- Renderer compatibility notes
- Non-affiliation disclaimer

### 6.3 Prompt Scaffold export

Must include:
- Required `%%{init}%%` block (Format A — universal, Mermaid v9+)
- YAML frontmatter block (Format B — preferred, Mermaid v10.5+), clearly labeled with renderer guidance
- Semantic classDef library (one class for each registry role, derived from palette hex values, no BFS or third-party brand values)
- Subgraph tier patterns (6 tiers mapped to palette colors)
- Style preservation rules for the LLM
- Brand context (when using OKHP3 palettes)
- Three prompt templates: Thread Opener, Update (drift recovery), Repair (parse error recovery)

### 6.4 Attribution badge

- Only injectable into flowchart diagrams
- Off by default
- Must not break Mermaid syntax
- Badge content must not impersonate any brand other than OKHP3

---

## 7. Styling vocabulary standard

### 7.1 Semantic classDef library

The class names are the roles of the [ReFolDec semantic class registry](https://github.com/OKHP3/refoldec/blob/main/semantic-class-registry/SEMANTIC-CLASSES.md). `src/data/semantic-classes.json` is an unchanged copy of registry version 2.0.0, taken from [ReFolDec PR 32](https://github.com/OKHP3/refoldec/pull/32). A test fails when the library and the copy disagree. ReFolDec owns the names and meanings. This repository owns the colors.

All Prompt Scaffold exports must include these classes, derived from the active palette's own hex values. No BFS or third-party brand values may appear in any class. The `alert` class uses a fixed deep red as a warning marker (not a brand color).

| Class | Role | Fill source | Notes |
|-------|------|-------------|-------|
| `actor` | Person or role | `primaryColor` | Bold font weight |
| `channel` | Interface or path between parts | `mainBkg` |  |
| `app` | Application or service | `lineColor` | Background color as text |
| `ai` | AI model or agent | `tertiaryColor` | 2px stroke |
| `data` | Data, record or store | `mainBkg` |  |
| `external` | Outside the scope | `background` | Dashed stroke |
| `control` | Orchestration, timer or signal | `tertiaryColor` |  |
| `boundary` | System limits | `clusterBkg` | Dashed stroke |
| `log` | Audit records | `secondaryColor` | Italic font style |
| `question` | Unknowns / TBD | `mainBkg` | Dashed stroke |
| `scope` | Items in scope | `clusterBkg` | 2px `primaryBorderColor` stroke |
| `alert` | Warning / error | `#3b0e0e` (fixed) | Not a palette value. Dashed stroke |
| `startend` | Start or end of a process | `primaryColor` | 2px stroke |
| `step` | Action or task | `mainBkg` | `primaryBorderColor` stroke |
| `system` | Automated action | `lineColor` | Background color as text |
| `decision` | Decision / gateway | `primaryBorderColor` | Background color as text |
| `approval` | Approval or sign-off | `primaryColor` | 2px `lineColor` stroke |
| `handoff` | Work passes to someone else | `secondaryColor` |  |
| `note` | Side remark | `background` | Dashed stroke |

Two diagram types refuse a role name, and one refused line stops the whole diagram. Leave out `note` in class diagrams, and `actor` and `note` in use case diagrams.

**Names before the registry.** `gate` is now `decision`, `outOfScope` is now `external` and `redDash` is now `alert`. The style names `primary`, `secondary`, `tertiary`, `platform`, `accent`, `deepBlue` and `slate` have no matching role and are no longer offered. Never rename a class in a diagram without being asked. The Class Library still recognizes the old names, shows their class lines, and offers the three renames.

### 7.2 Subgraph tier patterns

All Prompt Scaffold exports must include the following 6-tier subgraph `style` patterns. Replace `SubgraphName` with the actual subgraph identifier in usage.

| Tier | Purpose | Fill source |
|------|---------|-------------|
| Tier 1 | Primary system boundary (most prominent) | `primaryColor` fill, `primaryBorderColor` stroke |
| Tier 2 | Secondary system or service grouping | `secondaryColor` fill, `lineColor` stroke |
| Tier 3 | Tertiary context or supporting group | `tertiaryColor` fill, `lineColor` stroke |
| Tier 4 | Cluster / infrastructure boundary | `clusterBkg` fill, dashed `lineColor` stroke |
| Tier 5 | Out-of-scope / external system | `background` fill, dashed stroke, 0.7 opacity |
| Tier 6 | Annotation / note boundary | Transparent fill, dashed `lineColor` stroke |

### 7.3 classDef usage rules

- Nodes are styled exclusively via `:::className` syntax — never via inline `fill:`, `stroke:`, or `color:` attributes on individual nodes
- classDef blocks are always placed before any node definitions in the diagram
- Diagram types that do not support classDef (e.g. `sequenceDiagram`, `erDiagram`, `gantt`) must not include classDef statements
- The `alert` class must only be used for genuinely problematic states — not decorative use

---

## 8. UI standard

### 8.1 Capability note

A blue `CapabilityNote` component must appear when:
- `detection.capability !== null`
- `detection.capability.styleStrategy !== "full"`
- `detection.capability.notes !== null`

It must NOT appear for flowchart diagrams or unknown input.

### 8.2 Warning banner

A yellow `WarningBanner` must appear when `detection.warnings.length > 0`.

### 8.3 Header chip

The detected diagram type label must be visible in the app header whenever a recognized diagram type is detected.

### 8.4 Export buttons

All three export buttons (Styled Code, Markdown, Prompt Scaffold) must be accessible for all detected diagram types including those with limited theming.

---

## 9. Documentation standard

### 9.1 Required docs

The following must always be current:
- `README.md`
- `AGENTS.md`
- `docs/ROADMAP.md`
- `docs/MERMAID_CAPABILITY_REGISTRY.md`
- `docs/RELEASE_CHECKLIST.md`

### 9.2 Disclaimer requirement

All major docs must include the canonical disclaimer.

### 9.3 Version references

When referencing a Mermaid version in docs, always state it as "verified against Mermaid vX.Y.Z" rather than implying it is universally current.

---

## 10. Testing standard

Before any release:

1. All 6 e2e test scenarios in `docs/RELEASE_CHECKLIST.md` must pass
2. TypeScript build must complete with zero errors
3. No console errors on fresh browser load
4. Preview renders the default flowchart example correctly

---

## 11. Versioning standard

- App version is tracked in `package.json`
- `TOOL_VERSION` in `src/lib/themeEngine.ts` must match `package.json` version
- Releases are tagged in git as `v{major}.{minor}.{patch}`
- Capability registry version is tracked via `MERMAID_VERSION_VERIFIED`
