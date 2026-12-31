// @vitest-environment happy-dom

/**
 * Edits made in the Code view belong in every export, not only in the copy button.
 */
import { vi, describe, it, expect, afterEach, beforeEach } from "vitest";

const { openInLiveEditor, renderToSvg, downloadTextFile } = vi.hoisted(() => ({
  openInLiveEditor: vi.fn(),
  renderToSvg: vi.fn().mockResolvedValue("<svg></svg>"),
  downloadTextFile: vi.fn(),
}));

vi.mock("mermaid", () => ({
  default: {
    registerPlugins: vi.fn(),
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({ svg: "<svg><g></g></svg>", bindFunctions: undefined }),
  },
}));
vi.mock("@/components/PaletteSelectorBar", () => ({ PaletteSelectorBar: () => null }));
vi.mock("@/lib/live-editor", () => ({ openInLiveEditor }));
vi.mock("@/lib/exporters", async (original) => ({
  ...(await original<typeof import("@/lib/exporters")>()),
  renderToSvg,
  downloadTextFile,
}));

import type { ComponentProps } from "react";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { ApplyTab } from "@/pages/tabs/ApplyTab";
import { BRAND_PALETTES } from "@/lib/palettes";
import { DEFAULT_TYPOGRAPHY } from "@/lib/typography";

const PALETTE = BRAND_PALETTES[0];
const EDITED = "flowchart TD\n  A[Edited by hand] --> B[Kept]";
const noop = () => {};

function mount(props: Partial<ComponentProps<typeof ApplyTab>> = {}) {
  render(
    <ApplyTab
      selectedPalette={PALETTE}
      selectedPaletteId={PALETTE.id}
      onSelectPalette={noop}
      customColors={{}}
      onColorChange={noop}
      onResetPalette={noop}
      hasCustomizations={false}
      inputCode={"flowchart TD\n  A[First] --> B[Second]"}
      onInputChange={noop}
      includeMetaComments={false}
      includeBadge={false}
      effectiveThemeName={PALETTE.name}
      onSwitchTab={noop}
      onExtractTheme={() => null}
      userPalettes={[]}
      onShowToast={noop}
      recentPaletteIds={[]}
      look="classic"
      onLookChange={noop}
      fontSize=""
      onFontSizeChange={noop}
      typography={DEFAULT_TYPOGRAPHY}
      rendererTarget=""
      onRendererTargetChange={noop}
      lastExampleType={{}}
      onRecordExampleType={noop}
      previewMode="code"
      onPreviewModeChange={noop}
      hintResetToken={0}
      onResetSyntaxHints={noop}
      {...props}
    />
  );
}

function editCode(change: (code: string) => string = () => EDITED) {
  fireEvent.click(screen.getByTitle("Edit the styled code before copying"));
  const editor = Array.from(document.querySelectorAll("textarea")).find((area) =>
    area.value.includes("%%{init")
  );
  fireEvent.change(editor!, { target: { value: change(editor!.value) } });
}

async function downloadSvg() {
  fireEvent.click(screen.getByRole("button", { name: /^download/i }));
  fireEvent.click(await screen.findByRole("menuitem", { name: /svg/i }));
  await waitFor(() => expect(renderToSvg).toHaveBeenCalledOnce());
}

describe("exports of edited code", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("opens the edited code in the Live Editor", () => {
    mount();
    editCode();
    fireEvent.click(screen.getByTitle(/Mermaid Live Editor/));
    expect(openInLiveEditor).toHaveBeenCalledWith(EDITED);
  });

  it("draws the edited code in a downloaded image", async () => {
    mount();
    editCode();
    await downloadSvg();
    expect(renderToSvg.mock.calls[0][0]).toBe(EDITED);
  });

  it("keeps the look and leaves out the badge when only the diagram was edited", async () => {
    mount({ look: "neo", includeBadge: true });
    editCode((code) => {
      expect(code).toContain("Styled with");
      expect(code).not.toContain('"theme": "neo"');
      return code.replace("First", "Edited by hand");
    });
    await downloadSvg();
    const drawn = renderToSvg.mock.calls[0][0];
    expect(drawn).toContain('"theme": "neo"');
    expect(drawn).toContain("A[Edited by hand] --> B[Second]");
    expect(drawn).not.toContain("Styled with");
  });

  it("draws edited theme settings as they were written", async () => {
    mount();
    let written = "";
    editCode((code) => (written = code.replace(PALETTE.colors[0].value, "#123456")));
    await downloadSvg();
    expect(renderToSvg.mock.calls[0][0]).toBe(written);
  });

  it("draws the themed code when nothing was edited", async () => {
    mount();
    await downloadSvg();
    expect(renderToSvg.mock.calls[0][0]).toContain("A[First] --> B[Second]");
    expect(renderToSvg.mock.calls[0][0]).toContain(PALETTE.colors[0].value);
  });
});
