import { memo, useEffect, useId, useState } from "react";
import {
  CROSS_DIAGRAM_SAMPLES,
  previewCompatibility,
  type DiagramSample,
} from "@/lib/cross-diagram-preview";
import { renderDiagram } from "@/lib/mermaid-renderer";
import { queuePreviewRender } from "@/lib/preview-render-queue";
import {
  generateThemedCode,
  resolveMermaidConfigTarget,
  type ExportOptions,
} from "@/lib/theme-engine";

interface ThemeSheetProps {
  /** The theme as it is being edited. The sheet follows every change. */
  options: ExportOptions;
  background?: string;
  onOpenSample: (sampleId: string) => void;
  onUseTheme: () => void;
}

type Picture = { svg: string } | { failed: true };

const SheetCard = memo(function SheetCard({
  sample: { entry, capability },
  picture,
  background,
  onOpenSample,
}: {
  sample: DiagramSample;
  picture?: Picture;
  background?: string;
  onOpenSample: (sampleId: string) => void;
}) {
  return (
    <div className="theme-sheet-card">
      <div
        className="theme-sheet-picture"
        aria-hidden="true"
        style={{ backgroundColor: background }}
        data-state={!picture ? "waiting" : "failed" in picture ? "failed" : "drawn"}
        dangerouslySetInnerHTML={{ __html: picture && "svg" in picture ? picture.svg : "" }}
      />
      {/* The button covers the whole card, so the picture stays out of its accessible name. */}
      <button
        type="button"
        className="theme-sheet-open"
        aria-label={`Open the ${capability.displayName} sample`}
        onClick={() => onOpenSample(entry.id)}
      >
        {capability.displayName}
      </button>
      {picture && "failed" in picture && <small>This sample could not be drawn.</small>}
    </div>
  );
});

/** Every diagram type at once, in the current theme. */
export function ThemeSheet({ options, background, onOpenSample, onUseTheme }: ThemeSheetProps) {
  const [pictures, setPictures] = useState<Record<string, Picture>>({});
  const scope = useId().replace(/:/g, "");

  useEffect(() => {
    let canceled = false;
    const target = resolveMermaidConfigTarget(options);
    const draw = async () => {
      for (const { entry, capability } of CROSS_DIAGRAM_SAMPLES) {
        const code = generateThemedCode(entry.content, {
          ...options,
          diagramFamily: capability.id,
          configTarget: "mermaid-13",
          includeMetaComments: false,
          includeBadge: false,
        });
        const picture = await queuePreviewRender(async (): Promise<Picture | null> => {
          if (canceled) return null;
          try {
            const { svg } = await renderDiagram(`sheet-${scope}-${capability.id}`, code, {
              target,
            });
            return { svg };
          } catch {
            return { failed: true };
          }
        });
        if (canceled || !picture) return;
        setPictures((current) => ({ ...current, [capability.id]: picture }));
      }
    };
    // Dragging in a color picker fires many changes. Draw once it rests for a moment.
    const timer = setTimeout(() => void draw(), 80);
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [options, scope]);

  const guidance = previewCompatibility(
    CROSS_DIAGRAM_SAMPLES[0].capability,
    options.rendererTarget ?? "",
    options.look ?? "classic"
  );

  return (
    <section className="theme-sheet" aria-label="Cross-diagram sample gallery">
      <div className="gallery-heading">
        <div>
          <h3>One theme. Every diagram.</h3>
          <p>
            {CROSS_DIAGRAM_SAMPLES.length} diagram types in this theme. Change a color and they all
            follow. Open one to see it larger.
          </p>
        </div>
        <button type="button" className="workspace-text-button" onClick={onUseTheme}>
          Use with my diagram
        </button>
      </div>
      <p className="gallery-compatibility">
        <strong>{guidance.destination}</strong>. {guidance.externalValidation}. Theme colors:{" "}
        {guidance.colors}. Custom fonts: {guidance.fonts}.
      </p>
      <div className="theme-sheet-grid" role="group" aria-label="Preview samples">
        {CROSS_DIAGRAM_SAMPLES.map((sample) => (
          <SheetCard
            key={sample.capability.id}
            sample={sample}
            picture={pictures[sample.capability.id]}
            background={background}
            onOpenSample={onOpenSample}
          />
        ))}
      </div>
    </section>
  );
}
