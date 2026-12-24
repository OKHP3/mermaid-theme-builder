# Brand Presets — OKHP3 Ecosystem

Mermaid Theme Builder has three brand themes for the OKHP3 sites. The main colors come from the `--mermaid-*` custom properties in the shared [theme.css](https://github.com/OKHP3/OverKill-Hill/blob/main/assets/css/theme.css). The app adds the ones that the sites do not set, such as titles and node fills.

A test, `src/__tests__/doc-tables.test.ts`, keeps the color tables equal to `src/lib/palettes.ts`.

---

## Shared Brand Tokens (OKH P³ Design System)

The OKHP3 sites share these design tokens. The OKHP3 theme takes its orange and teal from them:

| Token | Value | Role |
|---|---|---|
| `--okh-teal` | `#1c3a34` | Deep forest teal |
| `--okh-olive` | `#676a2c` | Earthy olive green |
| `--okh-ochre` | `#a06e28` | Warm golden ochre |
| `--okh-rust` | `#5b3a27` | Dark rust/espresso brown |
| `--okh-espresso` | `#2a2320` | Deepest espresso brown |
| `--okh-orange` | `#c46a2c` | Rust-orange — primary accent |
| `--okh-amber` | `#e6a03c` | Warm amber — highlight |
| `--okh-paper` | `#f6f2ee` | Warm cream/paper |
| `--okh-gray` | `#6b7280` | Muted gray |

---

## OKHP3

**ID:** `overkill-hill`  
**Site:** [overkillhill.com](https://overkillhill.com)  
**CSS source:** [theme.css on GitHub](https://github.com/OKHP3/OverKill-Hill/blob/main/assets/css/theme.css)

**Design tone:** Precise, structured, technical, executive-readable, dark/serious

**Theme intent:** Technical, architectural, systems, AI tooling, strategy, and executive-facing diagrams

### Color specification

| Role | Key | Value |
| --- | --- | --- |
| Primary | `primaryColor` | `#111827` |
| Primary text | `primaryTextColor` | `#e5e7eb` |
| Primary border | `primaryBorderColor` | `#c46a2c` |
| Lines & arrows | `lineColor` | `#c46a2c` |
| Secondary | `secondaryColor` | `#181f26` |
| Secondary text | `secondaryTextColor` | `#e5e7eb` |
| Secondary border | `secondaryBorderColor` | `#c46a2c` |
| Tertiary | `tertiaryColor` | `#1c3a34` |
| Tertiary text | `tertiaryTextColor` | `#e5e7eb` |
| Tertiary border | `tertiaryBorderColor` | `#c46a2c` |
| Text color | `textColor` | `#e5e7eb` |
| Background | `background` | `#111827` |
| Node fill | `mainBkg` | `#111827` |
| Node border | `nodeBorder` | `#c46a2c` |
| Cluster background | `clusterBkg` | `#0d1117` |
| Title color | `titleColor` | `#c46a2c` |
| Edge label bg | `edgeLabelBackground` | `#181f26` |
| Font family | `fontFamily` | `DM Sans, system-ui, sans-serif` |

### Use for
- Cloud architecture diagrams
- AI agent and orchestration flows
- API and system design maps
- Strategy and roadmap diagrams
- Executive-facing technical presentations

### Do not use for
- Consumer-facing or casual content
- Playful or lightweight explainers

---

## AskJamie

**ID:** `askjamie`  
**Site:** [askjamie.bot](https://askjamie.bot)  
**CSS source:** [theme.css on GitHub](https://github.com/OKHP3/AskJamie/blob/main/assets/css/theme.css)

**Design tone:** Approachable, helpful, friendly AI helpdesk, clear, accessible, trustworthy

**Theme intent:** Support flows, helpdesk diagrams, explainers, user-assistance workflows, and friendly AI-generated step-by-step guides

### Color specification

| Role | Key | Value |
| --- | --- | --- |
| Primary | `primaryColor` | `#fdfbf7` |
| Primary text | `primaryTextColor` | `#2e2b29` |
| Primary border | `primaryBorderColor` | `#2d6f7e` |
| Lines & arrows | `lineColor` | `#2d6f7e` |
| Secondary | `secondaryColor` | `#f6f2ee` |
| Secondary text | `secondaryTextColor` | `#2e2b29` |
| Secondary border | `secondaryBorderColor` | `#2d6f7e` |
| Tertiary | `tertiaryColor` | `#e1ecef` |
| Tertiary text | `tertiaryTextColor` | `#2e2b29` |
| Tertiary border | `tertiaryBorderColor` | `#2d6f7e` |
| Text color | `textColor` | `#2e2b29` |
| Background | `background` | `#f6f2ee` |
| Node fill | `mainBkg` | `#fdfbf7` |
| Node border | `nodeBorder` | `#2d6f7e` |
| Cluster background | `clusterBkg` | `#e8f4f7` |
| Title color | `titleColor` | `#2d6f7e` |
| Edge label bg | `edgeLabelBackground` | `#f6f2ee` |
| Font family | `fontFamily` | `Open Sans, system-ui, sans-serif` |

### Use for
- Step-by-step user guidance diagrams
- Helpdesk and support process flows
- AI assistant conversation flows
- Onboarding and "how it works" content
- Non-technical explainer diagrams

### Do not use for
- Deep technical architecture (use OKHP3 instead)
- Executive strategy decks

---

## Glee-fully

**ID:** `glee-fully`  
**Site:** [glee-fully.tools](https://glee-fully.tools)  
**CSS source:** [theme.css on GitHub](https://github.com/OKHP3/Glee-fullyTools/blob/main/assets/css/theme.css)

**Design tone:** Warm, playful, approachable, light, friendly, non-technical

**Theme intent:** Life-organization, personal productivity, family-friendly, consumer-facing, and approachable explainer diagrams

### Color specification

| Role | Key | Value |
| --- | --- | --- |
| Primary | `primaryColor` | `#fffdfa` |
| Primary text | `primaryTextColor` | `#2e2b29` |
| Primary border | `primaryBorderColor` | `#d94f63` |
| Lines & arrows | `lineColor` | `#d94f63` |
| Secondary | `secondaryColor` | `#f6f2ee` |
| Secondary text | `secondaryTextColor` | `#2e2b29` |
| Secondary border | `secondaryBorderColor` | `#d94f63` |
| Tertiary | `tertiaryColor` | `#e5d9ce` |
| Tertiary text | `tertiaryTextColor` | `#2e2b29` |
| Tertiary border | `tertiaryBorderColor` | `#d94f63` |
| Text color | `textColor` | `#2e2b29` |
| Background | `background` | `#fff7f1` |
| Node fill | `mainBkg` | `#fffdfa` |
| Node border | `nodeBorder` | `#d94f63` |
| Cluster background | `clusterBkg` | `#f9f3ef` |
| Title color | `titleColor` | `#b8354a` |
| Edge label bg | `edgeLabelBackground` | `#fff7f1` |
| Font family | `fontFamily` | `Open Sans, system-ui, sans-serif` |

Titles use the brand's own coral for text, `#b8354a`. The accent, `#d94f63`, is too pale for text on these backgrounds (3.6:1, and WCAG AA asks for 4.5:1).

### Use for
- Personal task and productivity diagrams
- Family-friendly process flows
- Approachable decision trees
- Consumer-facing "how it works" diagrams
- Any content where warmth and approachability matter more than technical precision

### Do not use for
- Technical or enterprise-facing content

---

## Adding additional brand presets

To add a new palette, extend the `BUILTIN_PALETTES` array in `src/lib/palettes.ts`. Set `isBrandPreset: true` and `brandFamily: "okhp3"` to display it in the Brand Presets section of the UI. All other fields are documented in [theme-metadata.md](theme-metadata.md).
