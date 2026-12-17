import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CompanionCursor } from "./CompanionCursor";
import { ScreenAnnotationLayer } from "./ScreenAnnotationLayer";

afterEach(cleanup);

describe("ScreenAnnotationLayer", () => {
  it("returns nothing when there are no annotations", () => {
    const { container } = render(<ScreenAnnotationLayer items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders all Freefall drawing shapes", () => {
    const { container } = render(
      <ScreenAnnotationLayer
        items={[
          { id: 1, kind: "label", x: 120, y: 180, text: "Mute button" },
          { id: 2, kind: "box", x: 200, y: 240, width: 160, height: 48, text: "Toolbar" },
          { id: 3, kind: "highlight", x: 220, y: 260, width: 120, height: 32, color: "amber" },
          { id: 4, kind: "circle", x: 300, y: 300, radius: 28, text: "Click here", color: "red" },
          { id: 5, kind: "ellipse", x: 350, y: 320, width: 90, height: 40 },
          { id: 6, kind: "line", x: 100, y: 100, toX: 250, toY: 220 },
          { id: 7, kind: "arrow", x: 110, y: 120, toX: 260, toY: 230, text: "Point" },
          { id: 8, kind: "step", x: 400, y: 150, step: 2, text: "Save settings" },
          { id: 9, kind: "card", x: 480, y: 200, text: "Click the blue Save button to confirm." },
        ]}
      />,
    );

    for (const kind of [
      "label",
      "box",
      "highlight",
      "circle",
      "ellipse",
      "line",
      "arrow",
      "step",
      "card",
    ]) {
      expect(container.querySelector(`[data-annotation-kind="${kind}"]`)).toBeTruthy();
    }
    expect(container.textContent).toContain("Mute button");
    expect(container.textContent).toContain("Save settings");
    expect(container.textContent).toContain("Click the blue Save button to confirm.");
  });
});

describe("CompanionCursor", () => {
  it("renders Freefall companion mood and action caption", () => {
    const { container } = render(
      <CompanionCursor mood="paused" caption="Paused — you took over" />,
    );
    expect(
      container.querySelector('[data-slot="companion-cursor"]')?.getAttribute("data-mood"),
    ).toBe("paused");
    expect(container.textContent).toContain("Paused — you took over");
  });
});
