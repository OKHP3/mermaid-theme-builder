import { useEffect, useMemo, useRef, useState } from "react";
import { MermaidPreview } from "@/components/MermaidPreview";
import { MERMAID_VERSION_VERIFIED } from "@/data/mermaid-capabilities";
import { HostVersionField } from "@/components/HostVersionField";
import { getHost, getRendererById, RENDERER_PROFILES } from "@/data/renderer-parity";
import {
  buildDocumentReport,
  buildStyleBrief,
  canInclude,
  checkDiagram,
  exportDocument,
  headerTarget,
  planDocument,
  type DocumentRow,
  type DocumentStatus,
} from "@/lib/document-themes";
import { BPMN_PLUGIN_LINK } from "@/lib/bpmn-plugin";
import { scanMarkdownDiagrams } from "@/lib/markdown-diagrams";
import { type DocumentMeasurement } from "@/lib/document-render";
import { downloadTextFile } from "@/lib/exporters";
import { type ExportOptions } from "@/lib/theme-engine";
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
  incompatible: "Unavailable at destination",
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

function needsAttention(row: DocumentRow) {
  return (
    row.destination.status === "unsupported" ||
    row.destination.status === "unverified" ||
    !["ready", "current", "pending"].includes(row.status)
  );
}

function destinationNote(row: DocumentRow, target: string) {
  const { status, reason, hostVersion, minimumVersion, lineProblem } = row.destination;
  if (lineProblem) return `${lineProblem} Kept unchanged. Shorten that line and recheck.`;
  if (row.status === "unclosed" || row.status === "empty" || row.status === "unsupported")
    return "";
  if (reason === "needs-beta-declaration")
    return `${target} needs the older declaration. Add -beta to the diagram type and recheck. Source preserved.`;
  if (reason === "declaration-unverified")
    return "Support for agentflow varies across Mermaid 12 releases. Try agentflow-beta and recheck.";
  if (status === "unsupported") {
    const why =
      reason === "host-family-unavailable"
        ? `The tested ${target} renderer did not draw this family.`
        : `This syntax needs Mermaid ${minimumVersion} or later. ${getRendererById(row.destination.targetId ?? "")?.checkedApp ?? target} uses ${hostVersion}.`;
    return why + " Kept unchanged. Use an image or a newer renderer for this diagram.";
  }
  if (status === "unverified") {
    return `Support on ${target} is unverified. Check the diagram there before including it.`;
  }
  if (status === "no-target" && minimumVersion?.startsWith("13."))
    return "This syntax needs Mermaid 13.";
  return "";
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
  options: initialOptions,
  input,
  hostVersions,
  onHostVersionChange,
  onClose,
}: {
  options: ExportOptions;
  input: string;
  hostVersions: Record<string, string>;
  onHostVersionChange: (hostId: string, version: string) => void;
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
  const [destination, setDestination] = useState(
    initialOptions.rendererTarget ||
      (initialOptions.configTarget === "mermaid-13" ? "mermaid-13" : "")
  );
  const [attentionOnly, setAttentionOnly] = useState(false);
  const hostVersion = hostVersions[destination] ?? "";
  const host = getHost({ rendererTarget: destination, hostVersion });
  const options = useMemo<ExportOptions>(() => {
    const host = getRendererById(destination);
    return {
      ...initialOptions,
      rendererTarget: destination === "mermaid-13" ? "" : destination,
      hostVersion,
      configTarget: destination === "mermaid-13" ? "mermaid-13" : undefined,
      outputFormat: host?.prefersInitDirective ? "init-directive" : initialOptions.outputFormat,
    };
  }, [initialOptions, destination, hostVersion]);
  const busy = progress !== null;
  const diagrams = useMemo(() => scanMarkdownDiagrams(source), [source]);
  const plan = useMemo(() => planDocument(diagrams, options), [diagrams, options]);
  const entries = rows ?? plan;
  const included = entries.filter((row) => row.included).length;
  const checks = plan.filter((row) => row.status === "pending" || row.status === "current");
  const target = getRendererById(destination)?.displayName ?? headerTarget(options);
  const evidence = entries[0]?.destination;
  const attention = entries.filter(needsAttention);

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
    setAttentionOnly(false);
    setRows(null);
    setProgress(null);
    setMessage("");
    setPreview(null);
    setSource(next);
  }

  async function check() {
    controller.current?.abort();
    setAttentionOnly(false);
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
          // Not writeToClipboard: its fallback field sits outside this modal dialog, where
          // the browser can't select it.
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
              <span>{options.outputFormat === "frontmatter" ? "YAML" : "Init directive"}</span>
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
            <div className="doc-destination">
              <label htmlFor="doc-destination">Document destination</label>
              <select
                id="doc-destination"
                value={destination}
                onChange={(event) => {
                  reset(source);
                  setDestination(event.target.value);
                  setMessage("Destination changed. Check diagrams again.");
                }}
              >
                <option value="">Mermaid 10 to 13</option>
                <option value="mermaid-13">Mermaid 13</option>
                <optgroup label="Publishing destinations">
                  {RENDERER_PROFILES.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.displayName}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            {host?.versionVaries && (
              <HostVersionField
                profile={host}
                value={hostVersion}
                onChange={(version) => {
                  reset(source);
                  onHostVersionChange(host.id, version);
                }}
              />
            )}
            <p className="doc-note">
              {evidence?.hostVersion && evidence.evidence === "observed"
                ? `${getRendererById(destination)?.checkedApp ?? target} ran Mermaid ${evidence.hostVersion} on ${evidence.checkedOn}. `
                : host?.versionEntered
                  ? `Checked against Mermaid ${host.mermaidVersion}, the version you entered. `
                  : destination === "gitlab"
                    ? "GitLab.com documents Mermaid 12. Self-managed versions vary. "
                    : destination === "obsidian"
                      ? "Obsidian uses a different renderer. Test each diagram there. "
                      : destination && destination !== "mermaid-13"
                        ? "Destination support is unverified. Choose diagrams individually. "
                        : !destination
                          ? "Portable settings cannot add newer syntax to older renderers. "
                          : ""}
              Contrast is checked locally in Mermaid {MERMAID_VERSION_VERIFIED}. Only selected
              headers change.
            </p>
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
            {rows && !busy && attention.length > 0 && (
              <button
                type="button"
                className="doc-filter"
                aria-pressed={attentionOnly}
                onClick={() => {
                  setAttentionOnly(!attentionOnly);
                  setPreview(null);
                }}
              >
                {attentionOnly
                  ? `Show all ${entries.length} diagrams`
                  : `Needs attention (${attention.length})`}
              </button>
            )}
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
                {(attentionOnly ? attention : entries).map((row) => (
                  <li
                    key={row.index}
                    data-status={row.status}
                    data-destination={row.destination.status}
                  >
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
                    {row.family === "process-map" || row.family === "bpmn-beta" ? (
                      <>
                        <p>This diagram needs the BPMN for Mermaid plugin. Source preserved.</p>
                        <a
                          href={BPMN_PLUGIN_LINK.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="doc-link"
                        >
                          Open {BPMN_PLUGIN_LINK.label}
                        </a>
                      </>
                    ) : (
                      <p>{descriptions[row.status]}</p>
                    )}
                    {destinationNote(row, target) && (
                      <p className="doc-advice">{destinationNote(row, target)}</p>
                    )}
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
                              background={showBefore ? row.originalCanvas : row.canvas}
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
