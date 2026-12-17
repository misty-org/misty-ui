import { useState } from "react";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  WorkspaceInspector,
  type InspectorTab,
} from "../src/navigation/workspaces/WorkspaceInspector";
import { TooltipProvider } from "../src/overlays/Tooltip";

afterEach(cleanup);
const origin = "http://localhost:8080";
const group = (name: string) => within(screen.getByRole("region", { name }));
function show() {
  const preview = vi.fn(),
    copy = vi.fn(),
    open = vi.fn(),
    reveal = vi.fn(),
    refresh = vi.fn(),
    close = vi.fn();
  function Sample() {
    const [tab, setTab] = useState<InspectorTab>("ports");
    return (
      <TooltipProvider>
        <WorkspaceInspector
          active="one"
          tab={tab}
          onTabChange={setTab}
          busy={false}
          connections={<div>Available computers</div>}
          previewAction={(id, url) =>
            id === "a" ? () => preview(id, url) : undefined
          }
          onCopy={copy}
          onOpen={open}
          onReveal={reveal}
          onRefresh={refresh}
          onClose={close}
          terminals={[
            {
              id: "a",
              label: "Shell",
              workspace: { id: "one", name: "Flyer" },
              origins: [origin],
            },
            {
              id: "b",
              label: "Build",
              workspace: { id: "two", name: "Plans" },
              origins: ["https://[::1]:3000"],
            },
            { id: "c", label: "Dev", origins: ["http://localhost:7070"] },
            { id: "d", label: "Scripts", origins: [] },
          ]}
        />
      </TooltipProvider>
    );
  }
  render(<Sample />);
  return { copy, open, reveal, refresh, close, preview };
}
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const select = (name: string) =>
  fireEvent.click(screen.getByRole("radio", { name }));
const search = (value: string) =>
  fireEvent.change(screen.getByLabelText("Search inspector"), {
    target: { value },
  });

it("groups workspace links and uses a specific session for each action", () => {
  const api = show();
  expect(group("This workspace").getByText(origin)).toBeTruthy();
  expect(group("Other workspaces").getByText("Plans, Build")).toBeTruthy();
  expect(group("Other terminals").getByText("Dev")).toBeTruthy();
  expect(screen.queryByText("Scripts")).toBeNull();
  expect(
    screen.getAllByRole("button", { name: /Preview .* in Misty/ }),
  ).toHaveLength(1);
  click("Preview " + origin + " in Misty");
  expect(api.preview).toHaveBeenCalledWith("a", origin);
  expect(api.open).not.toHaveBeenCalled();
  click("Copy " + origin);
  expect(api.copy).toHaveBeenCalledWith("a", origin);
  expect(api.open).not.toHaveBeenCalled();
  click("Open " + origin);
  expect(api.open).toHaveBeenCalledWith("a", origin);
  click("Reveal terminal Plans, Build");
  expect(api.reveal).toHaveBeenCalledWith("b");
  click("Refresh inspector");
  expect(api.refresh).toHaveBeenCalledOnce();
  click("Close workspace inspector");
  expect(api.close).toHaveBeenCalledOnce();
});

it("filters by workspace, label or port and clears the filter on changing tabs", () => {
  const api = show();
  search("Flyer");
  expect(screen.getByText(origin)).toBeTruthy();
  expect(screen.queryByText("Plans, Build")).toBeNull();
  search("3000");
  expect(screen.getByText("Plans, Build")).toBeTruthy();
  search("Dev");
  expect(screen.getByText("Dev")).toBeTruthy();
  search("missing");
  expect(screen.getByText("No matches")).toBeTruthy();
  select("Terminals");
  click("Reveal terminal Scripts");
  expect(api.reveal).toHaveBeenCalledWith("d");
  expect(screen.queryByText(origin)).toBeNull();
  expect(screen.queryByText("Available computers")).toBeNull();
  select("Connections");
  expect(screen.getByText("Available computers")).toBeTruthy();
  expect(screen.queryByLabelText("Search inspector")).toBeNull();
  expect(screen.queryByLabelText("Refresh inspector")).toBeNull();
});
