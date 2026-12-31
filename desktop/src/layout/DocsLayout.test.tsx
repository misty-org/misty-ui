import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BookOpen } from "lucide-react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  DocsCard,
  DocsCrumb,
  DocsHeader,
  DocsHeading,
  DocsHero,
  DocsLayout,
  DocsNavGroup,
  DocsPager,
  DocsSearch,
  DocsSwitcher,
  DocsTitle,
  DocsToc,
  type DocsSearchItem,
} from "./DocsLayout";

afterEach(cleanup);
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});

const sections = [
  { id: "app", label: "App" },
  { id: "sdk", label: "SDK" },
];

const openMenu = (trigger: HTMLElement) => fireEvent.keyDown(trigger, { key: "Enter" });

describe("DocsLayout", () => {
  it("lays out the header, the pages, the article and its contents", () => {
    render(
      <DocsLayout
        header={<div>Header</div>}
        nav={<a href="#a">Intro page</a>}
        toc={<div>Contents</div>}
        navLabel="Getting started"
        page="intro"
      >
        <article>Article</article>
      </DocsLayout>,
    );
    expect(screen.getByText("Header")).toBeTruthy();
    expect(screen.getByRole("complementary", { name: "Pages" }).textContent).toBe("Intro page");
    expect(screen.getByRole("main").textContent).toBe("Article");
    expect(screen.getByText("Contents")).toBeTruthy();
  });

  it("opens the pages in a sheet on a narrow screen and closes it when the page changes", async () => {
    const { rerender } = render(
      <DocsLayout nav={<a href="#b">Second page</a>} navLabel="Getting started" page="one">
        <article>Article</article>
      </DocsLayout>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Getting started" }));
    const sheet = await screen.findByRole("dialog");
    expect(sheet.textContent).toContain("Second page");
    rerender(
      <DocsLayout nav={<a href="#b">Second page</a>} navLabel="Getting started" page="two">
        <article>Article</article>
      </DocsLayout>,
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("lays out the article alone or beside its contents", () => {
    const { rerender } = render(
      <DocsLayout>
        <article>Only</article>
      </DocsLayout>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
    rerender(
      <DocsLayout toc={<div>Toc</div>}>
        <article>Only</article>
      </DocsLayout>,
    );
    expect(screen.getByText("Toc")).toBeTruthy();
  });
});

describe("DocsNavGroup", () => {
  it("is just its rows without a title", () => {
    render(
      <DocsNavGroup>
        <a href="#o">Overview</a>
      </DocsNavGroup>,
    );
    expect(screen.getByRole("link", { name: "Overview" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("folds its pages open and shut", () => {
    render(
      <DocsNavGroup title="Guides">
        <a href="#g">First guide</a>
      </DocsNavGroup>,
    );
    const heading = screen.getByRole("button", { name: "Guides" });
    expect(heading.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link", { name: "First guide" })).toBeNull();
    fireEvent.click(heading);
    expect(heading.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "First guide" })).toBeTruthy();
    fireEvent.click(heading);
    expect(heading.getAttribute("aria-expanded")).toBe("false");
  });

  it("starts open by default and opens again when it comes to hold the open page", () => {
    const { rerender } = render(
      <DocsNavGroup title="Guides" defaultOpen>
        <a href="#g">First guide</a>
      </DocsNavGroup>,
    );
    const heading = screen.getByRole("button", { name: "Guides" });
    expect(heading.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(heading);
    expect(heading.getAttribute("aria-expanded")).toBe("false");
    rerender(
      <DocsNavGroup title="Guides" defaultOpen open>
        <a href="#g">First guide</a>
      </DocsNavGroup>,
    );
    expect(heading.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("DocsHeader", () => {
  it("leads home, opens the docs' front page and switches docs from its menu", async () => {
    const onName = vi.fn();
    const onSelect = vi.fn();
    render(
      <DocsHeader
        home={{ href: "https://example.com", label: "Misty" }}
        name="Docs"
        onName={onName}
        sections={sections}
        current="app"
        onSelect={onSelect}
      >
        <button type="button">Theme</button>
      </DocsHeader>,
    );
    expect(screen.getByRole("link", { name: "Misty home" }).getAttribute("href")).toBe("https://example.com");
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    expect(onName).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Theme" })).toBeTruthy();
    const switcher = screen.getByRole("button", { name: "Choose the docs" });
    expect(switcher.textContent).toContain("App");
    openMenu(switcher);
    const sdk = await screen.findByRole("menuitemradio", { name: "SDK" });
    expect(screen.getByRole("menuitemradio", { name: "App" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(sdk);
    expect(onSelect).toHaveBeenCalledWith("sdk");
  });

  it("goes without a home link when it has none", () => {
    render(<DocsHeader name="Docs" onName={vi.fn()} sections={sections} current={undefined} onSelect={vi.fn()} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("button", { name: "Choose the docs" }).textContent).toContain("Browse");
  });
});

describe("DocsSwitcher", () => {
  it("names its title when no docs are open, without a slash or at the control size", () => {
    render(
      <DocsSwitcher sections={sections} current="missing" onSelect={vi.fn()} title="Pick" slash={false} size="control" flush />,
    );
    const trigger = screen.getByRole("button", { name: "Choose the docs" });
    expect(trigger.textContent).toContain("Pick");
    expect(screen.queryByText("/")).toBeNull();
  });
});

describe("DocsCrumb", () => {
  it("is a link, or styles its child with asChild", () => {
    render(
      <>
        <DocsCrumb href="/a" flush>
          Plain
        </DocsCrumb>
        <DocsCrumb asChild>
          <a href="/b">Child</a>
        </DocsCrumb>
      </>,
    );
    expect(screen.getByRole("link", { name: "Plain" }).getAttribute("href")).toBe("/a");
    expect(screen.getByRole("link", { name: "Child" }).getAttribute("href")).toBe("/b");
  });
});

describe("article parts", () => {
  it("draws a title, headings, a hero and cards that open", () => {
    const onSelect = vi.fn();
    render(
      <>
        <DocsTitle title="Buttons" eyebrow="Controls" lead="Press them." />
        <DocsTitle title="Bare" />
        <DocsHeading id="usage">Usage</DocsHeading>
        <DocsHeading id="props" level={3}>
          Props
        </DocsHeading>
        <DocsHero title="Misty" lead="Docs" actions={<button type="button">Start</button>} aside={<pre>code</pre>} />
        <DocsHero title="Plain hero" lead="Lead" />
        <DocsCard icon={BookOpen} title="Guides" onSelect={onSelect}>
          Read them
        </DocsCard>
        <DocsCard title="No icon" onSelect={vi.fn()} />
      </>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Buttons" })).toBeTruthy();
    expect(screen.getByText("Controls")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Usage" }).id).toBe("usage");
    expect(screen.getByRole("heading", { level: 3, name: "Props" }).id).toBe("props");
    expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
    expect(screen.getByText("code")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Guides/ }));
    expect(onSelect).toHaveBeenCalledOnce();
  });
});

describe("DocsToc", () => {
  it("lists the sections, marks the one being read and scrolls to a picked one", () => {
    const onSelect = vi.fn();
    render(
      <DocsToc
        items={[
          { id: "a", text: "Alpha" },
          { id: "b", text: "Beta" },
        ]}
        active="a"
        onSelect={onSelect}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "On this page" });
    expect(nav).toBeTruthy();
    expect(screen.getByRole("button", { name: "Alpha" }).getAttribute("aria-current")).toBe("location");
    expect(screen.getByRole("button", { name: "Beta" }).hasAttribute("aria-current")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Beta" }));
    expect(onSelect).toHaveBeenCalledWith("b");
  });

  it("draws nothing with no sections", () => {
    const { container } = render(<DocsToc items={[]} active={undefined} onSelect={vi.fn()} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("DocsPager", () => {
  it("links to the pages either side", () => {
    const previous = vi.fn();
    const next = vi.fn();
    render(
      <DocsPager
        previous={{ label: "Install", onSelect: previous }}
        next={{ label: "Tokens", group: "Design", onSelect: next }}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Pages" });
    expect(nav.textContent).toContain("Previous");
    expect(nav.textContent).toContain("Design");
    fireEvent.click(screen.getByRole("button", { name: /Install/ }));
    fireEvent.click(screen.getByRole("button", { name: /Tokens/ }));
    expect(previous).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledOnce();
  });

  it("shows only the side it has, or nothing", () => {
    const { container, rerender } = render(<DocsPager />);
    expect(container.innerHTML).toBe("");
    rerender(<DocsPager next={{ label: "Last", onSelect: vi.fn() }} />);
    expect(screen.getByRole("navigation").textContent).toContain("Next");
  });
});

describe("DocsSearch", () => {
  const items: DocsSearchItem[] = [
    { id: "button", label: "Button", group: "Controls", detail: "Design" },
    { id: "input", label: "Input", group: "Controls", detail: "Design" },
    { id: "rooms", label: "Rooms", group: "Collaboration" },
  ];

  it("opens the palette from its field, narrows as one types and picks a page", async () => {
    const onSelect = vi.fn();
    render(<DocsSearch items={items} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /Search docs/ }));
    const input = await screen.findByPlaceholderText("Search docs");
    expect(screen.getByRole("option", { name: /Button/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /Rooms/ })).toBeTruthy();
    fireEvent.change(input, { target: { value: "rooms" } });
    await waitFor(() => expect(screen.queryByRole("option", { name: /Button/ })).toBeNull());
    fireEvent.click(screen.getByRole("option", { name: /Rooms/ }));
    expect(onSelect).toHaveBeenCalledWith("rooms");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says when nothing matches", async () => {
    render(<DocsSearch items={items} onSelect={vi.fn()} placeholder="Find" />);
    fireEvent.click(screen.getByRole("button", { name: /Find/ }));
    fireEvent.change(await screen.findByPlaceholderText("Find"), { target: { value: "zzzzqq" } });
    expect(await screen.findByText("Nothing matches")).toBeTruthy();
  });

  it("opens and closes with ⌘K or Ctrl+K anywhere", async () => {
    render(<DocsSearch items={items} onSelect={vi.fn()} />);
    act(() => {
      fireEvent.keyDown(window, { key: "k", metaKey: true });
    });
    expect(await screen.findByRole("dialog")).toBeTruthy();
    act(() => {
      fireEvent.keyDown(window, { key: "K", ctrlKey: true });
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.keyDown(window, { key: "k" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
