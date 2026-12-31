// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, MessageSquarePlus, Trash2, X } from "lucide-react";
import { Button } from "../../src/controls/Button";
import { IconButton } from "../../src/controls/IconButton";
import { Input } from "../../src/controls/Input";
import { OfficeSidePanel } from "../../office-chrome";
import { slidesUiSlice, type CommentThread, type FormatPageId } from "../src/slidesUiStore";
import * as panehost from "../src/editor.panehost";
import {
  applyFormatLook,
  applyFormatOutlineWidth,
  applyFormatSizeOrPos,
  formatInches,
  openFormatColorPicker,
  setFormatTab,
} from "../src/editor.panes";
import {
  renameSelectionItem,
  reorderSelectionItem,
  selectSelectionItem,
  setAllSelectionHidden,
  toggleSelectionHidden,
} from "../src/editor.selpane";
import {
  cancelComposingComment,
  chooseCommentAction,
  createCommentAction,
  deleteCommentAction,
  replyCommentAction,
  resolveCommentAction,
  setCommentAuthorName,
  startNewComment,
} from "../src/editor.comments";
import {
  ANIMATION_CLASS_NAMES,
  ANIMATION_STARTS,
  EFFECTS,
  moveAnimationBy,
  removeAnimationAt,
  selectAnimationIndex,
  setAnimationStartAt,
} from "../src/editor.animate";
import { commitAltText, updateAltTextDraft } from "../src/editor.alttext";

const KIND_LABELS: Record<string, string> = {
  spMk: "Shape",
  picMk: "Picture",
  grpSpMk: "Group",
  graphicFrameMk: "Object",
  cxnSpMk: "Connector",
};

/* ── Format Shape Pane ──────────────────────────────────────────────────── */

function FormatInputRow({
  label,
  value,
  placeholder,
  onCommit,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onCommit: (v: string) => boolean;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => { setDraft(value); }, [value]);
  const commit = () => {
    if (draft === value) return;
    if (!onCommit(draft)) setDraft(value);
  };
  return (
    <label className="grid grid-cols-[110px_1fr] items-center gap-2 text-caption text-cream">
      <span className="text-cream-muted">{label}</span>
      <Input
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") { e.preventDefault(); commit(); }
          else if (e.key === "Escape") setDraft(value);
        }}
      />
    </label>
  );
}

