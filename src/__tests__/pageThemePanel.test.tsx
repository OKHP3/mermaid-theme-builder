// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageThemePanel } from "@/components/PageThemePanel";
import { BUILTIN_PALETTES } from "@/lib/palettes";

const [light, night] = BUILTIN_PALETTES;

afterEach(cleanup);

describe("PageThemePanel", () => {
  it("offers other themes for dark mode and copies both into the stylesheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const onShowToast = vi.fn();
    render(
      <PageThemePanel
        palette={light}
        themeName={light.name}
        themes={BUILTIN_PALETTES}
        savedThemes={[{ id: "slot-1", name: "My Night", colors: night.colors }]}
        customColors={{}}
        onShowToast={onShowToast}
      />
    );
    const select = screen.getByLabelText<HTMLSelectElement>("Dark mode theme");
    const options = [...select.options].map((option) => option.text);
    expect(options).toContain("My Night");
    expect(options).not.toContain(light.name);

    fireEvent.change(select, { target: { value: night.id } });
    fireEvent.click(screen.getByRole("button", { name: "Copy CSS" }));
    await waitFor(() => expect(onShowToast).toHaveBeenCalledWith("Copied the page theme CSS."));
    expect(writeText.mock.calls[0][0]).toContain(`Dark mode: ${night.name}`);

    // One drawing, shown twice with separate ids and only the variables changed.
    await waitFor(() => expect(document.querySelectorAll("figure svg")).toHaveLength(2), {
      timeout: 10_000,
    });
    const ids = [...document.querySelectorAll("figure [id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getByTestId("page-theme-dark").getAttribute("style")).toContain(
      night.colors[0].value
    );
  });
});
