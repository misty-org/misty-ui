import {
  cleanup,
  render,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { WebhookTriggers } from "./WebhookTriggers";
import { TooltipProvider } from "../../overlays/Tooltip";
import type { WebhookTriggerRow, WebhookTriggersProps } from "./webhook_types";
import {
  emptyFilter,
  filterDrafts,
  parseFilters,
  webhookForm,
  parseWebhook,
} from "./webhook_draft";

const row: WebhookTriggerRow = {
  id: "one",
  name: "Release",
  enabled: false,
  prompt: "Explain {{event}} {{body.ref}}",
  channelId: "private",
  deviceId: "mac",
  branchFilter: "release/*",
  eventTypes: ["push"],
  filters: [
    { op: "in", path: "body.action", value: ["opened", "closed"] },
    { op: "exists", path: "body.labels[].name" },
    { op: "equals", path: "body.field", value: "" },
    { op: "notEquals", path: "body.private", value: "true" },
    { op: "startsWith", path: "body.ref", value: "refs/" },
  ],
};
const yes = () => vi.fn(async () => true);
function fixture(
  input: Partial<WebhookTriggersProps> = {},
): WebhookTriggersProps {
  return {
    triggers: [row],
    channels: [{ value: "private", label: "Agent" }],
    devices: [{ value: "mac", label: "This Mac" }],
    onSave: yes(),
    onSetEnabled: yes(),
    onDelete: yes(),
    onCopyAddress: yes(),
    onCopySigningKey: yes(),
    onRotateKey: yes(),
    onDismissSigningKey: vi.fn(),
    onEditingChange: vi.fn(),
    ...input,
  };
}
function page(props: WebhookTriggersProps) {
  return (
    <TooltipProvider>
      <WebhookTriggers {...props} />
    </TooltipProvider>
  );
}
const button = (name: string) => screen.getByRole("button", { name });
const fill = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
async function choose(name: string, label: string) {
  fireEvent.keyDown(screen.getByLabelText(name), { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: label }));
}
const original = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollIntoView",
);
beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  if (original)
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", original);
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

