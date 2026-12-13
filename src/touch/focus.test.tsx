import { act, cleanup, render } from "@testing-library/react";
import { useRef, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { focusPageStart, holdsFocus, pageStartOf, restoreFocus, useStackFocus } from "./focus";

afterEach(() => cleanup());

function page(title: string, extra?: ReactNode) {
  return (
    <div data-slot="stack-page">
      <h1 data-slot="large-title">{title}</h1>
      {extra}
    </div>
  );
}

function Stack({
  initial,
  render: draw,
}: {
  initial: string[];
  render: (key: string) => ReactNode;
}) {
  const [keys, setKeys] = useState(initial);
  const root = useRef<HTMLDivElement>(null);
  const pages = useRef(new Map<string, HTMLElement>());
  useStackFocus(root, keys, (key) => pages.current.get(key));
  const top = keys[keys.length - 1];
  return (
    <div>
      <button type="button" data-testid="outside">
        Outside
      </button>
      <div ref={root}>
        {keys.map((key) => (
          <div
            key={key}
            data-key={key}
            inert={key !== top}
            ref={(element) => {
              if (element) pages.current.set(key, element);
              else pages.current.delete(key);
            }}
          >
            {draw(key)}
          </div>
        ))}
      </div>
      <span hidden data-testid="push-b" onClick={() => setKeys([...keys, "b"])} />
      <span hidden data-testid="push-c" onClick={() => setKeys([...keys, "c"])} />
      <span hidden data-testid="pop" onClick={() => setKeys(keys.slice(0, -1))} />
      <span hidden data-testid="reset" onClick={() => setKeys(["z"])} />
      <span hidden data-testid="replace" onClick={() => setKeys([...keys.slice(0, -1), "r"])} />
    </div>
  );
}

function press(testId: string) {
  act(() => {
    (document.querySelector(`[data-testid="${testId}"]`) as HTMLElement).click();
  });
}

function pageOf(key: string) {
  return document.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
}

describe("pageStartOf and focusPageStart", () => {
  it("finds the large title, else the first heading, else the scroller, else the page", () => {
    const { container } = render(
      <div>
        <div data-testid="a">{page("Spaces")}</div>
        <div data-testid="b">
          <div data-slot="stack-page">
            <h1>Plain</h1>
          </div>
        </div>
        <div data-testid="c">
          <div data-slot="stack-page">Nothing</div>
        </div>
        <div data-testid="d">Bare</div>
      </div>,
    );
    const at = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    expect(pageStartOf(at("a"))?.textContent).toBe("Spaces");
    expect(pageStartOf(at("b"))?.textContent).toBe("Plain");
    expect(pageStartOf(at("c"))?.getAttribute("data-slot")).toBe("stack-page");
    expect(pageStartOf(at("d"))).toBe(at("d"));
    expect(pageStartOf(null)).toBeNull();
  });

  it("focuses the title by script only, so it never joins the Tab order", () => {
    const { container } = render(page("Spaces"));
    const title = container.querySelector("h1")!;
    expect(focusPageStart(container)).toBe(true);
    expect(document.activeElement).toBe(title);
    expect(title.tabIndex).toBe(-1);
  });

  it("leaves a focusable start's own tab index alone", () => {
    const { container } = render(
      <div>
        <h1 tabIndex={0}>Spaces</h1>
      </div>,
    );
    focusPageStart(container);
    expect(container.querySelector("h1")!.tabIndex).toBe(0);
  });

  it("refuses a page that is inert", () => {
    const { container } = render(<div inert>{page("Hidden")}</div>);
    expect(focusPageStart(container.firstElementChild as HTMLElement)).toBe(false);
  });
});

describe("restoreFocus", () => {
  it("returns focus to an element still on its page", () => {
    const { getByText, container } = render(
      <div>
        <button type="button">Row</button>
      </div>,
    );
    expect(restoreFocus(getByText("Row"), container)).toBe(true);
    expect(document.activeElement).toBe(getByText("Row"));
  });

  it("refuses an element that left, sits elsewhere, is inert or disabled", () => {
    const { getByText, container } = render(
      <div>
        <div data-testid="here" />
        <button type="button">Elsewhere</button>
        <div inert>
          <button type="button">Inert</button>
        </div>
        <button type="button" disabled>
          Off
        </button>
      </div>,
    );
    const gone = document.createElement("button");
    const here = container.querySelector<HTMLElement>('[data-testid="here"]')!;
    expect(restoreFocus(gone)).toBe(false);
    expect(restoreFocus(getByText("Elsewhere"), here)).toBe(false);
    expect(restoreFocus(getByText("Inert"))).toBe(false);
    expect(restoreFocus(getByText("Off"))).toBe(false);
    expect(restoreFocus(null)).toBe(false);
  });
});

describe("holdsFocus", () => {
  it("holds focus while it is inside or on nothing", () => {
    const { getByText, container } = render(
      <div>
        <div data-testid="root">
          <button type="button">In</button>
        </div>
        <button type="button">Out</button>
      </div>,
    );
    const root = container.querySelector<HTMLElement>('[data-testid="root"]')!;
    (document.activeElement as HTMLElement | null)?.blur();
    expect(holdsFocus(root)).toBe(true);
    getByText("In").focus();
    expect(holdsFocus(root)).toBe(true);
    getByText("Out").focus();
    expect(holdsFocus(root)).toBe(false);
    expect(holdsFocus(null)).toBe(false);
  });
});

describe("useStackFocus", () => {
  const draw = (key: string) =>
    page(
      `Page ${key}`,
      <button type="button" data-testid={`row-${key}`}>
        Row {key}
      </button>,
    );

  it("moves nothing on the first render", () => {
    render(<Stack initial={["a"]} render={draw} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("focuses the pushed page's title and returns to the row that pushed it on pop", () => {
    render(<Stack initial={["a"]} render={draw} />);
    const row = document.querySelector<HTMLElement>('[data-testid="row-a"]')!;
    row.focus();
    press("push-b");
    expect(document.activeElement).toBe(pageOf("b").querySelector("h1"));
    press("pop");
    expect(document.activeElement).toBe(row);
  });

  it("returns through several pushes, each page to its own row", () => {
    render(<Stack initial={["a"]} render={draw} />);
    const rowA = document.querySelector<HTMLElement>('[data-testid="row-a"]')!;
    rowA.focus();
    press("push-b");
    const rowB = pageOf("b").querySelector<HTMLElement>('[data-testid="row-b"]')!;
    rowB.focus();
    press("push-c");
    expect(document.activeElement).toBe(pageOf("c").querySelector("h1"));
    press("pop");
    expect(document.activeElement).toBe(rowB);
    press("pop");
    expect(document.activeElement).toBe(rowA);
  });

  it("falls back to the page's title when the row that pushed is gone", () => {
    function Page({ keyName }: { keyName: string }) {
      return page(`Page ${keyName}`);
    }
    render(<Stack initial={["a"]} render={(key) => <Page keyName={key} />} />);
    (pageOf("a").querySelector("h1") as HTMLElement).tabIndex = -1;
    (pageOf("a").querySelector("h1") as HTMLElement).focus();
    press("push-b");
    pageOf("a").querySelector("h1")!.remove();
    press("pop");
    expect(document.activeElement?.getAttribute("data-slot")).toBe("stack-page");
  });

  it("focuses the new top's title after a reset or a replace", () => {
    render(<Stack initial={["a", "b"]} render={draw} />);
    pageOf("b").querySelector<HTMLElement>('[data-testid="row-b"]')!.focus();
    press("replace");
    expect(document.activeElement).toBe(pageOf("r").querySelector("h1"));
    press("reset");
    expect(document.activeElement).toBe(pageOf("z").querySelector("h1"));
  });

  it("never takes focus from something outside the stack", () => {
    render(<Stack initial={["a"]} render={draw} />);
    const outside = document.querySelector<HTMLElement>('[data-testid="outside"]')!;
    outside.focus();
    press("push-b");
    expect(document.activeElement).toBe(outside);
    press("pop");
    expect(document.activeElement).toBe(outside);
  });
});
