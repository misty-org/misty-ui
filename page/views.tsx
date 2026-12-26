// The blocks a page draws itself: something from the Library, a formula, and a link to a page.
import { mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { Sigma } from "lucide-react";
import { CanvasLink } from "../canvas/editor/editor/canvaslink";
import { Button, Popover, PopoverAnchor, PopoverContent, Pressable, Textarea } from "../src/index";
import { useItem, usePage } from "./host";
import { FileNode, MathNode } from "./schema";

const own = {
  stopEvent: ({ event }: { event: Event }) => !(event.type.startsWith("drag") || event.type === "drop"),
  ignoreMutation: () => true,
};

function FileView({ node }: ReactNodeViewProps) {
  const { host, editable } = usePage();
  return (
    <NodeViewWrapper className="n-file" contentEditable={false}>
      <host.File id={String(node.attrs.fileId)} editable={editable} />
    </NodeViewWrapper>
  );
}

function MathView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const { host, editable } = usePage();
  const tex = String(node.attrs.tex ?? "");
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState("");
  const fresh = useRef(!tex && editable);
  useEffect(() => {
    // A formula someone just added opens for typing.
    if (fresh.current && editor.isFocused) setOpen(true);
    fresh.current = false;
  }, [editor]);
  useEffect(() => {
    let off = false;
    if (!tex.trim() || !host.math) return setShown("");
    void host.math(tex).then(
      (html) => !off && setShown(html),
      () => !off && setShown(""),
    );
    return () => {
      off = true;
    };
  }, [tex, host]);
  const face = shown ? (
    // KaTeX's own markup: it escapes what was typed.
    <span className="n-math-shown" dangerouslySetInnerHTML={{ __html: shown }} />
  ) : tex.trim() ? (
    <code>{tex}</code>
  ) : null;
  return (
    <NodeViewWrapper className="n-math" contentEditable={false}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          {!editable ? (
            <div className="n-math-face">{face}</div>
          ) : face ? (
            <Pressable
              type="button"
              className="n-math-face"
              aria-label="Edit the formula"
              onClick={() => setOpen(true)}
            >
              {face}
            </Pressable>
          ) : (
            <Button variant="quiet" icon={Sigma} onClick={() => setOpen(true)}>
              Write a formula
            </Button>
          )}
        </PopoverAnchor>
        <PopoverContent side="bottom" align="center" aria-label="Formula">
          <Textarea
            autoFocus
            variant="code"
            rows={3}
            aria-label="Formula in TeX"
            placeholder="e = mc^2"
            value={tex}
            onChange={(event) => updateAttributes({ tex: event.target.value })}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey) return;
              event.preventDefault();
              setOpen(false);
              editor.commands.focus();
            }}
          />
        </PopoverContent>
      </Popover>
    </NodeViewWrapper>
  );
}

/** A page's current name and icon. Someone who can't open it sees no name. */
function LinkView({ node }: ReactNodeViewProps) {
  const id = String(node.attrs.fileId ?? "");
  const block = String(node.attrs.targetBlockId || node.attrs.rowId || "") || undefined;
  const { host } = usePage();
  const item = useItem(id);
  return (
    <NodeViewWrapper as="span" className="n-link-wrap">
      {item ? (
        <span
          role="link"
          tabIndex={0}
          contentEditable={false}
          className="n-link"
          onClick={() => host.open(id, block)}
          onKeyDown={(event) => {
            if (event.key === "Enter") host.open(id, block);
          }}
        >
          <span className="n-link-icon">{item.icon}</span>
          <span className="n-link-name">{item.title}</span>
        </span>
      ) : (
        <span contentEditable={false} className="n-link n-link-none">
          {item === null ? "A page you can’t open" : "…"}
        </span>
      )}
    </NodeViewWrapper>
  );
}

const PageLink = CanvasLink.extend({
  renderHTML: ({ node, HTMLAttributes }) => [
    "a",
    mergeAttributes(HTMLAttributes, {
      "data-canvas-link": "",
      "data-file": node.attrs.fileId,
      "data-block": node.attrs.targetBlockId,
    }),
    String(node.attrs.label || "Page"),
  ],
  addNodeView: () => ReactNodeViewRenderer(LinkView, { as: "span", ...own }),
});

/** The page's own blocks, drawn. */
export const pageViews = [
  FileNode.extend({ addNodeView: () => ReactNodeViewRenderer(FileView, own) }),
  MathNode.extend({ addNodeView: () => ReactNodeViewRenderer(MathView, own) }),
  PageLink,
];
