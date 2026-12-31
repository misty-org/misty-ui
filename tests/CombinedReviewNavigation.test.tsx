import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CombinedDiffViewer } from "../desktop/src/patterns/review/CombinedDiffViewer";
import {
  clampCombinedDiffFileTreeWidth,
  computeCombinedDiffFileTreeWidthBounds,
} from "../desktop/src/patterns/review/source-control/diff/combined-diff-file-tree-width";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.documentElement.style.removeProperty("--spacing");
});
const paths = ["src/a.png", "src/b.png", "z.png"];
const files = paths.map((path) => ({
  path,
  added: 0,
  removed: 0,
  patch: "Binary files a/" + path + " and b/" + path + " differ",
}));
const viewer = (key: string) => (
  <CombinedDiffViewer
    files={files}
    viewStateKey={key}
    layout="auto"
    onLayoutChange={vi.fn()}
  />
);
const button = (name: string) => screen.getByRole("button", { name });
const tree = () =>
  within(screen.getByRole("navigation", { name: "Changed files" }));
const sections = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-diff-file]"));
const scroll = () => sections()[0].parentElement!;
const binary = () => screen.queryAllByText("Binary file changed");

it("restores local folds, list mode, active file and tree visibility only for the same scope", () => {
  const { rerender } = render(viewer("tab1/rev1"));
  fireEvent.click(button("Collapse all"));
  fireEvent.click(button("Browse changed files"));
  fireEvent.click(button("Show as list"));
  Object.defineProperty(scroll(), "clientWidth", { value: 600 });
  fireEvent.click(tree().getByRole("button", { name: "src/b.png" }));
  expect(binary()).toHaveLength(1);
  rerender(viewer("tab1/rev2"));
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(binary()).toHaveLength(3);
  rerender(viewer("tab1/rev1"));
  expect(binary()).toHaveLength(1);
  expect(button("Show as tree")).toBeTruthy();
  expect(
    tree()
      .getByRole("button", { name: "src/b.png" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
});

it("navigates folders and rows with arrows, and swaps the narrow drawer for the selected diff", () => {
  render(viewer("tab2/rev"));
  fireEvent.click(button("Collapse all"));
  fireEvent.click(button("Browse changed files"));
  const folder = tree().getByRole("button", { name: "src" });
  folder.focus();
  fireEvent.keyDown(folder, { key: "ArrowLeft" });
  expect(folder.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(folder, { key: "ArrowRight" });
  fireEvent.keyDown(folder, { key: "ArrowDown" });
  const first = tree().getByRole("button", { name: "src/a.png" });
  expect(document.activeElement).toBe(first);
  fireEvent.keyDown(first, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(folder);
  fireEvent.keyDown(folder, { key: "End" });
  const last = tree().getByRole("button", { name: "z.png" });
  expect(document.activeElement).toBe(last);
  fireEvent.click(last);
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(binary()).toHaveLength(1);
  expect(document.activeElement).toBe(
    sections()[2].querySelector(".misty-diff-view-fold"),
  );
});

it("uses the desktop grid for a keyboard-resizable tree and never persists a clamp", () => {
  document.documentElement.style.setProperty("--spacing", "0.275rem");
  const { rerender } = render(viewer("tab3/rev"));
  fireEvent.click(button("Browse changed files"));
  const seam = () =>
    screen.getByRole("separator", { name: "Resize changed files" });
  expect(seam().getAttribute("aria-valuenow")).toBe("282");
  fireEvent.keyDown(seam(), { key: "ArrowRight", shiftKey: true });
  expect(seam().getAttribute("aria-valuenow")).toBe("317");
  rerender(viewer("tab3/other"));
  rerender(viewer("tab3/rev"));
  expect(seam().getAttribute("aria-valuenow")).toBe("317");
  fireEvent.doubleClick(seam());
  expect(seam().getAttribute("aria-valuenow")).toBe("282");
  expect(computeCombinedDiffFileTreeWidthBounds(320)).toEqual({
    minWidth: 160,
    maxWidth: 160,
  });
  expect(clampCombinedDiffFileTreeWidth(640, 500)).toBe(300);
  expect(clampCombinedDiffFileTreeWidth(560, 0)).toBe(560);
});

it("restores the active file's offset as preceding content changes height", async () => {
  let height = 200;
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(120);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(1100);
  const original = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      if (!this.hasAttribute("data-diff-file")) return original.call(this);
      const index = Array.from(
        this.parentElement!.querySelectorAll("[data-diff-file]"),
      ).indexOf(this);
      return new DOMRect(
        0,
        index * height - this.parentElement!.scrollTop,
        480,
        height,
      );
    },
  );
  const { rerender } = render(viewer("tab4/rev"));
  fireEvent.click(button("Browse changed files"));
  scroll().scrollTop = 235;
  fireEvent.scroll(scroll());
  await waitFor(() =>
    expect(
      tree()
        .getByRole("button", { name: "src/b.png" })
        .getAttribute("aria-pressed"),
    ).toBe("true"),
  );
  rerender(viewer("tab4/other"));
  expect(scroll().scrollTop).toBe(0);
  height = 330;
  rerender(viewer("tab4/rev"));
  expect(scroll().scrollTop).toBe(365);
});
