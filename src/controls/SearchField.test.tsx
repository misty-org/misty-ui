import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchField } from "./SearchField";

afterEach(cleanup);

function Controlled({ onKeyDown }: { onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void }) {
  const [value, setValue] = useState("");
  return <SearchField aria-label="Search files" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={onKeyDown} />;
}

const input = () => screen.getByRole("searchbox", { name: "Search files" }) as HTMLInputElement;

describe("SearchField", () => {
  it("marks only an opted-in input as the page's Find target", () => {
    render(<><SearchField aria-label="Filter" /><SearchField aria-label="Page" findScope="page" /></>);
    expect(screen.getByLabelText("Page").getAttribute("data-find-scope")).toBe("page");
    expect(screen.getByLabelText("Filter").hasAttribute("data-find-scope")).toBe(false);
  });

  it("shows a clear button once there is text, which empties the field", () => {
    render(<Controlled />);
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    fireEvent.change(input(), { target: { value: "notes" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(input().value).toBe("");
    expect(document.activeElement).toBe(input());
  });

  it("clears on Escape only while there is text", () => {
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <Controlled />
      </div>,
    );
    fireEvent.change(input(), { target: { value: "a" } });
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("");
    expect(outer).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it("lets the caller handle Escape first", () => {
    render(<Controlled onKeyDown={(event) => event.preventDefault()} />);
    fireEvent.change(input(), { target: { value: "keep" } });
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("keep");
  });

  it("hands clearing to onClear when given", () => {
    const onClear = vi.fn();
    render(<SearchField aria-label="Search files" value="x" onChange={() => {}} onClear={onClear} framed disabled={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onClear).toHaveBeenCalled();
  });

  it("works uncontrolled and is a search landmark", () => {
    render(<SearchField aria-label="Search files" defaultValue="" disabled />);
    expect(screen.getByRole("search")).toBeTruthy();
    expect(input().disabled).toBe(true);
  });
});
