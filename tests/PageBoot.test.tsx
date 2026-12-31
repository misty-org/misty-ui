import { act, render, screen, waitFor } from "@testing-library/react";
import { prosemirrorJSONToYXmlFragment } from "@tiptap/y-tiptap";
import type { JSONContent } from "@tiptap/core";
import { expect, it, vi } from "vitest";
import * as Y from "yjs";
import {
  canvasSchema,
  markdownToRows,
  newPage,
  pageFragment,
  pageFromState,
  pageJSON,
  restorePage,
  rowsText,
  startPage,
} from "../desktop/page/engine";
import { PageEditor, type PageApi, type PageHost } from "../desktop/page/index";

const items = new Map([["art_1", { id: "art_1", title: "Budget", icon: null }]]);
const host = (): PageHost => ({
  upload: () => Promise.reject(new Error("no uploads here")),
  linkClick: vi.fn(),
  items: { subscribe: () => () => undefined, list: () => [...items.values()], get: (id) => items.get(id) ?? null },
  File: ({ id }) => <p>{items.get(id)?.title}</p>,
  open: vi.fn(),
  emoji: { sections: [], search: () => [] },
});

const text = (value: string): JSONContent => ({ type: "text", text: value });
const names = { file: (id: string) => items.get(id)?.title ?? "Page" };

function open(doc: Y.Doc, editable = true) {
  let api: PageApi | null = null;
  const view = render(
    <PageEditor
      doc={doc}
      user={{ id: "u1", name: "Ada", color: "#3366cc" }}
      editable={editable}
      file={{ id: "f1", name: "Plan" }}
      host={host()}
      onReady={(ready) => (api = ready)}
    />,
  );
  return { ...view, api: () => api! };
}

it("opens a page with its title and blocks, and writes into it", async () => {
  const doc = newPage("Launch plan", await markdownToRows("## Goals\n\n- one\n- [ ] two"));
  const { container, api, unmount } = open(doc);
  await waitFor(() => expect(container.querySelector('.ProseMirror[contenteditable="true"]')).not.toBeNull());
  expect(screen.getByLabelText<HTMLTextAreaElement>("Title").value).toBe("Launch plan");
  await act(async () => void api().editor.commands.insertContentAt(2, "Our "));
  expect(rowsText(pageJSON(doc).content ?? [], names)).toContain("Our Goals");
  await act(async () => unmount());
});

it("shows a page that can only be read without anything to change it with", async () => {
  const { container, unmount } = open(newPage("Read me", []), false);
  await waitFor(() => expect(container.querySelector(".ProseMirror")).not.toBeNull());
  expect(container.querySelector('[contenteditable="true"]')).toBeNull();
  expect(screen.queryByLabelText("Title")).toBeNull();
  expect(screen.getByRole("heading", { name: "Read me" })).toBeTruthy();
  await act(async () => unmount());
});

it("turns a canvas into the same page for everyone who opens it", () => {
  const canvas = new Y.Doc();
  prosemirrorJSONToYXmlFragment(
    canvasSchema(),
    {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [text("Roadmap")] },
        { type: "paragraph", content: [text("Ship "), { type: "text", text: "it", marks: [{ type: "bold" }] }] },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [text("Outer")] },
                { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [text("Inner")] }] }] },
              ],
            },
          ],
        },
      ],
    },
    canvas.getXmlFragment("content"),
  );
  const state = Y.encodeStateAsUpdate(canvas);
  const [ada, bo] = [pageFromState(state), pageFromState(state)];
  Y.applyUpdate(ada, Y.encodeStateAsUpdate(bo));
  Y.applyUpdate(bo, Y.encodeStateAsUpdate(ada));
  const words = rowsText(pageJSON(ada).content ?? [], names);
  expect(words.match(/Roadmap/g)).toHaveLength(1);
  expect(words).toContain("Ship it");
  expect(words.indexOf("Outer")).toBeLessThan(words.indexOf("Inner"));
  expect(pageJSON(ada)).toEqual(pageJSON(bo));
  // The canvas's own text is still there, so nothing is lost by opening it.
  expect(ada.getXmlFragment("content").length).toBe(3);
});

it("puts an older version back and keeps its title", async () => {
  const doc = newPage("Plan", await markdownToRows("First"));
  const old = Y.encodeStateAsUpdate(doc);
  const page = pageFragment(doc);
  doc.transact(() => page.delete(0, page.length));
  startPage(doc);
  doc.getMap("meta").set("title", "New name");
  restorePage(doc, old);
  expect(rowsText(pageJSON(doc).content ?? [], names)).toBe("First");
  expect(doc.getMap("meta").get("title")).toBe("New name");
});
