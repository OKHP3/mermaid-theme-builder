# Renderer profiles

There are 8 profiles. Print the current matrix, which comes from the app, instead of copying it here:

```bash
node scripts/detect-diagram.mjs --list
```

Notes for each renderer are in `assets/renderer-profiles.json`.

| Level | What to do |
|---|---|
| `full` | Use it |
| `partial` | Use it and state the caveat. Ask the user to check in the target |
| `none` | Leave it out and say why |

`mermaid-live` gets Mermaid 13 output. Every other profile gets legacy output, because the host may run an older Mermaid.
