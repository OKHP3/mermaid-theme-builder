# Check diagram themes in pull requests

Save your team's theme in the repository. This GitHub Action then marks every Mermaid diagram that doesn't have it, on the line where the diagram starts.

## Set it up

1. In the [app](https://okhp3.github.io/mermaid-theme-builder/), choose your destination in **Apply**. Then open **Compose** and choose **Export JSON**. The file remembers the destination. Save the file in your repository as `team.theme.json`.
2. Add this file as diagram-theme.yml in `.github/workflows/`:

```yaml
name: Diagram theme
on: [pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: OKHP3/mermaid-theme-builder@main
        with:
          theme: team.theme.json
          paths: |
            docs
            README.md
```

`@main` follows the newest version. No release holds the action yet. When one does, name that release instead, so that an update can't change your results without a pull request.

## Inputs

| Input | Needed | What it does |
|---|---|---|
| `theme` | Yes | A theme file from the app, or the id of a built-in palette such as `ocean-depth` |
| `paths` | No | Files and folders to check, one per line. Patterns such as `*.md` don't work. Without it, the whole repository is checked, except `node_modules` and folders whose names start with a dot. Name such a folder to include it |
| `renderer` | No | A destination such as `github` or `notion`. Leave it empty to use the one saved in the theme file. Set it when you use a built-in palette, or when you copied the diagrams for a different destination. If it doesn't match how the diagrams were themed, correct diagrams can fail |
| `mermaid-version` | No | The Mermaid version that your Confluence app or self-managed GitLab runs, such as `12.1.0`. Set it if you entered one in the app or gave one to `apply-theme.mjs` |

## What you get

- The job fails when a diagram has no theme, has another theme, or has settings that can't be read.
- Each of those diagrams gets a note in the pull request. GitHub limits how many notes one step can show, so the job summary lists the first 50 and the log lists all of them.
- If there are no diagrams in the paths you named, you get a warning and the job passes.

It compares what the settings mean, not how they are typed. It reads `.md`, `.mdx`, `.mmd` and `.mermaid` files. It never changes a file, and it makes no network requests.

## Repair what it finds

The action only reports. To repair the diagrams, run the same check on your computer with `--fix`. You need Node 20 or newer. Run this in your repository, with a clone of this one beside it:

```bash
node ../mermaid-theme-builder/skills/okhp3-mermaid-theme-builder/scripts/check-drift.mjs --theme team.theme.json --fix docs README.md
```

If your workflow sets `renderer`, add `--renderer` with the same value, and `--mermaid-version` for `mermaid-version`. Look at the changes before you commit them. The [skill guide](../skills/okhp3-mermaid-theme-builder/README.md#enforce-a-theme) explains what the repair leaves alone.

## Limits

- The check reads settings. It doesn't draw the diagram, so it can't tell you whether the labels are easy to read. The preview in the app [measures that](legibility.md).
- Colors set inside the diagram with `style`, `classDef` or `linkStyle` are not compared.
- A diagram that should look different on purpose will fail. Leave its file out of `paths`.

Mermaid Theme Builder is a personal OverKill Hill P³ project by Jamie Hill. It is not affiliated with Mermaid, Mermaid Chart or Mermaid.ai.
