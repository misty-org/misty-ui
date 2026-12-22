import { act, render, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import * as Y from "yjs";
import { CanvasEditor, type EmbedOptions } from "../canvas/index";

const options = (doc: Y.Doc): EmbedOptions => ({
  doc,
  user: { id: "u1", name: "Ada", color: "#3366cc" },
  role: "edit",
  file: { id: "f1", name: "Plan" },
  hostName: "Misty",
  host: { upload: () => Promise.reject(new Error("no uploads here")) },
});

it("opens an editable canvas and shows the saving status the app reports", async () => {
  const props = options(new Y.Doc());
  const { container, rerender, unmount } = render(<CanvasEditor {...props} unsaved />);
  const status = () => container.querySelector(".status")?.textContent;
  await waitFor(() => expect(container.querySelector('.ProseMirror[contenteditable="true"]')).not.toBeNull());
  expect(status()).toBe("Unsaved changes");
  rerender(<CanvasEditor {...props} unsaved={false} />);
  expect(status()).toBe("Saved");
  rerender(<CanvasEditor {...props} />);
  expect(status()).toBeUndefined();
  await act(async () => unmount());
});
