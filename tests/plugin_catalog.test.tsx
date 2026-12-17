import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  PluginCatalog,
  PluginReview,
} from "../src/patterns/plugins/PluginCatalog";
afterEach(cleanup);
const entry = {
  id: "status",
  source: "Misty",
  name: "Build status",
  version: "1.0.0",
  tags: ["Checks"],
};
it("combines text filters and installation state and opens the selected listing", () => {
  const open = vi.fn();
  render(
    <PluginCatalog
      entries={[
        entry,
        { ...entry, id: "jobs", name: "Jobs", enabled: false, update: true },
      ]}
      onOpen={open}
      onRefresh={vi.fn()}
      onImport={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("radio", { name: "Updates 1" }));
  expect(screen.queryByText("Build status")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "checks jobs" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Jobs, Misty" }));
  expect(open).toHaveBeenCalledWith("jobs");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "missing" },
  });
  expect(screen.getByText("No matching plugins")).toBeTruthy();
});
it("shows access requested by blocked plugins and prevents installation", () => {
  const install = vi.fn();
  render(
    <PluginReview
      entry={entry}
      profile="trusted-worker"
      permissions={["agent:launch"]}
      warnings={[]}
      blocked={["Needs an isolated worker."]}
      contributions={[]}
      onClose={vi.fn()}
      onInstall={install}
    />,
  );
  expect(screen.getByText("agent:launch")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Install" }));
  expect(install).not.toHaveBeenCalled();
});
it("renders declarative plugin settings and reports edits", () => {
  const onToggle = vi.fn();
  const onUrl = vi.fn();
  render(
    <PluginReview
      entry={{ ...entry, enabled: true }}
      profile="declarative"
      permissions={["settings:own"]}
      warnings={[]}
      blocked={[]}
      contributions={[]}
      onClose={vi.fn()}
      settings={[
        {
          key: "autoSync",
          title: "Auto sync",
          description: "Sync automatically on open.",
          type: "boolean",
          value: false,
          onChange: onToggle,
        },
        {
          key: "apiUrl",
          title: "Server URL",
          type: "string",
          value: "https://example.com",
          onChange: onUrl,
        },
      ]}
    />,
  );
  fireEvent.click(screen.getByRole("switch", { name: "Auto sync" }));
  expect(onToggle).toHaveBeenCalledWith(true);
  const input = screen.getByLabelText("Server URL");
  fireEvent.change(input, { target: { value: "https://api.example.com" } });
  fireEvent.blur(input);
  expect(onUrl).toHaveBeenCalledWith("https://api.example.com");
});
