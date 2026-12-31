import type { ReactNode } from "react";
import { BPMN_PLUGIN_LINK, bpmnPluginHeader, bpmnPluginWord } from "@/lib/bpmn-plugin";
import { writeToClipboard } from "@/lib/clipboard";
import { isDarkColor } from "@/lib/contrast";
import { declaredCanvas } from "@/lib/legibility";
import type { ExportOptions } from "@/lib/theme-engine";

interface ProcessMapHeaderProps {
  code: string;
  options: ExportOptions;
  onShowToast: (message: ReactNode) => void;
}

/** The selected theme as a header to copy, for a diagram that only the BPMN plugin can draw. */
export function ProcessMapHeader({ code, options, onShowToast }: ProcessMapHeaderProps) {
  const word = bpmnPluginWord(code);
  const header = bpmnPluginHeader(code, options);
  if (!word || !header) return null;

  const page = isDarkColor(declaredCanvas(options.palette.colors) ?? "#ffffff") ? "dark" : "light";
  const copy = async () => {
    try {
      await writeToClipboard(header);
      onShowToast("Header copied.");
    } catch {
      onShowToast("Copy failed. Select the header and copy it.");
    }
  };

  return (
    <section aria-labelledby="process-map-header-title" className="px-3 pb-3">
      <div className="flex items-center justify-between">
        <h4 id="process-map-header-title" className="text-sm font-semibold">
          Colors for this process map
        </h4>
        <button type="button" className="workspace-text-button" onClick={copy}>
          Copy header
        </button>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Theme Builder can’t draw this diagram, but the plugin draws it in this theme’s colors. Paste
        this header above <code>{word}</code>, in place of a header that is already there.
      </p>
      <pre
        tabIndex={0}
        aria-label="Header with the theme's colors"
        className="forge-code-panel my-2 max-h-40 overflow-auto whitespace-pre-wrap break-words p-2 text-xs"
      >
        {header}
      </pre>
      <p className="text-xs text-muted-foreground leading-relaxed">
        This theme is made for a {page} page. Labels outside the shapes can be hard to read on a{" "}
        {page === "dark" ? "light" : "dark"} one. See the result in{" "}
        <a
          href={BPMN_PLUGIN_LINK.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          {BPMN_PLUGIN_LINK.label}
        </a>{" "}
        or another app that runs the plugin.
      </p>
    </section>
  );
}
