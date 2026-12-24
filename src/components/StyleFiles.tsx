import { useMemo, useState } from "react";
import { MermaidPreview } from "@/components/MermaidPreview";
import { downloadTextFile } from "@/lib/exporters";
import {
  changeStyleColors,
  restoreStyle,
  separateStyle,
  styleColors,
  type StyleFile,
} from "@/lib/style-files";

const example = `---
title: Review a draft
config:
  theme: base
  themeVariables:
    primaryColor: "#f8ecdb"
---
flowchart LR
  A[Draft]:::step --> B{Ready?}
  B -->|Yes| C[Publish]:::step
  B -->|Revise| A
  classDef step fill:#edf6ee,stroke:#276052,color:#183c34,stroke-width:2px
  style B fill:#f8ecdb,stroke:#a34e1b,color:#45230d
  linkStyle 2 stroke:#a34e1b,stroke-width:3px`;

const button =
  "min-h-10 text-xs font-semibold px-3 py-2 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-50";
const primary = button + " bg-primary! text-primary-foreground! hover:brightness-95";
const editor =
  "block w-full mt-2 resize-y rounded-md border border-border p-3 font-mono text-xs bg-[var(--okh-forge-code-bg)] text-[var(--okh-forge-code-fg)]";
interface Pair {
  input: string;
  rejoined: boolean;
  content: string;
  style: StyleFile;
  note: string;
}
function expandedColor(value: string) {
  return value.length === 4 ? "#" + [...value.slice(1)].map((c) => c + c).join("") : value;
}

