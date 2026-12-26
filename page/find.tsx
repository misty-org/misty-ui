// Find and replace in a page: its words, its databases' cells and its boards' text.
import type { Editor } from "@tiptap/core";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import type * as Y from "yjs";
import {
  compile,
  counter,
  DEFAULT_OPTIONS,
  findAll,
  keepCurrent,
  replaceable,
  replaceMatches,
  TooSlow,
  type Match,
  type Options,
} from "../canvas/editor/find/engine";
import { findKey, findPlugin, setMarks } from "../canvas/editor/find/plugin";
import { observeBlocks } from "../canvas/editor/lib/blocks";
import { FindBar, notify } from "../src/index";

export interface Asking {
  text: string;
  replace: boolean;
  /** Counts up each time find is asked for again, to put the caret back in its field. */
  turn: number;
}

type Found = { matches: Match[]; capped: boolean; wrong?: string };
const none: Found = { matches: [], capped: false };
const scope = { ...DEFAULT_OPTIONS.scope, comments: false };

const undoOf = (editor: Editor) =>
  (yUndoPluginKey.getState(editor.state) as { undoManager?: Y.UndoManager } | undefined)
    ?.undoManager ?? null;

function elementOf(editor: Editor, match: Match): Element | null {
  if (match.kind === "cell") {
    const table = document.querySelector(`[data-db="${CSS.escape(match.dbId)}"]`);
    return table?.querySelector(`tr[data-row="${CSS.escape(match.rowId)}"]`) ?? table;
  }
  if (match.kind === "shape") {
    const board = document.querySelector(`[data-board="${CSS.escape(match.boardId)}"]`);
    return board?.querySelector(`[data-s="${CSS.escape(match.shapeId)}"]`) ?? board;
  }
  if (match.kind !== "text") return null;
  const dom = editor.view.domAtPos(match.from).node;
  return dom instanceof Element ? dom : dom.parentElement;
}

/** Brings the match into the upper third of the page when it is out of sight. */
function reveal(editor: Editor, match: Match, frame: HTMLElement | null) {
  const element = elementOf(editor, match);
  if (!element || !frame) return;
  const top = element.getBoundingClientRect().top;
  const box = frame.getBoundingClientRect();
  if (top >= box.top + 90 && top <= box.bottom - 64) return;
  frame.scrollTo({ top: frame.scrollTop + top - box.top - box.height / 3, behavior: "smooth" });
}

