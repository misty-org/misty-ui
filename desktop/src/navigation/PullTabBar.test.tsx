import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PullTab, PullTabBar } from "./PullTabBar";
import { MenuItem } from "../overlays/MenuItem";

afterEach(cleanup);

it("opens an inactive view's own options without selecting it", async () => {
  const select = vi.fn();
  const create = vi.fn();
  render(
    <PullTabBar label="Views" trailing={<PullTab label="New view" onSelect={create} />}>
      {["Tasks", "Board"].map((label) => (
        <PullTab
          key={label}
          active={label === "Tasks"}
          label={label}
          onSelect={select}
          menuLabel={label + " options"}
          menu={<MenuItem label={"Rename " + label} onSelect={() => {}} />}
        />
      ))}
    </PullTabBar>,
  );
  expect(screen.getAllByRole("tab")).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: /options$/ })).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "New view" }));
  expect(create).toHaveBeenCalledOnce();
  fireEvent.keyDown(screen.getByRole("button", { name: "Board options" }), { key: "Enter" });
  expect(await screen.findByText("Rename Board")).toBeTruthy();
  expect(select).not.toHaveBeenCalled();
});
