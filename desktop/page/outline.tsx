// Contents list and left-edge minimap for long pages, clear of the scrollbar.
import type { Editor } from "@tiptap/core";
import { ListTree } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { IconButton, Pressable, Surface, Text, cn } from "../src/index";

export interface PageHeadingItem {
  pos: number;
  level: 1 | 2 | 3;
  text: string;
}

function readHeadings(editor: Editor): PageHeadingItem[] {
  const out: PageHeadingItem[] = [];
  editor.state.doc.descendants((node, pos) => {
    const kind = node.type.name;
    let level: 1 | 2 | 3 | null = null;
    if (kind === "line" && String(node.attrs?.kind ?? "") === "heading") {
      const raw = Number(node.attrs?.level ?? 1);
      level = raw <= 1 ? 1 : raw === 2 ? 2 : 3;
    } else if (kind === "row") {
      const rowKind = String(node.attrs?.kind ?? "");
      if (rowKind === "h1") level = 1;
      else if (rowKind === "h2") level = 2;
      else if (rowKind === "h3") level = 3;
    } else if (kind === "heading") {
      const raw = Number(node.attrs?.level ?? 1);
      level = raw <= 1 ? 1 : raw === 2 ? 2 : 3;
    }
    if (level) {
      const text = node.textContent.trim();
      if (text) out.push({ pos, level, text: text.slice(0, 140) });
    }
    return true;
  });
  return out;
}

export function PageOutline({
  editor,
  frame,
}: {
  editor: Editor;
  frame: RefObject<HTMLDivElement | null>;
}) {
  const [headings, setHeadings] = useState<PageHeadingItem[]>(() =>
    readHeadings(editor),
  );
  const [open, setOpen] = useState(false);
  const [activePos, setActivePos] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setHeadings(readHeadings(editor));
    update();
    editor.on("update", update);
    return () => {
      editor.off("update", update);
    };
  }, [editor]);

  useEffect(() => {
    const scroller = frame.current;
    if (!scroller || headings.length < 2) return;
    const syncActive = () => {
      const box = scroller.getBoundingClientRect();
      let current = headings[0]?.pos ?? null;
      for (const item of headings) {
        try {
          const dom = editor.view.nodeDOM(item.pos) as HTMLElement | null;
          if (!dom) continue;
          const rect = dom.getBoundingClientRect();
          if (rect.top - box.top <= 120) {
            current = item.pos;
          }
        } catch {
          // ignore transient PM mapping
        }
      }
      setActivePos(current);
    };
    syncActive();
    scroller.addEventListener("scroll", syncActive, { passive: true });
    return () => scroller.removeEventListener("scroll", syncActive);
  }, [editor, frame, headings]);

  if (headings.length < 2) return null;

  const jump = (pos: number) => {
    setActivePos(pos);
    try {
      const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
      dom?.scrollIntoView({ behavior: "smooth", block: "start" });
      editor
        .chain()
        .setTextSelection(Math.min(pos + 2, editor.state.doc.content.size))
        .run();
    } catch {
      // ignore
    }
  };

  return (
    <aside
      aria-label="Page contents"
      className={cn(
        "pointer-events-none sticky top-4 z-20 flex flex-col items-start gap-1.5",
        // Closed, it stands in the page's margin beside the block handles. Open, the text moves aside.
        open ? "float-left ml-2" : "n-contents h-0 overflow-visible pl-2",
      )}
    >
      <div className="n-contents-button pointer-events-auto">
        <IconButton
          label={open ? "Hide contents" : "Show contents"}
          aria-pressed={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <ListTree />
        </IconButton>
      </div>
      {open ? (
        <Surface
          tone="card"
          edge="hairline"
          radius="md"
          className="pointer-events-auto max-h-[55vh] w-60 overflow-y-auto p-2 shadow-sm"
        >
          <Text
            size="caption"
            weight="semibold"
            tone="muted"
            className="px-2 pb-1"
          >
            Contents
          </Text>
          <div className="flex flex-col gap-0.5">
            {headings.map((item) => (
              <Pressable
                key={item.pos}
                wash="row"
                onClick={() => jump(item.pos)}
                className={cn(
                  "rounded-(--ui-row-radius) px-(--ui-row-inset) py-1 text-left text-meta transition-colors",
                  item.level === 2 && "pl-4",
                  item.level === 3 && "pl-6 text-cream-muted",
                  activePos === item.pos
                    ? "bg-row-active font-medium text-cream-bright"
                    : "text-cream hover:bg-row-hover",
                )}
              >
                <span className="line-clamp-1">{item.text}</span>
              </Pressable>
            ))}
          </div>
        </Surface>
      ) : (
        <div
          className="pointer-events-auto flex flex-col items-start gap-1.5 rounded-md px-1 py-2 opacity-65 transition-opacity hover:opacity-100"
          onClick={() => setOpen(true)}
        >
          {headings.slice(0, 32).map((item) => (
            <Pressable
              key={item.pos}
              aria-label={item.text}
              onClick={(event) => {
                event.stopPropagation();
                jump(item.pos);
              }}
              className={cn(
                "n-contents-mark h-1 rounded-full transition-all",
                item.level === 1 ? "w-5" : item.level === 2 ? "w-3.5" : "w-2",
                activePos === item.pos
                  ? "bg-cream-bright"
                  : "bg-cream-muted/50 hover:bg-cream",
              )}
            />
          ))}
        </div>
      )}
    </aside>
  );
}