function FormatShapePane() {
  const tab = slidesUiSlice.use((s) => s.formatPaneTab);
  const shape = slidesUiSlice.use((s) => s.formatShape);

  if (!shape) {
    return <p className="text-caption text-cream-muted">Select a shape on the slide to format it.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1 border-b border-border pb-2">
        {([["fill", "Fill & Line"], ["size", "Size & Position"]] as [FormatPageId, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFormatTab(id)}
            className={
              tab === id || (id === "fill" && tab !== "size")
                ? "rounded px-2 py-1 text-caption font-medium bg-white/[0.1] text-cream"
                : "rounded px-2 py-1 text-caption text-cream-muted hover:text-cream"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "size" ? (
        <div className="flex flex-col gap-2.5">
          <div className="text-micro font-medium text-cream-muted">Size</div>
          <FormatInputRow label="Height" value={formatInches(shape.cy)} onCommit={(v) => applyFormatSizeOrPos("cy", v)} />
          <FormatInputRow label="Width" value={formatInches(shape.cx)} onCommit={(v) => applyFormatSizeOrPos("cx", v)} />
          <FormatInputRow
            label="Rotation"
            value={`${Math.round(((shape.rot % 360) + 360) % 360)}°`}
            onCommit={(v) => applyFormatSizeOrPos("rot", v)}
          />
          <div className="text-micro font-medium text-cream-muted pt-2">Position</div>
          <FormatInputRow label="Horizontal" value={formatInches(shape.x)} onCommit={(v) => applyFormatSizeOrPos("x", v)} />
          <FormatInputRow label="Vertical" value={formatInches(shape.y)} onCommit={(v) => applyFormatSizeOrPos("y", v)} />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <div className="text-micro font-medium text-cream-muted">Fill</div>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => { void applyFormatLook("No Fill", "set_shape_fill", ["none"]); }}>
                No fill
              </Button>
              <Button size="sm" variant="secondary" onClick={() => { void applyFormatLook("Solid Fill", "set_shape_fill", ["scheme accent1"]); }}>
                Solid fill
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => { void openFormatColorPicker("Shape Fill", "No Fill", (spec) => { void applyFormatLook("Shape Fill", "set_shape_fill", [spec]); }); }}
              >
                Color…
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="text-micro font-medium text-cream-muted">Line</div>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => { void applyFormatLook("No Line", "set_shape_outline", [0, "none"]); }}>
                No line
              </Button>
              <Button size="sm" variant="secondary" onClick={() => { void applyFormatLook("Solid Line", "set_shape_outline", [0, "scheme accent1"]); }}>
                Solid line
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => { void openFormatColorPicker("Shape Outline", "No Outline", (spec) => { void applyFormatLook("Shape Outline", "set_shape_outline", [0, spec]); }); }}
              >
                Color…
              </Button>
            </div>
            <FormatInputRow label="Width (pt)" value="" placeholder="e.g. 1.5 pt" onCommit={(v) => applyFormatOutlineWidth(v)} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Selection Pane ─────────────────────────────────────────────────────── */

function SelectionPane() {
  const items = slidesUiSlice.use((s) => s.selectionItems);
  const selectedNodes = slidesUiSlice.use((s) => s.selectedNodes);
  const [renamingNode, setRenamingNode] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={() => { void setAllSelectionHidden(false); }}>Show All</Button>
        <Button size="sm" variant="secondary" onClick={() => { void setAllSelectionHidden(true); }}>Hide All</Button>
      </div>
      {items.length === 0 ? (
        <p className="text-caption text-cream-muted">There are no shapes on this slide.</p>
      ) : (
        <ol role="listbox" aria-label="Shapes on this slide, front first" className="flex flex-col gap-1">
          {items.map((item, i) => {
            const isSelected = selectedNodes.includes(item.node);
            const displayName = item.name || KIND_LABELS[item.kind] || "Shape";
            return (
              <li
                key={item.node}
                role="option"
                aria-selected={isSelected}
                draggable
                onDragStart={() => setDragFrom(i)}
                onDragOver={(e) => { if (dragFrom !== null) e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFrom !== null && dragFrom !== i) reorderSelectionItem(dragFrom, i);
                  setDragFrom(null);
                }}
                onDragEnd={() => setDragFrom(null)}
                onClick={() => selectSelectionItem(item)}
                onDoubleClick={() => { setRenamingNode(item.node); setRenameDraft(item.name); }}
                className={
                  isSelected
                    ? "flex items-center justify-between gap-2 rounded bg-white/[0.1] px-2 py-1 text-caption text-cream cursor-pointer"
                    : "flex items-center justify-between gap-2 rounded px-2 py-1 text-caption text-cream hover:bg-white/[0.06] cursor-pointer"
                }
              >
                {renamingNode === item.node ? (
                  <Input
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") { e.preventDefault(); setRenamingNode(null); void renameSelectionItem(item.node, renameDraft); }
                      else if (e.key === "Escape") setRenamingNode(null);
                    }}
                    onBlur={() => { setRenamingNode(null); void renameSelectionItem(item.node, renameDraft); }}
                  />
                ) : (
                  <span className={item.hidden ? "truncate opacity-45 line-through" : "truncate"}>{displayName}</span>
                )}
                <IconButton
                  size="sm"
                  label={item.hidden ? `Show ${displayName}` : `Hide ${displayName}`}
                  onClick={(e) => { e.stopPropagation(); toggleSelectionHidden(item); }}
                >
                  {item.hidden ? <EyeOff size={14} strokeWidth={1.75} /> : <Eye size={14} strokeWidth={1.75} />}
                </IconButton>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/* ── Comments Pane ──────────────────────────────────────────────────────── */

function relativeTime(iso: string | undefined): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return "Just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function CommentComposer({
  placeholder,
  autoFocus,
  onPost,
  onCancel,
}: {
  placeholder: string;
  autoFocus?: boolean;
  onPost: (text: string) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [val, setVal] = useState("");
  const [posting, setPosting] = useState(false);
  const send = async () => {
    const trimmed = val.trim();
    if (!trimmed || posting) return;
    setPosting(true);
    setVal("");
    const ok = await onPost(trimmed);
    if (!ok) setVal(trimmed);
    setPosting(false);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        autoFocus={autoFocus}
        rows={2}
        value={val}
        placeholder={placeholder}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void send(); }
          else if (e.key === "Escape" && onCancel) { e.preventDefault(); onCancel(); }
        }}
        className="w-full rounded border border-border bg-surface-raised p-2 text-caption text-cream outline-none resize-none"
      />
      <div className="flex justify-end gap-1.5">
        {onCancel ? <Button size="sm" variant="secondary" onClick={onCancel}>Cancel</Button> : null}
        <Button size="sm" variant="primary" disabled={!val.trim() || posting} onClick={() => { void send(); }}>Post</Button>
      </div>
    </div>
  );
}

function CommentThreadCard({ t, isActive }: { t: CommentThread; isActive: boolean }) {
  return (
    <article
      onClick={() => chooseCommentAction(t.id)}
      className={
        isActive
          ? "flex flex-col gap-2 rounded-md border border-border-strong bg-white/[0.06] p-2.5"
          : "flex flex-col gap-2 rounded-md border border-border bg-surface-raised p-2.5"
      }
    >
      <div className="flex items-center justify-between text-micro text-cream-muted">
        <span className="font-medium text-cream">{t.author?.name || "Author"}</span>
        <span>{relativeTime(t.created)}</span>
      </div>
      {t.resolved ? <div className="text-micro text-cream-muted italic">Resolved</div> : null}
      <p className="text-caption text-cream whitespace-pre-wrap break-words">{t.text}</p>
      {t.replies.map((r) => (
        <div key={r.id} className="border-t border-border pt-1.5 flex flex-col gap-1">
          <div className="flex items-center justify-between text-micro text-cream-muted">
            <span className="font-medium text-cream">{r.author?.name || "Author"}</span>
            <IconButton size="sm" label="Delete reply" onClick={(e) => { e.stopPropagation(); void deleteCommentAction(t.id, r.id); }}>
              <X size={12} strokeWidth={1.75} />
            </IconButton>
          </div>
          <p className="text-caption text-cream whitespace-pre-wrap break-words">{r.text}</p>
        </div>
      ))}
      <div className="flex items-center gap-1.5 pt-1">
        <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); void resolveCommentAction(t.id, !t.resolved); }}>
          {t.resolved ? "Reopen" : "Resolve"}
        </Button>
        <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); void deleteCommentAction(t.id, ""); }}>
          Delete
        </Button>
      </div>
      {!t.resolved ? (
        <CommentComposer placeholder="Reply…" onPost={(txt) => replyCommentAction(t.id, txt)} />
      ) : null}
    </article>
  );
}

