# Two desks, two holds

A parcel with a broken seal goes on hold. A return also goes on hold. Would you send them to the same desk?

No. In the [original process file](two-desks.bpmn), `stop` belongs to Parcel intake and `wait` belongs to Return screening. The labels are identical. A reader needs both the incoming arrow **and the process that contains it** to tell them apart.

[Open the practice document](two-desks.md) · [Check the evidence](#what-the-test-established) · [Review all eight sources](preserving-process-identity-across-mermaid-document-handoffs.md)

## Try it in Theme Builder

1. Open [Two desks](two-desks.md) in **Raw** view and copy the whole Markdown file, including the four fences. Some hosts cannot draw the last block. That is part of the exercise.
2. Start with the default theme in [Apply](https://okhp3.github.io/mermaid-theme-builder/#apply). Choose **Theme a document**, paste the text, select **GitHub** under **Document destination** and choose **Check diagrams**.
3. Save the report and Markdown. Find the two `Hold` labels. Trace the No route from `ok` to `stop`. Now trace `tag` to `wait`. The desks, labels, IDs and table must still agree. No arrow connects the two desks.
4. Switch to **Confluence** without editing the text. The old results should clear. Check again. There is nothing to save as themed Markdown until you explicitly include a block. Do not opt in just to get an export.
5. Switch to **Mermaid 13** and recheck. The notification can now receive a theme. Save again. Compare each download to the original, allowing only generated headers in selected blocks.

### What the test established

Observed in a local production build of Theme Builder 0.16.1 with Mermaid 13.0.0 and Chromium. The columns describe **local destination profiles**, not live host tests. The Confluence column was checked on 2026-12-31. Its Mermaid version depends on the app that a site installed, so nothing is included until you say so.

| Block                                  | GitHub            | Confluence        | Mermaid 13        |
| -------------------------------------- | ----------------- | ----------------- | ----------------- |
| Desk card, ordinary flowchart          | Included          | Review, unchecked | Included          |
| Return notification, ZenUML            | Incompatible      | Review, unchecked | Included          |
| Intake exception with its own settings | Protected         | Protected         | Protected         |
| Imported `bpmn-beta` text              | Unsupported, kept | Unsupported, kept | Unsupported, kept |

[Two browser checks](../../e2e/process-handoff.spec.ts) read the XML, trace the two outcomes and exercise the dialog. Removing generated headers from both saved documents recovered the exact input. The reports contained none of the tested process labels or message names. A report can still disclose structure and measured colors. It does not contain the evidence needed to reconstruct either desk.

### The earlier loss

The [pinned exchange tool](https://github.com/OKHP3/mermaid-diagram-bpmn/blob/b840312f4aa3003703c1ddcff4eb4cd81114cce4/skills/okhp3-visual-process-modeling/scripts/bpmn-exchange.mjs) read two named processes without pools. It kept two starts, two user tasks, one gateway, three ends and six flows. It returned no diagram diagnostics. The separate loss report told a different story:

| Report code          | Affected records                   | Consequence                                                                           |
| -------------------- | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `processes-together` | Intake and Returns                 | The imported text has one outer scope. It does not add a flow between the desks.      |
| `process-name`       | Parcel intake and Return screening | Neither name appears in the imported block. The desk card restores them from the XML. |

Exporting the imported block with the matching ID report recovered `f1` through `f6` but produced **one unnamed process**. The export report listed no warnings. Keep both reports. A clean second report does not retract the first one.

## Repeat the conversion

Use a clean output folder and the exchange script from the linked BPMN source revision. Set `EXCHANGE` to its absolute path and `KIT` to the absolute path of this folder. These are local commands. Theme Builder itself does not import BPMN XML.

```sh
node "$EXCHANGE" "$KIT/two-desks.bpmn" imported.mmd --report import.json
node "$EXCHANGE" "$KIT/two-desks.md" returned.bpmn --ids-from import.json --report export.json
```

Compare `imported.mmd` with the fourth fence. Count the top-level process elements and compare their names, then inspect the incoming edges for each Hold. Try a negative control in a scratch copy: change only the No target from `stop` to `wait`. The text can still look plausible. Reject it: the destination now disagrees with the intake record.

## Hand off the result

Give a reader the desk card and text table. Give a process maintainer the original XML, the imported text and both reports. Keep the two groups visible if a host cannot draw a diagram. Do not infer a release policy or deadline from the word “Hold.”

For an agent or a reviewer:

> For each repeated label, list its source process, stable ID, incoming condition and destination. Compare those facts before conversion, after conversion and after styling. Report source losses separately from rendering limitations. State which destination you actually checked. If the original is missing, leave ownership unresolved.

See [document review](../document-themes.md) and the [coverage changes](coverage-delta.json).

## Two related checks

Two revisions landed after the pinned inventory. They are separate from its counts.

- [Change one color](../mermaid-review/README.md) tests a single diagram. Its missing-evidence loop and decline route must survive separation and rejoining. This tests paint edits after the process has been established.
- [Can you reach the correction?](https://github.com/OKHP3/first-diagram-is-a-liar/blob/1ebcc8f9d19edd43eff2715e995df942967cc5f4/docs/mermaid-repository-review/testing-mermaid-diagrams-against-claims-they-make.md) tests the difference between parsing a diagram and reaching the intended step. Recounting its [recorded results](https://github.com/OKHP3/first-diagram-is-a-liar/blob/1ebcc8f9d19edd43eff2715e995df942967cc5f4/docs/mermaid-repository-review/diagram-results.tsv.gz) gives 5,305 accepted inputs and 809 refusals. Of the refusals, 727 were language-service fixtures. These include deliberate fragments. The count is not a product defect rate.

## Disclaimer

> Mermaid Theme Builder is a personal OverKill Hill P3 project by Jamie Hill.
> It is not affiliated with Builders FirstSource, BFS, Mermaid, Mermaid Chart,
> Mermaid.ai, or any third-party brand represented by user-entered colors.
