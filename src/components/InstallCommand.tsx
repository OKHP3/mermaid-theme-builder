import { useEffect, useRef, useState } from "react";
import { writeToClipboard } from "@/lib/clipboard";

interface InstallCommandProps {
  command: string;
  /** Names what the command installs, for the copy button's accessible name. */
  label: string;
}

/** A terminal command that wraps on narrow screens, with a copy button. */
export function InstallCommand({ command, label }: InstallCommandProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleCopy = async () => {
    setResult((await writeToClipboard(command)) ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(null), 4000);
  };

  return (
    <div className="mt-1.5 flex items-start gap-2 rounded border border-border bg-muted/40 px-2 py-1.5">
      <code className="flex-1 min-w-0 text-[11px] leading-relaxed text-foreground [overflow-wrap:anywhere]">
        {command}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy install command for ${label}`}
        className="shrink-0 min-h-6 rounded px-2 text-[11px] font-medium text-accent-foreground hover:bg-muted transition-colors"
      >
        {result === "copied" ? "Copied" : result === "failed" ? "Copy failed" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {result === "copied" && `Copied install command for ${label}`}
        {result === "failed" && "Copy failed. Select the command and copy it yourself."}
      </span>
    </div>
  );
}