function CommentsPane() {
  const threads = slidesUiSlice.use((s) => s.commentThreads);
  const activeId = slidesUiSlice.use((s) => s.activeCommentId);
  const composing = slidesUiSlice.use((s) => s.commentComposing);
  const authorHasName = slidesUiSlice.use((s) => s.authorHasName);
  const [nameDraft, setNameDraft] = useState("");

  return (
    <div className="flex flex-col gap-3">
      {!authorHasName ? (
        <div className="flex flex-col gap-2 rounded border border-border p-2.5">
          <p className="text-micro text-cream-muted">Your name is shown on comments you add.</p>
          <div className="flex gap-1.5">
            <Input
              autoFocus
              placeholder="Your name"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && nameDraft.trim()) setCommentAuthorName(nameDraft); }}
            />
            <Button size="sm" variant="primary" onClick={() => setCommentAuthorName(nameDraft)}>OK</Button>
          </div>
        </div>
      ) : composing ? (
        <div className="flex flex-col gap-1.5">
          <div className="text-micro text-cream-muted">
            {composing.node >= 0 ? "Comment on selected shape" : "Comment on this slide"}
          </div>
          <CommentComposer
            autoFocus
            placeholder="Start a conversation…"
            onPost={(txt) => createCommentAction(txt)}
            onCancel={cancelComposingComment}
          />
        </div>
      ) : (
        <Button size="sm" variant="primary" onClick={startNewComment}>
          <MessageSquarePlus size={14} strokeWidth={1.75} />
          <span>New Comment</span>
        </Button>
      )}

      {threads.length === 0 && !composing ? (
        <p className="text-caption text-cream-muted">There are no comments on this slide.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {threads.map((t) => <CommentThreadCard key={t.id} t={t} isActive={t.id === activeId} />)}
        </div>
      )}
    </div>
  );
}

/* ── Animation Pane ─────────────────────────────────────────────────────── */

