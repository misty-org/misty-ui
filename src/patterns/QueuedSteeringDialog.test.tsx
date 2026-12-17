import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { QueuedSteeringDialog } from "./QueuedSteeringDialog";
afterEach(cleanup);
const input = () => ({
  pending: false,
  prompt: "a\n<img src=remote>",
  onClose: vi.fn(),
  onSteer: vi.fn(),
});
it("opens on Cancel and only steers when the explicit action is selected", async () => {
  const props = input();
  render(<QueuedSteeringDialog {...props} />);
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByText("Cancel")),
  );
  expect(screen.getByText(/img src/).textContent).toBe(props.prompt);
  expect(document.querySelector("img")).toBeNull();
  expect(props.onSteer).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Steer now"));
  expect(props.onSteer).toHaveBeenCalledOnce();
});
it("cancels without a request and blocks repeat confirmation while pending", () => {
  const props = input();
  const dialog = render(<QueuedSteeringDialog {...props} />);
  fireEvent.keyDown(screen.getByText("Cancel"), { key: "Escape" });
  expect(props.onClose).toHaveBeenCalledOnce();
  dialog.rerender(<QueuedSteeringDialog {...props} pending />);
  fireEvent.keyDown(screen.getByText("Cancel"), { key: "Escape" });
  fireEvent.click(screen.getByText("Steer now"));
  expect(props.onClose).toHaveBeenCalledOnce();
  expect(props.onSteer).not.toHaveBeenCalled();
});
it("reports a saved comment without offering another submit", () => {
  render(
    <QueuedSteeringDialog {...input()} error="Recover the private comment" />,
  );
  expect(screen.getByRole("alert").textContent).toMatch(/private comment/);
  expect(screen.queryByText("Steer now")).toBeNull();
});
