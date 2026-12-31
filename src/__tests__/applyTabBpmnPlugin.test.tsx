// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplyTab } from "@/pages/tabs/ApplyTab";
import { detectDiagram } from "@/lib/detector";
import { BRAND_PALETTES } from "@/lib/palettes";
import { DEFAULT_TYPOGRAPHY } from "@/lib/typography";

vi.mock("@/components/MermaidPreview", () => ({ MermaidPreview: () => null }));

afterEach(cleanup);

const palette = BRAND_PALETTES[0];

function openApply(inputCode: string, onShowToast = vi.fn()) {
  render(
    <ApplyTab
      selectedPalette={palette}
      selectedPaletteId={palette.id}
      onSelectPalette={vi.fn()}
      customColors={{}}
      onColorChange={vi.fn()}
      onResetPalette={vi.fn()}
      hasCustomizations={false}
      inputCode={inputCode}
      onInputChange={vi.fn()}
      includeMetaComments={false}
      includeBadge={false}
      effectiveThemeName={palette.name}
      onSwitchTab={vi.fn()}
      onExtractTheme={() => null}
      userPalettes={[]}
      onShowToast={onShowToast}
      recentPaletteIds={[]}
      look="classic"
      onLookChange={vi.fn()}
      fontSize=""
      onFontSizeChange={vi.fn()}
      typography={DEFAULT_TYPOGRAPHY}
      rendererTarget=""
      onRendererTargetChange={vi.fn()}
      lastExampleType={{}}
      onRecordExampleType={vi.fn()}
      previewMode="original"
      onPreviewModeChange={vi.fn()}
      hintResetToken={0}
      onResetSyntaxHints={vi.fn()}
    />
  );
}

describe("Apply with a diagram for the BPMN plugin", () => {
  it.each(["process-map", "bpmn-beta"])("names the plugin for %s", (word) => {
    openApply(`${word}\n  start s "Go"`);
    expect(
      screen.getAllByText(new RegExp(`This ${word} diagram needs the BPMN for Mermaid plugin`))
        .length
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/Could not detect diagram type/)).toBeNull();
  });

  it.each([
    ["in a Markdown fence", '```mermaid\nprocess-map\n  start s "Go"\n```'],
    ["with a step named like a family", 'process-map\ntask info "Inform"\ninfo --> e'],
    ["after front matter", '---\ntitle: Go\n---\nprocess-map\n  start s "Go"'],
  ])("names the plugin %s", (_, code) => {
    openApply(code);
    expect(screen.getAllByText(/needs the BPMN for Mermaid plugin/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Could not detect diagram type/)).toBeNull();
  });

  it("keeps the warning about settings that could not be read", () => {
    const code = '%%{init: {"theme": }}%%\nprocess-map\n  start s "Go"';
    expect(detectDiagram(code).warnings).toHaveLength(2);
    openApply(code);
    expect(screen.getAllByText(/settings that could not be read/).length).toBeGreaterThan(0);
  });

  it("names the plugin when the image download of a fenced diagram fails", async () => {
    const onShowToast = vi.fn();
    openApply('```mermaid\nprocess-map\n  start s "Go"\n```', onShowToast);
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    fireEvent.click(screen.getByText(".svg").closest("button")!);
    await waitFor(() =>
      expect(onShowToast).toHaveBeenCalledWith(
        expect.stringMatching(/^Download failed: .*needs the BPMN for Mermaid plugin/)
      )
    );
  });

  it("keeps the general warning for text that is not a diagram", () => {
    openApply("not a diagram");
    expect(screen.getAllByText(/Could not detect diagram type/).length).toBeGreaterThan(0);
  });
});
