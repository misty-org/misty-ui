import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TextCaret } from "./TextCaret";

let frames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;
let focused = true;
let animations: Animation[] = [];

class FakeKeyframeEffect {
  constructor(
    public target: Element | null,
    private end: number,
  ) {}
  getComputedTiming() {
    return { endTime: this.end };
  }
}

function flush(times = 1) {
  for (let i = 0; i < times; i += 1) {
    const due = [...frames.values()];
    frames = new Map();
    act(() => {
      for (const callback of due) callback(0);
    });
  }
}

const caret = () => document.querySelector<HTMLSpanElement>('span[aria-hidden="true"].layer-caret')!;
const shown = () => caret().style.display !== "none";
const position = () => caret().style.transform;

const rectFor = (element: Element): DOMRect => {
  if (element instanceof HTMLElement && element.dataset.rect) {
    const [x, y, w, h] = element.dataset.rect.split(",").map(Number);
    return new DOMRect(x, y, w, h);
  }
  return new DOMRect(0, 0, 1000, 700);
};

beforeEach(() => {
  frames = new Map();
  focused = true;
  animations = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    frames.delete(id);
  });
  vi.stubGlobal("KeyframeEffect", FakeKeyframeEffect);
  vi.spyOn(document, "hasFocus").mockImplementation(() => focused);
  Object.defineProperty(document, "getAnimations", { configurable: true, value: () => animations });
  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    value: () => [{ currentTime: 5 }],
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return rectFor(this);
  });
  vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
    const before = this.previousSibling?.textContent ?? "";
    return [new DOMRect(before.length * 8, 0, 8, 16)] as unknown as DOMRectList;
  });
  Object.defineProperty(Range.prototype, "getClientRects", {
    configurable: true,
    value(this: Range) {
      const node = this.startContainer;
      if (node instanceof Text && node.parentElement?.dataset.collapsed === "rect") {
        return [new DOMRect(40 + this.startOffset * 8, 120, 0, 18)];
      }
      if (node instanceof Text && node.parentElement?.dataset.collapsed === "chars" && !this.collapsed) {
        return [new DOMRect(40 + this.startOffset * 8, 120, 8, 18)];
      }
      return [];
    },
  });
  for (const [name, size] of [
    ["clientWidth", 0],
    ["clientHeight", 1],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        if (!this.dataset.rect) return 0;
        return Number(this.dataset.rect.split(",")[size + 2]);
      },
    });
  }
  Object.defineProperty(HTMLElement.prototype, "isContentEditable", {
    configurable: true,
    get(this: HTMLElement) {
      return this.closest('[contenteditable="true"]') !== null;
    },
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  for (const name of ["clientWidth", "clientHeight", "isContentEditable"]) {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
  }
  delete (Element.prototype as unknown as Record<string, unknown>).getAnimations;
  delete (Range.prototype as unknown as Record<string, unknown>).getClientRects;
  delete (document as unknown as Record<string, unknown>).getAnimations;
  document.body.innerHTML = "";
});

function field(more: Record<string, string> = {}) {
  return (
    <input
      aria-label="Name"
      data-rect="100,50,200,30"
      defaultValue="hello"
      style={{ caretColor: "red" }}
      {...more}
    />
  );
}

