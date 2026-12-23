import { describe, expect, it } from "vitest";
import { DIAGRAM_CAPABILITIES } from "@/data/mermaid-capabilities";
import { CROSS_DIAGRAM_SAMPLES, previewCompatibility } from "@/lib/cross-diagram-preview";
import { detectDiagram } from "@/lib/detector";
import { queuePreviewRender } from "@/lib/preview-render-queue";

describe("cross-diagram previews", () => {
  it("has one sample for every diagram type that a theme can style", () => {
    const sampled = CROSS_DIAGRAM_SAMPLES.map(({ capability }) => capability.id);
    const themeable = DIAGRAM_CAPABILITIES.map(({ id }) => id).filter((id) => id !== "info");
    expect(sampled).toEqual(themeable);
    for (const { entry, capability } of CROSS_DIAGRAM_SAMPLES) {
      expect(detectDiagram(entry.content).family).toBe(capability.id);
    }
  });

  it("separates local coverage from destination limits and unknown destinations", () => {
    const sample = CROSS_DIAGRAM_SAMPLES[0];
    expect(previewCompatibility(sample.capability, "github", "handDrawn")).toMatchObject({
      destination: "GitHub",
      look: "None",
      externalValidation: "External renderer not validated",
    });
    expect(previewCompatibility(sample.capability, "missing", "classic").destination).toBe(
      "Choose a destination in Apply"
    );
  });

  it("serializes rendering and recovers after failure", async () => {
    const order: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const first = queuePreviewRender(async () => {
      order.push("first");
      await gate;
      order.push("done");
      throw new Error("Synthetic render failure");
    });
    const failure = expect(first).rejects.toThrow("Synthetic render failure");
    const second = queuePreviewRender(async () => {
      order.push("second");
    });
    await Promise.resolve();
    expect(order).toEqual(["first"]);
    release();
    await failure;
    await second;
    expect(order).toEqual(["first", "done", "second"]);
  });
});
