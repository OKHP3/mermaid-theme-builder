import { useEffect, useMemo, useRef, useState } from "react";
import { MermaidPreview } from "@/components/MermaidPreview";
import { MERMAID_VERSION_VERIFIED } from "@/data/mermaid-capabilities";
import {
  buildDocumentReport,
  buildStyleBrief,
  canInclude,
  checkDiagram,
  exportDocument,
  planDocument,
  type DocumentRow,
  type DocumentStatus,
} from "@/lib/document-themes";
import { scanMarkdownDiagrams } from "@/lib/markdown-diagrams";
import { type DocumentMeasurement } from "@/lib/document-render";
import { downloadTextFile } from "@/lib/exporters";
import { type ExportOptions, resolveMermaidConfigTarget } from "@/lib/theme-engine";
import { splitDiagrams } from "@/lib/diagram-split";
import "@/styles/document-themes.css";

const example = [
  "# From draft to print",
  "",
  "## The big picture",
  "The editor signs off before printing.",
  "",
  "```mermaid",
  "flowchart LR",
  "  A[Draft] --> B{Approved?}",
  "  B -->|Yes| C[Print]",
  "  B -->|No| A",
  "```",
  "",
  "## The handoff",
  "Only approved proofs go to press.",
  "",
  "```mermaid",
  "sequenceDiagram",
  "  Writer->>Editor: Send proof",
  "  Editor->>Press: Approve edition",
  "```",
  "",
  "## A chart with its own settings",
  "Keep this title and its existing configuration.",
  "",
  "```mermaid",
  "---",
  "title: Proofs by stage",
  "---",
  "pie",
  '  "Draft" : 3',
  '  "Approved" : 5',
  "```",
].join("\n");

const descriptions: Record<DocumentStatus, string> = {
  pending: "Waiting to check",
  alias: "Use ishikawa in place of fishbone for Mermaid 13. Source preserved.",
  current: "Already uses this theme",
  empty: "Empty block",
  unsupported: "No native theme support",
  protected: "Existing settings or edited header preserved",
  unclosed: "Missing closing fence",
  ready: "Ready",
  review: "Review before including",
  error: "Could not render locally. Check syntax and connection.",
};

function summary(result: DocumentMeasurement) {
  const parts = [result.failed + " of " + result.total + " labels below AA"];
  if (result.worstRatio !== null) parts.push("lowest " + result.worstRatio.toFixed(2) + ":1");
  if (result.unmeasured) parts.push(result.unmeasured + " unmeasured");
  if (result.truncated) parts.push("partial scan");
  return parts.join(" · ");
}