describe("TextCaret", () => {
  it("draws nothing while no text has focus", () => {
    render(<TextCaret />);
    flush();
    expect(shown()).toBe(false);
    expect(document.documentElement.hasAttribute("data-misty-caret")).toBe(false);
  });

  it("stands in for a focused field's caret at the selection, in its caret color", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field()}
      </>,
    );
    const input = getByLabelText("Name") as HTMLInputElement;
    act(() => input.focus());
    input.setSelectionRange(2, 2);
    flush(2);
    expect(document.documentElement.hasAttribute("data-misty-caret")).toBe(true);
    expect(shown()).toBe(true);
    expect(position()).toBe("translate(116px, 57px)");
    expect(caret().style.height).toBe("16px");
    expect(caret().style.backgroundColor).toBe("rgb(255, 0, 0)");
    input.setSelectionRange(4, 4);
    fireEvent.keyUp(input, { key: "ArrowRight" });
    flush();
    expect(position()).toBe("translate(132px, 57px)");
  });

  it("hides while text is selected and comes back when the selection collapses", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field()}
      </>,
    );
    const input = getByLabelText("Name") as HTMLInputElement;
    act(() => input.focus());
    input.setSelectionRange(0, 3);
    fireEvent.select(input);
    flush(2);
    expect(shown()).toBe(false);
    input.setSelectionRange(1, 1);
    fireEvent.select(input);
    flush();
    expect(shown()).toBe(true);
  });

  it("hides while the window has no focus", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field()}
      </>,
    );
    act(() => getByLabelText("Name").focus());
    flush(2);
    expect(shown()).toBe(true);
    focused = false;
    fireEvent.blur(window);
    flush();
    expect(shown()).toBe(false);
    focused = true;
    fireEvent.focus(window);
    flush();
    expect(shown()).toBe(true);
  });

  it("lets go of the field when focus leaves it", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field()}
      </>,
    );
    const input = getByLabelText("Name");
    act(() => input.focus());
    flush(2);
    act(() => input.blur());
    flush();
    expect(shown()).toBe(false);
    expect(document.documentElement.hasAttribute("data-misty-caret")).toBe(false);
  });

  it("measures the field again when it is focused anew", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field()}
      </>,
    );
    const input = getByLabelText("Name");
    act(() => input.focus());
    flush(2);
    fireEvent.focusIn(input);
    flush();
    expect(shown()).toBe(true);
  });

  it("keeps the caret of fields it can't place or that hide their own", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        <input aria-label="Email" type="email" style={{ caretColor: "red" }} />
        <input aria-label="Password" type="password" style={{ caretColor: "red" }} />
        <input aria-label="Clear" style={{ caretColor: "transparent" }} />
        <input aria-label="Hidden" style={{ caretColor: "red", opacity: 0 }} />
        <input aria-label="Read only" readOnly style={{ caretColor: "red" }} />
        <div className="cm-editor">
          <input aria-label="Code" style={{ caretColor: "red" }} />
        </div>
        <button type="button">Plain</button>
      </>,
    );
    for (const name of ["Email", "Password", "Clear", "Hidden", "Read only", "Code"]) {
      act(() => getByLabelText(name).focus());
      flush(2);
      expect(document.documentElement.hasAttribute("data-misty-caret")).toBe(false);
    }
    act(() => (document.querySelector("button") as HTMLButtonElement).focus());
    flush();
    expect(shown()).toBe(false);
  });

  it("hides a caret scrolled out of its field", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field({ defaultValue: "a".repeat(40) })}
      </>,
    );
    const input = getByLabelText("Name") as HTMLInputElement;
    act(() => input.focus());
    input.setSelectionRange(39, 39);
    fireEvent.input(input);
    flush(2);
    expect(shown()).toBe(false);
  });

  it("places the caret in a textarea by its line and its scroll", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        <textarea aria-label="Notes" data-rect="10,20,300,100" defaultValue="abc" style={{ caretColor: "blue" }} />
      </>,
    );
    const area = getByLabelText("Notes") as HTMLTextAreaElement;
    act(() => area.focus());
    area.setSelectionRange(1, 1);
    fireEvent.keyDown(area, { key: "ArrowLeft" });
    flush(2);
    expect(position()).toBe("translate(18px, 20px)");
  });

  it("measures with the field's style as it is now, such as an address centered until it has focus", () => {
    const { getByLabelText } = render(
      <>
        <TextCaret />
        {field({ style: { caretColor: "red", textAlign: "center" } } as unknown as Record<string, string>)}
      </>,
    );
    const input = getByLabelText("Name") as HTMLInputElement;
    act(() => input.focus());
    input.style.textAlign = "left";
    input.setSelectionRange(5, 5);
    fireEvent.input(input);
    flush(2);
    const mirror = [...document.body.querySelectorAll<HTMLDivElement>('div[aria-hidden="true"]')].find(
      (element) => element.style.position === "fixed",
    );
    expect(mirror?.style.textAlign).toBe("left");
  });

  it("steps aside while something around the field scrolls and comes back once it stops", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { getByLabelText, getByTestId } = render(
      <>
        <TextCaret />
        <div data-testid="scroller">{field()}</div>
        <div data-testid="elsewhere" />
      </>,
    );
    const input = getByLabelText("Name");
    act(() => input.focus());
    flush(2);
    expect(shown()).toBe(true);
    fireEvent.scroll(getByTestId("elsewhere"));
    expect(shown()).toBe(true);
    fireEvent.scroll(input);
    flush();
    expect(shown()).toBe(true);
    fireEvent.scroll(getByTestId("scroller"));
    expect(shown()).toBe(false);
    fireEvent.scroll(document);
    act(() => {
      vi.advanceTimersByTime(120);
    });
    flush();
    expect(shown()).toBe(true);
  });

  it("follows the field while something around it animates, until that ends", () => {
    const { getByLabelText, getByTestId } = render(
      <>
        <TextCaret />
        <div data-testid="dialog">{field()}</div>
        <div data-testid="aside" />
      </>,
    );
    const input = getByLabelText("Name");
    act(() => input.focus());
    flush(2);
    const dialog = getByTestId("dialog");
    animations = [
      { playState: "running", effect: new FakeKeyframeEffect(dialog, 200) },
      { playState: "finished", effect: new FakeKeyframeEffect(dialog, 200) },
      { playState: "running", effect: new FakeKeyframeEffect(dialog, Infinity) },
      { playState: "running", effect: null },
    ] as unknown as Animation[];
    fireEvent.animationStart(dialog);
    flush();
    expect(frames.size).toBeGreaterThan(0);
    dialog.dataset.rect = "";
    input.dataset.rect = "120,60,200,30";
    flush();
    expect(position()).toBe("translate(160px, 67px)");
    animations = [];
    flush(2);
    expect(frames.size).toBe(0);
    fireEvent.animationStart(getByTestId("aside"));
    expect(frames.size).toBe(0);
  });

  it("places the caret in editable text from the selection", () => {
    const { getByTestId } = render(
      <>
        <TextCaret />
        <div contentEditable suppressContentEditableWarning data-testid="note" data-collapsed="rect" style={{ caretColor: "red" }}>
          note
        </div>
      </>,
    );
    const note = getByTestId("note");
    act(() => note.focus());
    const text = note.firstChild as Text;
    document.getSelection()!.collapse(text, 2);
    fireEvent(document, new Event("selectionchange"));
    flush(2);
    expect(shown()).toBe(true);
    expect(position()).toBe("translate(56px, 120px)");
  });

  it("falls back to a letter's box, then the block, in editable text", () => {
    const { getByTestId } = render(
      <>
        <TextCaret />
        <div contentEditable suppressContentEditableWarning data-testid="note" data-collapsed="chars" style={{ caretColor: "red", fontSize: "10px", lineHeight: "20px" }}>
          note
        </div>
      </>,
    );
    const note = getByTestId("note");
    act(() => note.focus());
    const text = note.firstChild as Text;
    document.getSelection()!.collapse(text, 1);
    fireEvent.keyUp(note);
    flush(2);
    expect(position()).toBe("translate(48px, 120px)");
    document.getSelection()!.collapse(text, 4);
    fireEvent.keyUp(note);
    flush();
    expect(position()).toBe("translate(72px, 120px)");
    note.dataset.collapsed = "";
    document.getSelection()!.collapse(note, 0);
    fireEvent.keyUp(note);
    flush();
    expect(position()).toBe("translate(0px, 4px)");
    expect(caret().style.height).toBe("12px");
  });

  it("places the caret beside a line break in editable text", () => {
    const { getByTestId } = render(
      <>
        <TextCaret />
        <div contentEditable suppressContentEditableWarning data-testid="note" style={{ caretColor: "red", fontSize: "10px" }}>
          <br data-rect="30,40,0,10" />
        </div>
      </>,
    );
    const note = getByTestId("note");
    act(() => note.focus());
    document.getSelection()!.collapse(note, 0);
    fireEvent.pointerUp(note);
    flush(2);
    expect(shown()).toBe(true);
  });

  it("hides in editable text while a range is selected or the selection is elsewhere", () => {
    const { getByTestId } = render(
      <>
        <TextCaret />
        <div contentEditable suppressContentEditableWarning data-testid="note" data-collapsed="rect" style={{ caretColor: "red" }}>
          note
        </div>
        <p data-testid="other">other</p>
      </>,
    );
    const note = getByTestId("note");
    act(() => note.focus());
    document.getSelection()!.setBaseAndExtent(note.firstChild!, 0, note.firstChild!, 3);
    fireEvent.keyUp(note);
    flush(2);
    expect(shown()).toBe(false);
    document.getSelection()!.collapse(getByTestId("other").firstChild!, 1);
    fireEvent.keyUp(note);
    flush();
    expect(shown()).toBe(false);
  });

  it("stops listening once unmounted", () => {
    const { getByLabelText, unmount } = render(
      <>
        <TextCaret />
        {field()}
      </>,
    );
    act(() => getByLabelText("Name").focus());
    flush(2);
    unmount();
    expect(document.documentElement.hasAttribute("data-misty-caret")).toBe(false);
    expect(frames.size).toBe(0);
  });
});
