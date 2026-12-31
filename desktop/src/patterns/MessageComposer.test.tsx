import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Cpu, Folder, GitBranch, Layers, Plus } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";
import { IconButton } from "../controls/IconButton";
import { FormFactorProvider } from "../lib/FormFactor";
import { TypingLine } from "./channel/ChannelLayout";
import { ComposerStatusRow, MessageComposer, MessageComposerSend } from "./MessageComposer";

afterEach(cleanup);

it("allows one browser click after a touch on a standalone Send button", () => {
  const onSend = vi.fn();
  render(<MessageComposerSend label="Send" onClick={onSend} />);
  const send = screen.getByRole("button", { name: "Send" });
  expect(fireEvent.touchStart(send, { cancelable: true })).toBe(true);
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.touchEnd(send);
  fireEvent.click(send);
  expect(onSend).toHaveBeenCalledTimes(1);
});

it("backs the typing dots and label with one surface only while active", () => {
  const { rerender } = render(<TypingLine label="main is typing…" />);
  const status = screen.getByRole("status");
  const surface = status.querySelector(".bg-composer");
  expect(surface?.contains(screen.getByText("main is typing…"))).toBe(true);
  expect(surface?.querySelector('[aria-hidden="true"]')).toBeTruthy();
  rerender(<TypingLine />);
  expect(screen.getByRole("status")).toBe(status);
  expect(status.querySelector(".bg-composer")).toBeNull();
});

it("keeps the docked composer distinct from its file drop state", () => {
  const props = { inputProps: { "aria-label": "Message" } };
  const { rerender } = render(<MessageComposer variant="dock" {...props} />);
  const box = screen.getByRole("textbox").closest('[data-slot="message-composer"]');
  expect(box?.classList.contains("bg-composer")).toBe(true);
  rerender(<MessageComposer variant="dock" {...props} dragging />);
  expect(box?.classList.contains("bg-charcoal-hover")).toBe(true);
  expect(box?.classList.contains("bg-composer")).toBe(false);
});

it("links a validation error to the prompt and keeps existing help text", () => {
  const inputProps = { "aria-label": "Message", "aria-describedby": "help" };
  const { rerender } = render(
    <MessageComposer inputProps={inputProps} validationMessage="Shorten this prompt" />,
  );
  const field = screen.getByRole("textbox");
  const alert = screen.getByRole("alert");
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(field.getAttribute("aria-describedby")).toBe(`help ${alert.id}`);
  rerender(<MessageComposer inputProps={inputProps} />);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(field.hasAttribute("aria-invalid")).toBe(false);
  expect(field.getAttribute("aria-describedby")).toBe("help");
});

it.each(["touch", "desktop"] as const)(
  "leaves room for %s queue controls beside long labels",
  (form) => {
    const label = "Queued on a teammate's computer";
    render(
      <FormFactorProvider value={form}>
        <ComposerStatusRow
          label={label}
          actions={
            <IconButton label="Edit queued message">
              <Plus />
            </IconButton>
          }
        >
          A long prompt
        </ComposerStatusRow>
      </FormFactorProvider>,
    );
    const button = screen.getByRole("button", { name: "Edit queued message" });
    expect(button.getAttribute("data-size")).toBe(form === "touch" ? "md" : "sm");
    expect(Boolean(button.closest("[data-touch-row]"))).toBe(form === "touch");
    expect(screen.getByText(label).closest("[data-text-overflowing]")).toBeTruthy();
  },
);

it("puts its controls on one bar under the text, with send at the end", () => {
  const attach = vi.fn();
  const onSend = vi.fn();
  render(
    <MessageComposer
      inputProps={{ "aria-label": "Message", value: "", onChange: () => {} }}
      items={[
        { id: "attach", icon: Plus, label: "Attach", priority: 2, onSelect: attach },
        { id: "model", icon: Cpu, label: "A long model name", priority: 1, shrink: true },
      ]}
      end={<MessageComposerSend label="Send" onClick={onSend} />}
    />,
  );
  const bar = screen.getByRole("toolbar", { name: "Message options" });
  fireEvent.click(within(bar).getByRole("button", { name: "Attach" }));
  expect(attach).toHaveBeenCalledTimes(1);
  expect(within(bar).getByRole("button", { name: "A long model name" })).toBeTruthy();
  fireEvent.click(within(bar).getByRole("button", { name: "Send" }));
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("textbox", { name: "Message" }).className).toContain("text-body");
  expect(document.querySelector(".flex-wrap")).toBeNull();
});

it("shows where the chat works as a path line under the box", () => {
  const ref = { current: null as HTMLDivElement | null };
  render(
    <MessageComposer
      ref={ref}
      className="w-full"
      inputProps={{ "aria-label": "Message" }}
      end={<MessageComposerSend label="Send" />}
      path={[
        { icon: Layers, label: "Design" },
        { icon: Folder, label: "misty" },
        { icon: GitBranch, label: "main" },
      ]}
    />,
  );
  const path = screen.getByRole("group", { name: "Where this chat works" });
  expect(path.textContent).toBe("Designmistymain");
  expect(ref.current?.getAttribute("data-slot")).toBe("message-composer");
  expect(ref.current?.className).toContain("w-full");
  expect(ref.current?.contains(path)).toBe(false);
});

it("holds the send button while a message is sending", () => {
  const onClick = vi.fn();
  render(<MessageComposerSend label="Send" busy onClick={onClick} />);
  const send = screen.getByRole("button", { name: "Send" });
  expect(send.hasAttribute("disabled")).toBe(true);
  fireEvent.click(send);
  expect(onClick).not.toHaveBeenCalled();
});
