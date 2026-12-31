# Contributing to Mermaid Theme Builder

## Scope Firewall

This is a fully static, browser-only visual governance utility. No pull request will be accepted that adds:

- A backend server, API, or database
- User login or authentication
- AI API calls or LLM inference
- Third-party brand themes (Walmart, Apple, Microsoft, etc.)
- Any reference to an employer, workplace, or client project

Built-in palettes must be original generic palettes or OverKill Hill P³ ecosystem palettes only. See `AGENTS.md` for the full brand firewall and `src/lib/palettes.ts` for approved palette definitions.

## How to Run Locally

1. Clone the repo and install dependencies:
   ```bash
   git clone https://github.com/OKHP3/mermaid-theme-builder.git
   cd mermaid-theme-builder
   pnpm install
   ```

2. Start the dev server. It stops if `PORT` or `BASE_PATH` is missing. Replit sets both for you.
   ```bash
   PORT=18624 BASE_PATH=/mermaid-theme-builder/ pnpm dev
   ```

   In Windows PowerShell:
   ```powershell
   $env:PORT="18624"; $env:BASE_PATH="/mermaid-theme-builder/"; pnpm dev
   ```

3. Run the checks before you open a pull request:
   ```bash
   pnpm typecheck
   pnpm test
   pnpm check:doc-truth
   bash scripts/check-links.sh
   ```

## How to Add a Palette

1. Open `src/lib/palettes.ts`.
2. Copy an existing palette object from `BUILTIN_PALETTES` as a template.
3. Give it a unique `id`, `name`, and `description`. Choose a generic or OKHP³ ecosystem theme — no third-party brands.
4. Fill in the `colors` array with your `ThemeColor` entries (keys must match the canonical schema).
5. Add your palette to the `BUILTIN_PALETTES` export array.
6. Verify it renders correctly in the Apply tab preview.

## How to Add an Example

1. Author your `.mmd` file in the `examples/` directory as a human-readable reference.
2. Open `src/data/example-library.ts`.
3. Add an entry to `EXAMPLE_CATALOG` with `id`, `label`, `family`, `category`, and `content` (inline the `.mmd` text). `badge`, `description`, and `tags` are optional.
4. `category` puts the entry in its group. A new group needs a new `ExampleCategory` value and an entry in `EXAMPLE_GROUPS`.
5. The example will appear in the Examples tab automatically.

## AI Contributor Rules

If you are an AI agent or automated tool, read `AGENTS.md` before making any changes. It contains the brand firewall, architecture constraints, diagram detection rules, export rules, and the canonical disclaimer that must appear in all major documentation.

## What Happens After You Open an Issue

- **You get a first reply within seven days.** One person maintains this project, so a reply is a promise and a fix date isn't.
- The first reply says one of three things: we can reproduce it, we need something from you, or it is out of scope and why.
- A diagram and the name of the place where it looks wrong get the fastest answer. The [issue forms](https://github.com/OKHP3/mermaid-theme-builder/issues/new/choose) ask for both.
- If seven days pass without a reply, comment on the issue. It was missed.

## What We Accept

- Bug fixes
- New generic palette presets
- New example diagrams (all families welcome)
- Accessibility improvements
- Documentation improvements

## What We Do Not Accept

- Server-side features
- Third-party brand presets
- AI API integrations
- Payment processing or cloud storage

## License

MIT. All contributions are under the same license. See `LICENSE`.
