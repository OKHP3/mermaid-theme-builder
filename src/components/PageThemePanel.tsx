import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { themeActionClass } from "@/components/ThemeLibraryStatus";
import { writeToClipboard } from "@/lib/clipboard";
import { downloadTextFile, makeFilename } from "@/lib/exporters";
import { renderDiagram } from "@/lib/mermaid-renderer";
import { buildPageThemeCss, pageThemeVariables, type DarkModeSwitch } from "@/lib/page-theme-css";
import type { Palette, ThemeColor } from "@/lib/palettes";

const SELECT =
  "w-full text-xs bg-background border border-border rounded-md px-2.5 py-1.5 text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

const SAMPLE = "flowchart TD\n  A[Draft] --> B{Review}\n  B -->|Approve| C[Publish]";

interface PageThemePanelProps {
  /** The light theme, with any color edits applied. */
  palette: Palette;
  themeName: string;
  themes: Palette[];
  savedThemes: { id: string; name: string; colors: ThemeColor[] }[];
  customColors: Record<string, ThemeColor[]>;
  onShowToast: (msg: ReactNode) => void;
}

function withEdits(theme: Palette, edits: ThemeColor[] = []): Palette {
  const colors = new Map(theme.colors.map((color) => [color.key, color]));
  for (const color of edits) colors.set(color.key, color);
  return { ...theme, colors: [...colors.values()] };
}

export function PageThemePanel({
  palette,
  themeName,
  themes,
  savedThemes,
  customColors,
  onShowToast,
}: PageThemePanelProps) {
  const id = useId();
  const renderId = `mtb-page-theme-${id.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [darkId, setDarkId] = useState("");
  const [darkMode, setDarkMode] = useState<DarkModeSwitch>("system");
  const [svg, setSvg] = useState("");
  const [failed, setFailed] = useState(false);

  const choices: Palette[] = [
    ...themes.map((theme) => withEdits(theme, customColors[theme.id])),
    ...savedThemes.map((saved) => ({ ...palette, ...saved })),
  ].filter((theme) => theme.id !== palette.id);
  const dark = choices.find((theme) => theme.id === darkId);
  const light = { ...palette, name: themeName };
  const lightVars = pageThemeVariables(light);
  // Mermaid sizes boxes to the text while it renders, so it needs the font up front.
  const font = lightVars["--mermaid-fontFamily"];

  useEffect(() => {
    let current = true;
    // Draw with Mermaid's default theme, as a site that changes no settings would.
    const config = { theme: "default", ...(font && { themeVariables: { fontFamily: font } }) };
    const directive = `%%{init: ${JSON.stringify(config)}}%%\n`;
    renderDiagram(renderId, directive + SAMPLE).then(
      (result) => {
        if (!current) return;
        setSvg(result.svg);
        setFailed(false);
      },
      () => current && setFailed(true)
    );
    return () => {
      current = false;
    };
  }, [renderId, font]);

  const css = () => buildPageThemeCss(light, { dark, darkMode });

  const previews = [
    { label: "Light", vars: lightVars, markup: svg },
    {
      label: "Dark",
      vars: dark ? pageThemeVariables(dark) : lightVars,
      // The same drawing twice needs a second set of ids.
      markup: svg.replaceAll(renderId, `${renderId}-dark`),
    },
  ];

  return (
    <section aria-labelledby={`${id}-heading`} className="mt-4 pt-3 border-t border-border">
      <h4 id={`${id}-heading`} className="forge-eyebrow mb-2">
        Page theme
      </h4>
      <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
        Add this stylesheet to your site. Every Mermaid 13 diagram on the page takes this theme
        without editing the diagrams.
      </p>
      <label htmlFor={`${id}-dark`} className="text-xs font-medium text-foreground block mb-1">
        Dark mode theme
      </label>
      <select
        id={`${id}-dark`}
        value={dark ? darkId : ""}
        onChange={(event) => setDarkId(event.target.value)}
        className={SELECT}
      >
        <option value="">None</option>
        {choices.map((theme) => (
          <option key={theme.id} value={theme.id}>
            {theme.name}
          </option>
        ))}
      </select>
      {dark && (
        <>
          <label
            htmlFor={`${id}-switch`}
            className="mt-2 text-xs font-medium text-foreground block mb-1"
          >
            Turn dark mode on with
          </label>
          <select
            id={`${id}-switch`}
            value={darkMode}
            onChange={(event) => setDarkMode(event.target.value as DarkModeSwitch)}
            className={SELECT}
          >
            <option value="system">The reader's system setting</option>
            <option value="site">The site's own light and dark switch</option>
          </select>
        </>
      )}

      {failed ? (
        <p role="status" className="mt-3 text-xs text-muted-foreground">
          The preview did not render. You can still copy or download the CSS.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {previews.map(({ label, vars, markup }) => (
            <figure key={label} className="min-w-0">
              <div
                data-testid={`page-theme-${label.toLowerCase()}`}
                className="flex justify-center rounded-md border border-border p-2 bg-[var(--mermaid-background)] [&_svg]:h-auto [&_svg]:max-w-full"
                style={vars as CSSProperties}
                dangerouslySetInnerHTML={{ __html: markup }}
              />
              <figcaption className="mt-1 text-center text-xs text-muted-foreground">
                {label}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={themeActionClass}
          onClick={async () => {
            onShowToast(
              (await writeToClipboard(css()))
                ? "Copied the page theme CSS."
                : "Copy failed. Download the .css file instead."
            );
          }}
        >
          Copy CSS
        </button>
        <button
          type="button"
          className={themeActionClass}
          onClick={() => {
            downloadTextFile(
              makeFilename(themeName, "theme", "css"),
              css(),
              "text/css;charset=utf-8"
            );
            onShowToast("Downloaded .css page theme file.");
          }}
        >
          Download .css
        </button>
      </div>
    </section>
  );
}