it("round-trips all five signed comparisons, stable IDs and blank strings", () => {
  const drafts = filterDrafts(row.filters);
  expect(new Set(drafts.map((item) => item.id)).size).toBe(row.filters.length);
  expect(parseFilters(drafts)).toEqual({ filters: row.filters });
  expect(parseFilters([{ ...drafts[1], value: "ignore" }])).toEqual({
    filters: [row.filters[1]],
  });
  expect(
    parseFilters([{ ...drafts[0], value: " opened , , closed " }]),
  ).toEqual({ filters: [row.filters[0]] });
  expect(parseFilters([{ ...drafts[0], value: " , " }])).toHaveProperty(
    "error",
  );
  const many = Array.from({ length: 16 }, () => ({
    ...emptyFilter(),
    path: "body",
  }));
  expect(parseFilters(many)).toHaveProperty("filters");
  expect(parseFilters([...many, many[0]])).toHaveProperty("error");
});
it.each([
  "headers.X-Hub-Signature-256",
  "query.key",
  "body..id",
  "body.labels.[].name",
  "body.labels[1].name",
  "body." + "a".repeat(252),
  "body" + ".a".repeat(16),
])("rejects filter path %s", (path) => {
  expect(parseFilters([{ ...emptyFilter(), path }])).toHaveProperty("error");
});
it("validates all template substitutions, event and branch boundaries, target and total size", () => {
  const form = webhookForm(row);
  expect(
    parseWebhook(
      {
        ...form,
        prompt: "{{event}} {{payload}} {{body}} {{body.labels[].name}}",
      },
      fixture(),
    ),
  ).toHaveProperty("draft");
  for (const patch of [
    { eventNames: "a/*" },
    { eventNames: "*.issue" },
    { eventNames: "a".repeat(65) },
    { eventNames: Array.from({ length: 33 }, (_, i) => String(i)).join(",") },
    { branchFilter: "release/*/fix" },
    { branchFilter: "b".repeat(257) },
    { name: "a".repeat(121) },
    { prompt: "z".repeat(4001) },
    { prompt: "{{headers.authorization}}" },
    { prompt: "{{query.x}}" },
    { prompt: "{{body" },
    { prompt: "{{body}}".repeat(33) },
    {
      filters: [{ ...emptyFilter(), value: "x".repeat(65536), path: "body.x" }],
    },
  ])
    expect(parseWebhook({ ...form, ...patch }, fixture())).toHaveProperty(
      "error",
    );
  expect(parseWebhook(form, fixture({ channels: [] }))).toHaveProperty("error");
  expect(
    parseWebhook(
      form,
      fixture({
        devices: [{ value: "mac", label: "Offline", disabled: true }],
      }),
    ),
  ).toHaveProperty("error");
});
it("requires an explicit review, preserves the row following a deletion and defaults to paused", async () => {
  const props = fixture({ triggers: [] });
  render(page(props));
  fireEvent.click(button("New webhook"));
  expect(props.onEditingChange).toHaveBeenLastCalledWith(true);
  expect(
    screen
      .getByRole("switch", { name: "Enable automatic runs" })
      .getAttribute("aria-checked"),
  ).toBe("false");
  fill("Name", "Review");
  await choose("Private agent chat", "Agent");
  await choose("Computer", "This Mac");
  fill("Prompt", "Read {{body.title}}");
  fireEvent.click(button("Add filter"));
  fireEvent.click(button("Add filter"));
  fill("Filter 2 path", "body.action");
  await choose("Filter 2 test", "Is one of");
  fill("Filter 2 value", "opened, reopened");
  const second = screen.getByLabelText("Filter 2 path");
  fireEvent.click(button("Remove filter 1"));
  expect(screen.getByLabelText("Filter 1 path")).toBe(second);
  fireEvent.click(button("Review webhook"));
  expect(screen.getByText(/stay paused/)).toBeTruthy();
  expect(props.onSave).not.toHaveBeenCalled();
  fireEvent.click(button("Create webhook"));
  await screen.findByText("Webhook created");
  expect(props.onSave).toHaveBeenCalledExactlyOnceWith(
    {
      name: "Review",
      channelId: "private",
      deviceId: "mac",
      enabled: false,
      eventTypes: ["push"],
      branchFilter: "",
      prompt: "Read {{body.title}}",
      filters: [
        { path: "body.action", op: "in", value: ["opened", "reopened"] },
      ],
    },
    undefined,
  );
  expect(props.onEditingChange).toHaveBeenLastCalledWith(false);
});
it("keeps edits on failure and blocks stale or unavailable targets", async () => {
  const props = fixture({
    onSave: vi.fn().mockRejectedValue(Error("untrusted failure")),
  });
  const view = render(page(props));
  fireEvent.click(button("Edit"));
  fill("Name", "Keep me");
  fireEvent.click(button("Review webhook"));
  fireEvent.click(button("Save changes"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe(
    "Keep me",
  );
  expect(screen.queryByText("untrusted failure")).toBeNull();
  view.rerender(
    page({ ...props, triggers: [{ ...row, name: "Someone edited" }] }),
  );
  expect(button("Review webhook").hasAttribute("disabled")).toBe(true);
  fireEvent.click(button("Cancel"));
  view.rerender(page({ ...props, channels: [] }));
  expect(button("Enable").hasAttribute("disabled")).toBe(true);
});
it("reviews enabling and requires deletion confirmation while leaving pause immediate", async () => {
  const props = fixture();
  const view = render(page(props));
  fireEvent.click(button("Enable"));
  expect(screen.getByText(/automatically queue a local/)).toBeTruthy();
  expect(props.onSetEnabled).not.toHaveBeenCalled();
  fireEvent.click(button("Enable webhook"));
  await screen.findByText("Webhook enabled");
  expect(props.onSetEnabled).toHaveBeenCalledWith("one", true);
  view.rerender(page({ ...props, triggers: [{ ...row, enabled: true }] }));
  fireEvent.click(button("Pause"));
  await screen.findByText("Webhook paused");
  expect(props.onSetEnabled).toHaveBeenCalledWith("one", false);
  fireEvent.click(button("Delete"));
  const confirm = await screen.findByRole("alertdialog");
  expect(props.onDelete).not.toHaveBeenCalled();
  fireEvent.click(within(confirm).getByRole("button", { name: "Delete" }));
  await screen.findByText("Webhook deleted");
  expect(props.onDelete).toHaveBeenCalledExactlyOnceWith("one");
});
it("copies only after an explicit action and dismisses a key only after successful copy", async () => {
  const props = fixture({
    signingKeyFor: "one",
    onCopySigningKey: vi
      .fn()
      .mockRejectedValueOnce(Error("sensitive host error"))
      .mockResolvedValueOnce(true),
  });
  render(page(props));
  expect(props.onEditingChange).toHaveBeenLastCalledWith(true);
  expect(props.onCopySigningKey).not.toHaveBeenCalled();
  fireEvent.click(button("Copy webhook URL"));
  await screen.findByText("Webhook URL copied");
  expect(props.onCopyAddress).toHaveBeenCalledExactlyOnceWith("one");
  fireEvent.click(button("Copy signing key"));
  await screen.findByRole("alert");
  expect(screen.queryByText("sensitive host error")).toBeNull();
  expect(props.onDismissSigningKey).not.toHaveBeenCalled();
  fireEvent.click(button("Copy signing key"));
  await waitFor(() =>
    expect(props.onDismissSigningKey).toHaveBeenCalledExactlyOnceWith("one"),
  );
  expect(props.onCopySigningKey).toHaveBeenCalledTimes(2);
});
it("requires confirmation before rotating or discarding a key", async () => {
  const props = fixture();
  const view = render(page(props));
  fireEvent.click(button("Rotate key"));
  const confirm = await screen.findByRole("alertdialog");
  expect(props.onRotateKey).not.toHaveBeenCalled();
  fireEvent.click(within(confirm).getByRole("button", { name: "Rotate key" }));
  await screen.findByText("Signing key rotated");
  expect(props.onRotateKey).toHaveBeenCalledExactlyOnceWith("one");
  view.rerender(page({ ...props, signingKeyFor: "one" }));
  fireEvent.click(button("Discard key"));
  expect(props.onDismissSigningKey).not.toHaveBeenCalled();
  fireEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Discard",
    }),
  );
  await waitFor(() =>
    expect(props.onDismissSigningKey).toHaveBeenCalledExactlyOnceWith("one"),
  );
});

it("keeps enable failures visible and requires a fresh review to retry", async () => {
  const props = fixture({ onSetEnabled: vi.fn().mockResolvedValue(false) });
  render(page(props));
  fireEvent.click(button("Enable"));
  fireEvent.click(button("Enable webhook"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByRole("alert").textContent).toMatch(/couldn’t complete/);
  expect(button("Enable")).toBeTruthy();
  expect(props.onSetEnabled).toHaveBeenCalledTimes(1);
});
