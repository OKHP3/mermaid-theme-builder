import { useId } from "react";
import { readMermaidVersion, type RendererProfile } from "@/data/renderer-parity";

interface HostVersionFieldProps {
  profile: RendererProfile;
  value: string;
  onChange: (value: string) => void;
}

/** Shown only for a host whose Mermaid version depends on the reader's own app or server. */
export function HostVersionField({ profile, value, onChange }: HostVersionFieldProps) {
  const id = useId();
  const isInvalid = value.trim() !== "" && !readMermaidVersion(value);
  return (
    <div className="flex w-full flex-col gap-1 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-1.5">
        <label htmlFor={id}>Your {profile.shortName} runs Mermaid</label>
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="12.1.0"
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          aria-describedby={`${id}-help`}
          aria-invalid={isInvalid}
          className="min-h-7 w-20 rounded-md border border-border bg-background px-1.5 py-0.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
        />
      </div>
      <span id={`${id}-help`} aria-live="polite">
        {isInvalid
          ? "Not used yet. Enter all three numbers, such as 12.1.0."
          : "Optional. To see it, draw a diagram there that holds only the word info."}
      </span>
    </div>
  );
}
