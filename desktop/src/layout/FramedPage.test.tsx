import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FramedPage, type FramedPageColumn } from "./FramedPage";

let room = 0;

beforeEach(() => {
  localStorage.clear();
  room = 0;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const width = this.dataset.slot === "framed-page-body" ? room : 0;
    return new DOMRect(0, 0, width, 600);
  });
});

afterEach(cleanup);

const start = (more: Partial<FramedPageColumn> = {}): FramedPageColumn => ({
  id: "rail",
  content: <nav aria-label="Rail">rail</nav>,
  label: "Resize the rail",
  width: 240,
  ...more,
});

const end = (more: Partial<FramedPageColumn> = {}): FramedPageColumn => ({
  id: "members",
  content: <aside aria-label="Members">members</aside>,
  label: "Resize the members",
  width: 240,
  ...more,
});

const seam = (name: string) => screen.getByRole("separator", { name });
const width = (name: string) => Number(seam(name).getAttribute("aria-valuenow"));

function pointer(element: EventTarget, type: string, x: number, more: Record<string, unknown> = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0, ...more });
  Object.defineProperties(event, { pointerId: { value: 1 } });
  act(() => {
    element.dispatchEvent(event);
  });
}

beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = vi.fn();
});

describe("FramedPage", () => {
  it("lays out toolbar rows, the work's header, columns and footer", () => {
    render(
      <FramedPage
        toolbar={[<div key="a">Top row</div>, null, <div key="b">Tools row</div>]}
        header={<div>Work header</div>}
        footer={<div>Foot</div>}
        start={start({ header: <div>Rail header</div> })}
        end={end({ header: <div>Members header</div> })}
      >
        <p>The work</p>
      </FramedPage>,
    );
    for (const text of ["Top row", "Tools row", "Work header", "Foot", "Rail header", "Members header", "The work"]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(document.querySelectorAll('[data-slot="framed-page-toolbar"]')).toHaveLength(2);
    expect(width("Resize the rail")).toBe(240);
    expect(width("Resize the members")).toBe(240);
  });

  it("can leave the last toolbar row open to the work while keeping the line between rows", () => {
    const { container } = render(
      <FramedPage toolbar={["Tabs", "Search"]} toolbarLine={false}>
        Work
      </FramedPage>,
    );
    const rows = container.querySelectorAll('[data-slot="framed-page-toolbar"]');
    expect(rows[0].nextElementSibling?.getAttribute("data-orientation")).toBe("horizontal");
    expect(rows[1].nextElementSibling?.getAttribute("data-slot")).toBe("framed-page-body");
  });

  it("takes a single toolbar row", () => {
    render(
      <FramedPage toolbar={<div>Only row</div>}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(document.querySelectorAll('[data-slot="framed-page-toolbar"]')).toHaveLength(1);
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("clamps a column's width to its bounds", () => {
    render(
      <FramedPage start={start({ width: 900, minWidth: 200, maxWidth: 400 })}>
        <p>Work</p>
      </FramedPage>,
    );
    const handle = seam("Resize the rail");
    expect(width("Resize the rail")).toBe(400);
    expect(handle.getAttribute("aria-valuemin")).toBe("200");
    expect(handle.getAttribute("aria-valuemax")).toBe("400");
  });

  it("sizes a column with the arrow keys, Home and End, and remembers it", () => {
    const { unmount } = render(
      <FramedPage autoSaveId="page" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    const handle = seam("Resize the rail");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(width("Resize the rail")).toBe(256);
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(width("Resize the rail")).toBe(224);
    fireEvent.keyDown(handle, { key: "Home" });
    expect(width("Resize the rail")).toBe(180);
    fireEvent.keyDown(handle, { key: "End" });
    expect(width("Resize the rail")).toBe(600);
    fireEvent.keyDown(handle, { key: "Tab" });
    expect(width("Resize the rail")).toBe(600);
    unmount();
    render(
      <FramedPage autoSaveId="page" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(600);
  });

  it("moves an end column's seam the other way", () => {
    render(
      <FramedPage end={end()}>
        <p>Work</p>
      </FramedPage>,
    );
    fireEvent.keyDown(seam("Resize the members"), { key: "ArrowLeft" });
    expect(width("Resize the members")).toBe(256);
    fireEvent.keyDown(seam("Resize the members"), { key: "ArrowRight" });
    expect(width("Resize the members")).toBe(240);
  });

  it("puts a column back to its width on a double-click", () => {
    render(
      <FramedPage autoSaveId="reset" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    fireEvent.keyDown(seam("Resize the rail"), { key: "End" });
    fireEvent.doubleClick(seam("Resize the rail"));
    expect(width("Resize the rail")).toBe(240);
  });

  it("sizes a column by dragging its seam and saves it when let go", () => {
    const { unmount } = render(
      <FramedPage autoSaveId="drag" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    const handle = seam("Resize the rail");
    pointer(handle, "pointerdown", 100);
    expect(handle.hasAttribute("data-dragging")).toBe(true);
    expect(HTMLElement.prototype.setPointerCapture).toHaveBeenCalledWith(1);
    pointer(handle, "pointermove", 100);
    pointer(handle, "pointermove", 160);
    expect(width("Resize the rail")).toBe(300);
    pointer(handle, "pointermove", 5000);
    expect(width("Resize the rail")).toBe(600);
    pointer(handle, "pointermove", 130);
    pointer(handle, "pointerup", 130);
    pointer(handle, "pointercancel", 130);
    expect(handle.hasAttribute("data-dragging")).toBe(false);
    expect(width("Resize the rail")).toBe(270);
    unmount();
    render(
      <FramedPage autoSaveId="drag" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(270);
  });

  it("drags an end column's seam leftward to widen it", () => {
    render(
      <FramedPage end={end()}>
        <p>Work</p>
      </FramedPage>,
    );
    const handle = seam("Resize the members");
    pointer(handle, "pointerdown", 500);
    pointer(handle, "pointermove", 460);
    pointer(handle, "lostpointercapture", 460);
    expect(width("Resize the members")).toBe(280);
  });

  it("ignores presses that aren't the primary button and saves nothing for a still press", () => {
    render(
      <FramedPage autoSaveId="still" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    const handle = seam("Resize the rail");
    pointer(handle, "pointerdown", 100, { button: 2 });
    expect(handle.hasAttribute("data-dragging")).toBe(false);
    pointer(handle, "pointerdown", 100);
    pointer(handle, "pointerup", 100);
    expect(localStorage.getItem("misty-ui:framed-page")).toBeNull();
  });

  it("ignores a stored width that isn't a positive number", () => {
    localStorage.setItem("misty-ui:framed-page", JSON.stringify({ "bad/rail": -4 }));
    render(
      <FramedPage autoSaveId="bad" start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(240);
  });

  it("shrinks both columns to leave the work its least width", () => {
    room = 1000;
    render(
      <FramedPage start={start({ width: 400 })} end={end({ width: 400 })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(400);
    expect(width("Resize the members")).toBe(238);
    expect(seam("Resize the rail").getAttribute("aria-valuemax")).toBe("400");
  });

  it("hides the end column before the start one when both can't fit", () => {
    room = 700;
    render(
      <FramedPage start={start()} end={end()}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.queryByRole("separator", { name: "Resize the members" })).toBeNull();
    expect(screen.getByLabelText("Members").closest('[data-slot="framed-page-column"]')!.className).toContain("hidden");
    expect(width("Resize the rail")).toBe(240);
  });

  it("hides the start column once even it can't fit, unless it is kept", () => {
    room = 500;
    const { rerender } = render(
      <FramedPage start={start()}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.queryByRole("separator")).toBeNull();
    rerender(
      <FramedPage start={start({ keep: true })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(180);
  });

  it("narrows a lone start column to the room left", () => {
    room = 600;
    render(
      <FramedPage start={start({ width: 400 })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(239);
  });

  it("narrows a lone end column to the room left", () => {
    room = 600;
    render(
      <FramedPage end={end({ width: 400 })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the members")).toBe(239);
  });

  it("hides a lone end column when there's no room for it", () => {
    room = 400;
    render(
      <FramedPage end={end()}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("lets an expanded end column cover the work", () => {
    room = 1000;
    render(
      <FramedPage start={start()} end={end({ expanded: true })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.getByText("Work").closest('[data-slot="framed-page-work"]')!.className).toContain("hidden");
    expect(screen.queryByRole("separator", { name: "Resize the members" })).toBeNull();
    expect(screen.getByLabelText("Members").closest('[data-slot="framed-page-column"]')!.hasAttribute("data-expanded")).toBe(true);
    expect(width("Resize the rail")).toBe(240);
  });

  it("covers the work with a cover column that can't fit beside it", () => {
    room = 600;
    render(
      <FramedPage start={start()} end={end({ narrow: "cover" })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.getByText("Work").closest('[data-slot="framed-page-work"]')!.className).toContain("hidden");
    expect(width("Resize the rail")).toBe(240);
  });

  it("covers the work with a lone cover column", () => {
    room = 400;
    render(
      <FramedPage end={end({ narrow: "cover" })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.getByLabelText("Members").closest('[data-slot="framed-page-column"]')!.hasAttribute("data-expanded")).toBe(true);
  });

  it("hides or keeps the start column beside a covering end column", () => {
    room = 300;
    const { rerender } = render(
      <FramedPage start={start()} end={end({ expanded: true })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(screen.queryByRole("separator")).toBeNull();
    rerender(
      <FramedPage start={start({ keep: true })} end={end({ expanded: true })}>
        <p>Work</p>
      </FramedPage>,
    );
    expect(width("Resize the rail")).toBe(180);
  });
});