function StyleWorkspace({ pair }: { pair: Pair }) {
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [plain, setPlain] = useState(false);
  const colors = useMemo(() => styleColors(pair.style), [pair.style]);
  const { content } = pair;
  const { json, combined } = useMemo(() => {
    const json = JSON.stringify(changeStyleColors(pair.style, changes), null, 2);
    try {
      return { json, combined: restoreStyle(content, json) };
    } catch {
      return { json, combined: null };
    }
  }, [pair, changes, content]);
  const edited = Object.keys(changes).length > 0;
  return (
    <div className="space-y-4">
      <div className="flex items-center flex-wrap justify-between gap-2">
        <p role="status" className="text-sm font-semibold">
          {combined === null
            ? "Check the style changes"
            : edited
              ? "Content unchanged"
              : pair.rejoined
                ? "Files matched and rejoined"
                : "Exact match with the original"}{" "}
          · {pair.style.sections.length} style{" "}
          {pair.style.sections.length === 1 ? "section" : "sections"}
        </p>
        <button type="button" className={button} onClick={() => setChanges({})} disabled={!edited}>
          Reset colors
        </button>
      </div>
      {pair.note && <p className="text-xs">{pair.note}</p>}
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-3">
          <h4 className="text-sm font-semibold">Style colors</h4>
          <p className="text-xs text-muted-foreground">
            Each swatch edits matching hex paint values throughout the style file. Other values stay
            as written.
          </p>
          {colors.length === 0 ? (
            <p className="text-xs">No editable three- or six-digit hex colors found.</p>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto p-1">
              {colors.map((original) => {
                const color = changes[original] ?? original;
                return (
                  <label
                    key={original}
                    className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-2 items-center text-xs font-mono cursor-pointer"
                  >
                    <input
                      type="color"
                      aria-label={"Replace " + original}
                      className="size-9 p-0.5 bg-background rounded-md border border-border cursor-pointer"
                      value={expandedColor(color)}
                      onChange={(e) => {
                        const next = e.target.value;
                        setChanges((prev) => {
                          const values = { ...prev };
                          if (next === expandedColor(original).toLowerCase())
                            delete values[original];
                          else values[original] = next;
                          return values;
                        });
                        setPlain(false);
                      }}
                    />
                    <span>
                      {original}
                      {color !== original && <span className="block font-semibold">→ {color}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
        <div className="space-y-2 min-w-0">
          <div role="group" aria-label="Style file preview" className="flex gap-2 flex-wrap">
            <button
              type="button"
              aria-pressed={plain}
              className={plain ? primary : button}
              onClick={() => setPlain(true)}
            >
              Content only
            </button>
            <button
              type="button"
              aria-pressed={!plain}
              className={!plain ? primary : button}
              onClick={() => setPlain(false)}
            >
              With style
            </button>
          </div>
          {combined === null ? (
            <p role="alert" className="text-sm">
              This edit would change the content file. Reset the colors before saving.
            </p>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <MermaidPreview className="w-full h-[320px]" code={plain ? content : combined} />
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          className={button}
          onClick={() => downloadTextFile("diagram.mmd", content)}
        >
          Save content
        </button>
        <button
          type="button"
          className={button}
          disabled={!combined}
          onClick={() => downloadTextFile("diagram.mermaid-style.json", json, "application/json")}
        >
          Save style file
        </button>
        <button
          type="button"
          className={primary}
          disabled={!combined}
          onClick={() => combined && downloadTextFile("diagram-styled.mmd", combined)}
        >
          Save combined Mermaid
        </button>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Keep the two files together. The style file can contain node IDs, class names and original
        settings. Share the combined Mermaid with viewers that need a single diagram.
      </p>
      <details>
        <summary className="cursor-pointer text-xs font-semibold underline underline-offset-4 py-2">
          Inspect both files
        </summary>
        <div className="grid gap-3 md:grid-cols-2 mt-2">
          <label className="text-xs font-semibold min-w-0">
            Content file
            <textarea readOnly spellCheck={false} className={editor} rows={9} value={content} />
          </label>
          <label className="text-xs font-semibold min-w-0">
            Style file
            <textarea readOnly spellCheck={false} className={editor} rows={9} value={json} />
          </label>
        </div>
      </details>
    </div>
  );
}

export function StyleFiles({
  source,
  onExample,
}: {
  source: string;
  onExample: (source: string) => void;
}) {
  const [active, setPair] = useState<Pair | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [file, setFile] = useState("");
  function open(input: string, styleJson?: string) {
    try {
      const original = styleJson === undefined ? input : restoreStyle(input, styleJson);
      const split = separateStyle(original);
      if (!split.style.sections.length) throw new Error(split.note);
      if (restoreStyle(split.content, JSON.stringify(split.style)) !== original)
        throw new Error("Could not restore the source exactly. Your diagram is unchanged.");
      setPair({ ...split, input, rejoined: styleJson !== undefined });
      setError("");
      setJoining(false);
    } catch (e) {
      setPair(null);
      setError(e instanceof Error ? e.message : "The files could not be read.");
    }
  }
  return (
    <section
      aria-label="Separate content and style"
      className="rounded-xl border border-border bg-card px-4 py-4 space-y-4 min-w-0"
    >
      <div className="space-y-1">
        <h3 className="text-base font-semibold">Keep content and style separate</h3>
        <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
          Save a diagram and its own style file. Separate a leading theme and standalone flowchart
          rules while keeping the labels, branches and class assignments together.
        </p>
      </div>
      {active && active.input !== source && (
        <p role="status" className="text-sm font-semibold">
          The paste box changed. This editor still uses the previous diagram. Save your edits and
          close the editor to start with the new text.
        </p>
      )}
      {active ? <StyleWorkspace pair={active} /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {!active && !joining && (
          <button
            type="button"
            className={primary}
            disabled={!source.trim()}
            onClick={() => open(source)}
          >
            Separate style
          </button>
        )}
        {!active && !source.trim() && !joining && (
          <button
            type="button"
            className={button}
            onClick={() => {
              onExample(example);
              open(example);
            }}
          >
            Try a styled example
          </button>
        )}
        {active ? (
          <button
            type="button"
            className={button}
            onClick={() => {
              setPair(null);
              setFile("");
              setError("");
            }}
          >
            Close style editor
          </button>
        ) : (
          <button
            type="button"
            className={button}
            aria-expanded={joining}
            onClick={() => {
              setJoining(!joining);
              setError("");
            }}
          >
            {joining ? "Cancel rejoin" : "Rejoin files"}
          </button>
        )}
      </div>
      {joining && (
        <div className="space-y-3">
          <p className="text-xs">
            Paste the unchanged content file in the diagram box above. Paste its matching style file
            below. This keeps numbered edge styles tied to the right connections.
          </p>
          <label className="block text-xs font-semibold">
            Matching style JSON
            <textarea
              className={editor}
              rows={6}
              spellCheck={false}
              value={file}
              onChange={(e) => {
                setFile(e.target.value);
                setError("");
              }}
            />
          </label>
          <button
            type="button"
            className={primary}
            disabled={!source.trim() || !file.trim()}
            onClick={() => open(source, file)}
          >
            Check and rejoin
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