function AnimationPane() {
  const list = slidesUiSlice.use((s) => s.animations);
  const names = slidesUiSlice.use((s) => s.animationNames);
  const chosen = slidesUiSlice.use((s) => s.chosenAnimation);
  const readError = slidesUiSlice.use((s) => s.animationReadError);

  let clickNum = 0;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-1">
        <IconButton size="sm" label="Move Earlier" disabled={chosen <= 0} onClick={() => moveAnimationBy(chosen, chosen - 1)}>
          <ChevronUp size={15} strokeWidth={1.75} />
        </IconButton>
        <IconButton size="sm" label="Move Later" disabled={chosen < 0 || chosen >= list.length - 1} onClick={() => moveAnimationBy(chosen, chosen + 1)}>
          <ChevronDown size={15} strokeWidth={1.75} />
        </IconButton>
        <IconButton size="sm" label="Remove" disabled={chosen < 0} onClick={() => removeAnimationAt(chosen)}>
          <Trash2 size={14} strokeWidth={1.75} />
        </IconButton>
      </div>

      {readError ? (
        <p className="text-caption text-cream-muted">{readError}</p>
      ) : list.length === 0 ? (
        <p className="text-caption text-cream-muted">Select a shape and choose Slide → Animation → Add Animation.</p>
      ) : (
        <ol role="listbox" aria-label="Animations on this slide" className="flex flex-col gap-1">
          {list.map((e, i) => {
            if (e.start === 0) clickNum++;
            const kind = e.kind >= 0 ? EFFECTS[e.kind].name : "Other effect";
            const who = e.node >= 0 ? (names[e.node] || "Shape") : "No shape";
            const cls = ANIMATION_CLASS_NAMES[e.cls] || "Other";
            return (
              <li
                key={i}
                role="option"
                aria-selected={i === chosen}
                onClick={() => selectAnimationIndex(i)}
                className={
                  i === chosen
                    ? "flex items-center justify-between gap-2 rounded bg-white/[0.1] px-2 py-1.5 text-caption text-cream cursor-pointer"
                    : "flex items-center justify-between gap-2 rounded px-2 py-1.5 text-caption text-cream hover:bg-white/[0.06] cursor-pointer"
                }
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-4 text-right text-micro text-cream-muted">{e.start === 0 ? clickNum : ""}</span>
                  <div className="flex flex-col min-w-0">
                    <span className="truncate font-medium">{kind}</span>
                    <span className="truncate text-micro text-cream-muted">{who} · {cls}</span>
                  </div>
                </div>
                <select
                  aria-label="Start"
                  value={e.start}
                  onClick={(ev) => ev.stopPropagation()}
                  onChange={(ev) => setAnimationStartAt(i, Number(ev.target.value))}
                  className="h-6 rounded border border-border bg-surface-raised px-1 text-micro text-cream"
                >
                  {ANIMATION_STARTS.map((s, k) => <option key={s} value={k}>{s}</option>)}
                </select>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/* ── Alt Text Pane ──────────────────────────────────────────────────────── */

function AltTextPane() {
  const target = slidesUiSlice.use((s) => s.altTextTarget);
  if (!target) {
    return <p className="text-caption text-cream-muted">Select one shape or picture to give it alt text.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="slides-alt-text-box" className="text-caption text-cream-muted">
        Describe this object and its context for screen readers:
      </label>
      <textarea
        id="slides-alt-text-box"
        rows={6}
        maxLength={4096}
        value={target.value}
        onChange={(e) => updateAltTextDraft(e.target.value)}
        onBlur={() => { void commitAltText(); }}
        onKeyDown={(e) => e.stopPropagation()}
        className="w-full rounded border border-border bg-surface-raised p-2 text-caption text-cream outline-none resize-y"
      />
    </div>
  );
}

/* ── Side Panel Host ────────────────────────────────────────────────────── */

export function SlidesSidePanel() {
  const activePane = slidesUiSlice.use((s) => s.activePane);
  if (!activePane) return null;

  return (
    <OfficeSidePanel
      open
      title={panehost.paneTitle(activePane)}
      onClose={() => panehost.close()}
      widthClass="w-76"
    >
      {activePane === "format" ? <FormatShapePane /> : null}
      {activePane === "selection" ? <SelectionPane /> : null}
      {activePane === "comments" ? <CommentsPane /> : null}
      {activePane === "animation" ? <AnimationPane /> : null}
      {activePane === "alt-text" ? <AltTextPane /> : null}
    </OfficeSidePanel>
  );
}