function wrapDiagrams(input: string) {
  return splitDiagrams(input)
    .map(({ content }) => {
      const fence = "`".repeat(
        Math.max(3, ...Array.from(content.matchAll(/^ {0,3}(`+)/gm), (m) => m[1].length + 1))
      );
      return fence + "mermaid\n" + content + "\n" + fence;
    })
    .join("\n\n");
}

export function DocumentThemes({
  options,
  input,
  onClose,
}: {
  options: ExportOptions;
  input: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [source, setSource] = useState(() => (scanMarkdownDiagrams(input).length ? input : ""));
  const [rows, setRows] = useState<DocumentRow[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [showBefore, setShowBefore] = useState(false);
  const [message, setMessage] = useState("");
  const busy = progress !== null;
  const diagrams = useMemo(() => scanMarkdownDiagrams(source), [source]);
  const plan = useMemo(() => planDocument(diagrams, options), [diagrams, options]);
  const entries = rows ?? plan;
  const included = entries.filter((row) => row.included).length;
  const checks = plan.filter((row) => row.status === "pending" || row.status === "current");
  const legacy = resolveMermaidConfigTarget(options) === "legacy";

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    editor.current?.focus();
    return () => {
      controller.current?.abort();
      el.close();
    };
  }, []);

  function closeDialog() {
    controller.current?.abort();
    dialog.current?.close();
    onClose();
  }

  function reset(next: string) {
    controller.current?.abort();
    setRows(null);
    setProgress(null);
    setMessage("");
    setPreview(null);
    setSource(next);
  }

  async function check() {
    const abort = new AbortController();
    controller.current = abort;
    const { signal } = abort;
    setProgress(0);
    setPreview(null);
    setMessage("");
    const results = [...plan];
    try {
      for (const [i, row] of checks.entries()) {
        results[row.index] = await checkDiagram(row, signal);
        if (signal.aborted) return;
        setProgress(i + 1);
      }
      setRows(results);
    } catch {
      if (!signal.aborted) setMessage("Check interrupted. Try again.");
    } finally {
      if (!signal.aborted) setProgress(null);
    }
  }

  function jump(line: number) {
    const area = editor.current!;
    const start = area.value.split("\n", line - 1).reduce((n, l) => n + l.length + 1, 0);
    const end = area.value.indexOf("\n", start);
    area.focus();
    area.setSelectionRange(start, end < 0 ? area.value.length : end);
    area.scrollTop = Math.max(0, (line - 3) * parseFloat(getComputedStyle(area).lineHeight));
  }

  async function save(kind: "copy" | "markdown" | "report" | "brief") {
    if (!rows) return;
    try {
      if (kind === "brief") {
        downloadTextFile("mermaid-style-brief.txt", buildStyleBrief(rows, options));
      } else if (kind === "report") {
        downloadTextFile(
          "diagram-review.json",
          JSON.stringify(buildDocumentReport(rows, options), null, 2),
          "application/json"
        );
      } else {
        const output = exportDocument(source, rows);
        if (kind === "copy") {
          await navigator.clipboard.writeText(output);
          setMessage("Markdown copied.");
        } else downloadTextFile("themed-document.md", output, "text/markdown;charset=utf-8");
      }
    } catch {
      setMessage(
        kind === "copy"
          ? "Clipboard unavailable. Use Save Markdown."
          : "Could not prepare this download. Check the source and theme settings."
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="document-themes"
      aria-labelledby="document-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
    >
      <div className="doc-shell">
        <header className="doc-bar">
          <div className="min-w-0">
            <div className="workspace-eyebrow">Apply / Markdown</div>
            <h2 id="document-title">Theme a document</h2>
            <div className="doc-palette">
              <span aria-hidden="true">
                {options.palette.colors.slice(0, 5).map((color) => (
                  <i key={color.key} style={{ backgroundColor: color.value }} />
                ))}
              </span>
              <strong>{options.customThemeName || options.palette.name}</strong>
              <span>
                {legacy ? "Legacy settings" : "Mermaid 13"} ·{" "}
                {options.outputFormat === "frontmatter" ? "YAML" : "Init directive"}
              </span>
            </div>
          </div>
          <button type="button" className="workspace-button shrink-0" onClick={closeDialog}>
            Close
          </button>
        </header>
        <div className="doc-panes">
          <section className="doc-editor">
            <div className="doc-row">
              <label htmlFor="document-input" className="font-semibold">
                Markdown source
              </label>
              {!source && (
                <button type="button" className="doc-link" onClick={() => reset(example)}>
                  Try an example
                </button>
              )}
            </div>
            <textarea
              ref={editor}
              id="document-input"
              className="font-mono"
              autoComplete="off"
              spellCheck={false}
              wrap="off"
              value={source.replace(/\r\n?/g, "\n")}
              onPaste={(event) => {
                const area = event.currentTarget;
                // Capture whole-document line endings before textarea normalization.
                const text = event.clipboardData.getData("text/plain");
                if (
                  text.includes("\r") &&
                  !area.selectionStart &&
                  area.selectionEnd === area.value.length
                ) {
                  event.preventDefault();
                  reset(text);
                }
              }}
              placeholder={
                "Paste Markdown with Mermaid fences.\n\n```mermaid\nflowchart LR\n  Draft --> Publish\n```"
              }
              onChange={(event) =>
                reset(
                  source.includes("\r\n")
                    ? event.target.value.replaceAll("\n", "\r\n")
                    : event.target.value
                )
              }
            />
            {!source && input.trim() && (
              <button
                type="button"
                className="doc-link self-start"
                onClick={() => reset(wrapDiagrams(input))}
              >
                Use diagrams from Apply
              </button>
            )}
            <p className="doc-note">
              Closing discards your working copy.{" "}
              {source && (
                <button
                  type="button"
                  className="doc-link text-foreground"
                  onClick={() =>
                    downloadTextFile("source.md", source, "text/markdown;charset=utf-8")
                  }
                >
                  Save original text
                </button>
              )}
            </p>
            {included > 0 && !busy && (
              <div className="doc-note">
                <button
                  className="doc-link text-foreground"
                  type="button"
                  onClick={() => save("brief")}
                >
                  Save style brief
                </button>{" "}
                Reuse the selected theme settings in a prompt without sharing your diagrams.
              </div>
            )}
          </section>
          <section className="doc-review" aria-label="Diagram review">
            <div className="doc-row">
              <h3 className="font-semibold" aria-live="polite">
                {busy
                  ? `Checking ${progress} of ${checks.length}`
                  : `${entries.length} ${entries.length === 1 ? "diagram" : "diagrams"}${rows ? " · " + included + " selected" : ""}`}
              </h3>
              {busy ? (
                <button type="button" className="workspace-button" onClick={() => reset(source)}>
                  Stop check
                </button>
              ) : (
                <button
                  type="button"
                  className="workspace-button workspace-button-primary"
                  disabled={!entries.length}
                  onClick={check}
                >
                  Check diagrams
                </button>
              )}
            </div>
            <p className="doc-note">
              Label contrast uses Mermaid {MERMAID_VERSION_VERIFIED} on the declared background or
              white.
              {legacy ? " Legacy exports use a Mermaid 13 equivalent here." : ""} Check your
              destination. Only selected headers change.
            </p>
            {entries.length === 0 ? (
              <div className="doc-empty">
                <h3>{source ? "No Mermaid blocks found" : "One theme for the whole story"}</h3>
                <p>
                  Use standalone <code>```mermaid</code> or <code>~~~mermaid</code> fences. Keep
                  headings, prose and examples in place.
                </p>
                <p>Check each diagram, review the results and choose which changes to save.</p>
              </div>
            ) : (
              <ol className="doc-list">
                {entries.map((row) => (
                  <li key={row.index} data-status={row.status}>
                    <div className="doc-row">
                      <button
                        type="button"
                        className="doc-link font-mono"
                        onClick={() => jump(row.line)}
                      >
                        Line {row.line}
                      </button>
                      <span className="text-xs">{row.label}</span>
                      {canInclude(row) && (
                        <label className="doc-choice">
                          <input
                            type="checkbox"
                            checked={row.included}
                            aria-label={"Include diagram " + (row.index + 1)}
                            onChange={() => {
                              setMessage("");
                              setRows(
                                entries.map((item) =>
                                  item === row ? { ...item, included: !item.included } : item
                                )
                              );
                            }}
                          />{" "}
                          Include
                        </label>
                      )}
                    </div>
                    <h4>{row.heading || "Diagram " + (row.index + 1)}</h4>
                    <p>
                      {row.family === "bpmn-beta"
                        ? "BPMN beta needs an external plugin. Source preserved."
                        : descriptions[row.status]}
                    </p>
                    {row.before && <p className="doc-note">Before · {summary(row.before)}</p>}
                    {row.after && <p className="doc-note">After · {summary(row.after)}</p>}
                    {row.after?.warnings.map((text) => (
                      <p className="doc-note" key={text}>
                        {text}
                      </p>
                    ))}
                    {canInclude(row) && row.themed && (
                      <>
                        <button
                          type="button"
                          className="doc-link"
                          aria-expanded={preview === row.index}
                          onClick={() => {
                            setShowBefore(false);
                            setPreview(preview === row.index ? null : row.index);
                          }}
                        >
                          {preview === row.index ? "Hide preview" : "Preview change"}
                        </button>
                        {preview === row.index && (
                          <div className="doc-preview">
                            <div role="group" aria-label="Compare diagram" className="doc-compare">
                              <button
                                type="button"
                                aria-pressed={showBefore}
                                onClick={() => setShowBefore(true)}
                              >
                                Original
                              </button>
                              <button
                                type="button"
                                aria-pressed={!showBefore}
                                onClick={() => setShowBefore(false)}
                              >
                                Themed
                              </button>
                            </div>
                            <MermaidPreview
                              code={showBefore ? row.code : (row.local ?? row.themed)}
                              canvasColor={showBefore ? row.originalCanvas : row.canvas}
                              className="h-72"
                            />
                            <details>
                              <summary>Proposed Mermaid</summary>
                              <pre className="overflow-auto p-2 text-xs">{row.themed}</pre>
                            </details>
                          </div>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <footer className="doc-bar">
          <div role="status" className="doc-note">
            {message ||
              (rows
                ? `${included} selected · ${rows.length - included} unchanged. The JSON report omits source and labels.`
                : "Unverified diagrams stay unchanged.")}
          </div>
          <div className="workspace-actions">
            <button
              type="button"
              className="workspace-button"
              disabled={!rows || busy}
              onClick={() => save("report")}
            >
              Save report
            </button>
            <button
              type="button"
              className="workspace-button"
              disabled={!included || busy}
              onClick={() => save("copy")}
            >
              Copy Markdown
            </button>
            <button
              type="button"
              className="workspace-button workspace-button-primary"
              disabled={!included || busy}
              onClick={() => save("markdown")}
            >
              Save Markdown
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
