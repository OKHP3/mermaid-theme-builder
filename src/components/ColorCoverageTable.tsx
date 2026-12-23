import { useId } from "react";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { BUILTIN_PALETTES } from "@/lib/palettes";
import {
  COLOR_KEYS,
  MEASURED_FAMILIES,
  MEASURED_MERMAID_VERSION,
  familiesUsing,
  familyUses,
} from "@/lib/color-coverage";

const LABELS = new Map(
  BUILTIN_PALETTES.flatMap((palette) => palette.colors.map((c) => [c.key, c.label]))
);
const COLUMNS = [...LABELS.keys()].filter((key) => COLOR_KEYS.includes(key));
const ROWS = DIAGRAM_CAPABILITIES.filter((c) => MEASURED_FAMILIES.includes(c.id));

const HEAD = "px-2 py-1.5 font-semibold text-muted-foreground border-b border-border";
const FIRST = "sticky left-0 text-left px-3 py-1.5 border-b border-r border-border";

export function ColorCoverageTable() {
  const captionId = useId();
  return (
    <>
      <p className="px-4 py-2.5 text-[11px] text-muted-foreground leading-relaxed">
        Measured from Mermaid {MEASURED_MERMAID_VERSION} by changing one color at a time and
        re-rendering the gallery examples in the classic and neo looks, so a blank means no example
        changed.
      </p>
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="relative overflow-auto max-h-[60vh] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <table className="w-full text-[10px] border-separate border-spacing-0">
          <caption id={captionId} className="sr-only">
            What each color controls
          </caption>
          <thead>
            <tr>
              <th scope="col" className={`${FIRST} ${HEAD} top-0 z-20 bg-muted align-bottom`}>
                Diagram type
              </th>
              {COLUMNS.map((key) => (
                <th
                  key={key}
                  scope="col"
                  className={`${HEAD} sticky top-0 z-10 bg-muted min-w-16 align-bottom text-center`}
                >
                  {LABELS.get(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ id, displayName }) => (
              <tr key={id}>
                <th
                  scope="row"
                  className={`${FIRST} z-10 bg-background font-medium text-foreground whitespace-nowrap`}
                >
                  {displayName}
                </th>
                {COLUMNS.map((key) => (
                  <td
                    key={key}
                    className="px-2 py-1.5 text-center border-b border-border text-foreground"
                  >
                    {familyUses(id, key) ? (
                      <>
                        <span aria-hidden="true" className="text-sm font-bold">
                          ✓
                        </span>
                        <span className="sr-only">Used</span>
                      </>
                    ) : (
                      <span className="sr-only">Not used</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={`${FIRST} z-10 bg-muted text-muted-foreground`}>
                Types that use it
              </th>
              {COLUMNS.map((key) => (
                <td key={key} className="px-2 py-1.5 text-center bg-muted text-muted-foreground">
                  {familiesUsing(key).length}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