export function PageFind({
  editor,
  doc,
  asking,
  frame,
  onClose,
}: {
  editor: Editor;
  doc: Y.Doc;
  asking: Asking;
  frame: RefObject<HTMLDivElement | null>;
  onClose(): void;
}) {
  const [text, setText] = useState(asking.text);
  const [swap, setSwap] = useState("");
  const [replacing, setReplacing] = useState(asking.replace);
  const [options, setOptions] = useState<Options>({ ...DEFAULT_OPTIONS, scope });
  const [found, setFound] = useState<Found>(none);
  const [at, setAt] = useState(-1);
  const field = useRef<HTMLInputElement>(null);
  const now = useRef<Match | null>(null);

  useEffect(() => {
    if (asking.text) setText(asking.text);
    if (asking.replace) setReplacing(true);
    field.current?.focus();
    field.current?.select();
  }, [asking]);
  useEffect(() => {
    if (!findKey.getState(editor.state)) editor.registerPlugin(findPlugin());
    return () => {
      if (!editor.isDestroyed) editor.unregisterPlugin(findKey);
    };
  }, [editor]);

  const compiled = useMemo(() => compile(text, options), [text, options]);
  const look = useCallback(() => {
    if (editor.isDestroyed) return;
    let next = none;
    if (text && !compiled.ok) next = { ...none, wrong: "Not a pattern" };
    else if (text && compiled.ok) {
      try {
        next = findAll(editor.state.doc, doc, compiled.re, scope);
      } catch (cause) {
        if (!(cause instanceof TooSlow)) throw cause;
        next = { ...none, wrong: "Too slow" };
      }
    }
    const index = keepCurrent(now.current, next.matches);
    now.current = next.matches[index] ?? null;
    setFound(next);
    setAt(index);
  }, [compiled, doc, editor, text]);
  useEffect(look, [look]);
  useEffect(() => {
    let frameId = 0;
    const later = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(look);
    };
    const changed = ({ transaction }: { transaction: { docChanged: boolean } }) => {
      if (transaction.docChanged) later();
    };
    editor.on("transaction", changed);
    const stop = [observeBlocks(doc, "databases", later), observeBlocks(doc, "boards", later)];
    return () => {
      cancelAnimationFrame(frameId);
      editor.off("transaction", changed);
      for (const off of stop) off();
    };
  }, [doc, editor, look]);

  const { matches, capped, wrong } = found;
  const current = matches[at] ?? null;
  useEffect(() => {
    const ranges: { from: number; to: number }[] = [];
    let chosen = -1;
    matches.forEach((match, index) => {
      if (match.kind !== "text") return;
      if (index === at) chosen = ranges.length;
      ranges.push({ from: match.from, to: match.to });
    });
    if (findKey.getState(editor.state)) setMarks(editor, { ranges, current: chosen });
  }, [at, editor, matches]);
  useEffect(() => {
    if (current) reveal(editor, current, frame.current);
    // Only what was typed or chosen moves the page, never someone else's edit.
  }, [text, options]);

  const step = (by: 1 | -1) => {
    if (!matches.length) return;
    const index = at < 0 ? 0 : (at + by + matches.length) % matches.length;
    now.current = matches[index]!;
    setAt(index);
    reveal(editor, matches[index]!, frame.current);
  };
  const replaceOne = () => {
    if (!current) return;
    if (!replaceable(current)) return step(1);
    replaceMatches(editor, doc, [current], swap, options.regex, undoOf(editor));
  };
  const replaceAll = () => {
    if (!matches.length) return;
    const { replaced } = replaceMatches(editor, doc, matches, swap, options.regex, undoOf(editor));
    notify({
      message: `Replaced ${replaced} ${replaced === 1 ? "match" : "matches"}`,
      action: { label: "Undo", onSelect: () => undoOf(editor)?.undo() },
    });
  };
  const close = () => {
    const chain = editor.chain().focus();
    if (current?.kind === "text") chain.setTextSelection({ from: current.from, to: current.to });
    chain.run();
    onClose();
  };
  const toggle = (name: "caseSensitive" | "wholeWord" | "regex") => () =>
    setOptions((was) => ({ ...was, [name]: !was[name] }));
  const onEnter = (run: (event: KeyboardEvent) => void) => (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    run(event);
  };
  return (
    <FindBar
      floating
      label="Find in page"
      find={{
        value: text,
        onChange: setText,
        inputRef: field,
        onKeyDown: onEnter((event) => step(event.shiftKey ? -1 : 1)),
      }}
      caseSensitive={options.caseSensitive}
      onCaseSensitive={toggle("caseSensitive")}
      wholeWord={options.wholeWord}
      onWholeWord={toggle("wholeWord")}
      regex={options.regex}
      onRegex={toggle("regex")}
      count={wrong ?? (text ? counter(at, matches.length, capped) : "")}
      empty={!!wrong || (!!text && !matches.length)}
      canStep={matches.length > 0}
      onPrevious={() => step(-1)}
      onNext={() => step(1)}
      onClose={close}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        close();
      }}
      replace={
        editor.isEditable
          ? {
              value: swap,
              onChange: setSwap,
              onKeyDown: onEnter((event) => (event.metaKey ? replaceAll() : replaceOne())),
              open: replacing,
              onToggle: () => setReplacing((was) => !was),
              canReplace: matches.length > 0,
              onReplace: replaceOne,
              onReplaceAll: replaceAll,
            }
          : undefined
      }
    />
  );
}
