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
  it("renders math equations, sanitized inline svg, clip rects, and screen-edge glow", () => {
    const { container } = render(
      <ScreenAnnotationLayer
        glow={{ active: true, waiting: false }}
        renderMath={(latex) => `<span class="katex-mock">${latex}</span>`}
        items={[
          {
            id: 10,
            kind: "math",
            x: 100,
            y: 120,
            latex: "E = mc^2",
            text: "Mass-energy",
            clipRect: { x: 40, y: 40, width: 800, height: 600 },
          },
          {
            id: 11,
            kind: "svg",
            x: 200,
            y: 220,
            width: 180,
            height: 120,
            svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>',
            text: "Unit circle",
          },
        ]}
      />,
    );

    expect(container.querySelector('[data-slot="buddy-edge-glow"]')).toBeTruthy();
    expect(container.querySelector('[data-annotation-kind="math"]')?.innerHTML).toContain(
      "katex-mock",
    );
    expect(container.querySelector('[data-annotation-kind="svg"] svg circle')).toBeTruthy();
    expect(container.textContent).toContain("Mass-energy");
    expect(container.textContent).toContain("Unit circle");
  });
  it("renders interactive Draw-to-Ask canvas, user strokes, and toolbar", () => {
    const { container } = render(
      <ScreenAnnotationLayer
        drawMode
        items={[]}
        userStrokes={[
          {
            id: "s1",
            color: "amber",
            points: [
              { x: 100, y: 120 },
              { x: 180, y: 160 },
              { x: 140, y: 220 },
            ],
          },
        ]}
        onUndoStroke={() => undefined}
        onClearStrokes={() => undefined}
        onSubmitDrawing={() => undefined}
        onExitDrawMode={() => undefined}
      />,
    );

    expect(container.querySelector('[data-slot="buddy-user-canvas"] path')).toBeTruthy();
    expect(container.querySelector('[data-slot="buddy-draw-toolbar"]')).toBeTruthy();
    expect(container.textContent).toContain("Ask Buddy");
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
