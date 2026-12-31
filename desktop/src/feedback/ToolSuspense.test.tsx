import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Component, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lazyTool, ToolSuspense } from "./ToolSuspense";

afterEach(cleanup);

function Editor({ name }: { name: string }) {
  return <p>Editing {name}</p>;
}

class Catch extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  render() {
    return this.state.error ? <p>Caught {this.state.error}</p> : this.props.children;
  }
}

describe("ToolSuspense", () => {
  it("waits on the spinner, then shows the tool", async () => {
    let finish!: (value: { default: typeof Editor }) => void;
    const Lazy = lazyTool(() => new Promise<{ default: typeof Editor }>((resolve) => (finish = resolve)));
    render(
      <ToolSuspense label="Loading the editor" what="the editor">
        <Lazy name="notes.md" />
      </ToolSuspense>,
    );
    expect(screen.getByRole("status", { name: "Loading the editor" })).toBeTruthy();
    await act(async () => {
      finish({ default: Editor });
    });
    expect(await screen.findByText("Editing notes.md")).toBeTruthy();
  });

  it("says the code couldn't load and fetches it afresh on Try again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi
      .fn<() => Promise<{ default: typeof Editor }>>()
      .mockRejectedValueOnce(new Error("Failed to fetch"))
      .mockResolvedValueOnce({ default: Editor });
    const Lazy = lazyTool(load);
    const frame = vi.fn((state: ReactNode) => <section aria-label="Board">{state}</section>);
    render(
      <ToolSuspense label="Loading the editor" what="the editor" frame={frame}>
        <Lazy name="a.ts" />
      </ToolSuspense>,
    );
    expect(await screen.findByText("The editor couldn't start")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Board" })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });
    expect(await screen.findByText("Editing a.ts")).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("passes on errors the tool throws once running", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Broken(): ReactNode {
      throw new Error("render broke");
    }
    const Lazy = lazyTool(async () => ({ default: Broken }));
    render(
      <Catch>
        <ToolSuspense label="Loading">
          <Lazy />
        </ToolSuspense>
      </Catch>,
    );
    expect(await screen.findByText("Caught render broke")).toBeTruthy();
  });
});
