# Palettes and theme files

`node scripts/detect-diagram.mjs --list` prints the built-in palettes. Their exact colors are in `assets/palettes.json`, generated from the app.

Any of these works as a theme:

- A built-in palette by its ID or its name in the app, in any case, such as `ocean-depth` or "Ocean Depth"
- A complete theme exported by the app (a file named like `ocean-depth-theme.json`), which also records look, typography, renderer and output format
- The older `mtb-palette` JSON, which records colors only. Other settings take the app's defaults
- As a module argument, an object with `themeVariables`

A library or bundle file holding several themes is not accepted by `check-drift.mjs`. Export one theme.
