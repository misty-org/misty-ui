// SPDX-License-Identifier: Apache-2.0

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "../../src/controls/Button";
import { chromeSlice, useScope } from "../src/scope";
import { slidesUiSlice, type OutlineSlideData } from "../src/slidesUiStore";
import * as slides from "../src/editor.slides";
import * as build from "../src/editor.build";
import * as sections from "../src/editor.sections";
import * as views from "../src/editor.views";
import * as notes from "../src/editor.notes";
import * as menus from "../src/editor.menus";
import { openFilePicker } from "../src/editor.files";
import { chooseCommentAction } from "../src/editor.comments";
import { run } from "../src/commands";
import { SlidesSidePanel } from "./SlidesSidePanel";

const THUMB_KEY_STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

function OutlineRow({ slide, isCurrent }: { slide: OutlineSlideData; isCurrent: boolean }) {
  const [title, setTitle] = useState(slide.title ?? "");
  const [body, setBody] = useState(slide.body ?? "");
  const savedTitle = useRef(slide.title ?? "");
  const savedBody = useRef(slide.body ?? "");

  useEffect(() => {
    setTitle(slide.title ?? "");
    savedTitle.current = slide.title ?? "";
    setBody(slide.body ?? "");
    savedBody.current = slide.body ?? "";
  }, [slide.title, slide.body]);

  if (slide.error) {
    return <li className="rounded border border-border p-3 text-caption text-cream-muted">{slide.error}</li>;
  }

  return (
    <li
      className={
        isCurrent
          ? "flex gap-3 rounded-md border border-border-strong bg-white/[0.06] p-3"
          : "flex gap-3 rounded-md border border-border bg-surface-raised p-3"
      }
    >
      <span className="w-6 text-right text-caption font-medium text-cream-muted pt-1">{slide.index + 1}</span>
      <div className="flex flex-1 flex-col gap-2 min-w-0">
        {slide.title !== null ? (
          <input
            type="text"
            value={title}
            placeholder="Click to add title"
            aria-label={`Slide ${slide.index + 1} title`}
            spellCheck={false}
            onFocus={() => slides.go(slide.index)}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
              if (e.key === "Escape") { setTitle(savedTitle.current); (e.target as HTMLInputElement).blur(); }
            }}
            onBlur={() => {
              if (title === savedTitle.current) return;
              void views.commitOutlineField(slide.index, slide.part, slide.titleNode, true, title).then((ok) => {
                if (ok) savedTitle.current = title;
                else setTitle(savedTitle.current);
              });
            }}
            className="w-full rounded border border-border bg-transparent px-2 py-1 text-body font-semibold text-cream outline-none"
          />
        ) : (
          <span className="text-micro text-cream-muted">(no title placeholder)</span>
        )}
        {slide.body !== null ? (
          <textarea
            rows={Math.max(1, body.split("\n").length)}
            value={body}
            placeholder="Click to add text"
            aria-label={`Slide ${slide.index + 1} text`}
            spellCheck={false}
            onFocus={() => slides.go(slide.index)}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") { setBody(savedBody.current); (e.target as HTMLTextAreaElement).blur(); }
            }}
            onBlur={() => {
              if (body === savedBody.current) return;
              void views.commitOutlineField(slide.index, slide.part, slide.bodyNode, false, body).then((ok) => {
                if (ok) savedBody.current = body;
                else setBody(savedBody.current);
              });
            }}
            className="w-full rounded border border-border bg-transparent px-2 py-1 text-caption text-cream outline-none resize-none"
          />
        ) : null}
      </div>
    </li>
  );
}

function NotesEditorPane() {
  const scope = useScope();
  const paragraphs = slidesUiSlice.use((s) => s.notesParagraphs);
  const caret = slidesUiSlice.use((s) => s.notesCaret);
  const version = slidesUiSlice.use((s) => s.notesVersion);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const onBeforeInput = (e: Event) => notes.handleNotesBeforeInput(e as InputEvent);
    el.addEventListener("beforeinput", onBeforeInput);
    return () => el.removeEventListener("beforeinput", onBeforeInput);
  }, []);

  useLayoutEffect(() => {
    if (caret) notes.placeNotesCaret(caret[0], caret[1]);
  }, [caret, version]);

  const isEmpty = paragraphs.length === 0 || (paragraphs.length === 1 && paragraphs[0].every(([t]) => !t));
  let offset = 0;

  return (
    <section className="flex-none h-24 border-t border-border bg-surface-raised overflow-y-auto px-4 py-2" aria-label="Notes">
      <div
        ref={(el) => {
          boxRef.current = el;
          scope.surface.notesBox = el;
        }}
        id="notes-text"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        role="textbox"
        aria-multiline="true"
        aria-label="Notes"
        data-placeholder="Click to add speaker notes"
        onCompositionStart={() => notes.handleNotesCompositionStart()}
        onCompositionEnd={(e) => notes.handleNotesCompositionEnd(e.data)}
        onKeyDown={(e) => notes.handleNotesKeyDown(e.nativeEvent)}
        onFocus={() => notes.handleNotesFocus()}
        className={`notes-edit min-h-full text-caption text-cream outline-none ${isEmpty ? "is-empty" : ""}`}
      >
        {paragraphs.map((runs, pi) => {
          const paraStart = offset;
          const spans = runs.map(([text, bits], ri) => {
            const start = offset;
            const charLen = Array.from(text).length;
            offset += charLen;
            if (!text) return null;
            const cls = [
              bits & 1 ? "font-bold" : "",
              bits & 2 ? "italic" : "",
              bits & 4 ? "underline" : "",
            ].filter(Boolean).join(" ");
            return (
              <span key={ri} data-start={start} data-len={charLen} className={cls || undefined}>
                {text.replaceAll("\u000b", "\n")}
              </span>
            );
          }).filter(Boolean);
          const paraEnd = offset;
          offset += 1;
          return (
            <div key={pi} className="np-para" data-start={paraStart} data-end={paraEnd}>
              {spans.length ? spans : <br />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Workspace() {
  const scope = useScope();
  const notesOpen = chromeSlice.use((s) => s.notesOpen);
  const thumbCount = slidesUiSlice.use((s) => s.thumbCount);
  const currentSlide = slidesUiSlice.use((s) => s.currentSlide);
  const thumbAspectRatio = slidesUiSlice.use((s) => s.thumbAspectRatio);
  const thumbUrls = slidesUiSlice.use((s) => s.thumbUrls);
  const hiddenSlides = slidesUiSlice.use((s) => s.hiddenSlides);
  const sectionList = slidesUiSlice.use((s) => s.sections);
  const collapsedSections = slidesUiSlice.use((s) => s.collapsedSections);
  const viewMode = slidesUiSlice.use((s) => s.viewMode);
  const notesPage = slidesUiSlice.use((s) => s.notesPage);
  const outlineSlides = slidesUiSlice.use((s) => s.outlineSlides);
  const emptyState = slidesUiSlice.use((s) => s.emptyState);
  const slideFrameVisible = slidesUiSlice.use((s) => s.slideFrameVisible);
  const dropActive = slidesUiSlice.use((s) => s.dropActive);
  const zoomed = slidesUiSlice.use((s) => s.zoomed);
  const commentThreads = slidesUiSlice.use((s) => s.commentThreads);
  const activeCommentId = slidesUiSlice.use((s) => s.activeCommentId);
  const commentSlideWidth = slidesUiSlice.use((s) => s.commentSlideWidth);
  const commentSlideHeight = slidesUiSlice.use((s) => s.commentSlideHeight);

  const paneRef = useRef<HTMLElement>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  // Lazy-render thumbnails as they scroll into view
  useEffect(() => {
    const list = scope.surface.thumbs;
    const root = paneRef.current;
    if (!list || !root || thumbCount === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const idx = Number((en.target as HTMLElement).dataset.index);
          if (Number.isInteger(idx)) {
            observer.unobserve(en.target);
            slides.requestThumb(idx);
          }
        }
      },
      { root, rootMargin: "400px 0px" },
    );
    for (const child of Array.from(list.children)) {
      observer.observe(child);
    }
    return () => observer.disconnect();
  }, [scope, thumbCount, viewMode]);

  const collapsedSet = new Set(collapsedSections);
  const hiddenBySection = new Set<number>();
  sectionList.forEach((sec, k) => {
    if (!collapsedSet.has(sec.first)) return;
    const end = k + 1 < sectionList.length ? sectionList[k + 1].first : thumbCount;
    for (let i = sec.first + 1; i < end; i++) hiddenBySection.add(i);
  });

  const isSorter = viewMode === "sorter";

  return (
    <main className="workspace flex-1 min-h-0 flex overflow-hidden">
      <nav
        ref={paneRef}
        aria-label="Slides"
        className={
          isSorter
            ? "flex-1 overflow-y-auto bg-surface p-6"
            : "flex-none w-[212px] overflow-y-auto overflow-x-hidden border-r border-border bg-surface-raised"
        }
      >
        <ol
          ref={(el) => { scope.surface.thumbs = el; }}
          id="thumbs"
          role="listbox"
          aria-label="Slides"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Delete" || e.key === "Backspace") && thumbCount > 0) {
              e.preventDefault();
              e.stopPropagation();
              run("home.delete-slide");
              return;
            }
            const step = THUMB_KEY_STEPS[e.key];
            if (step && thumbCount > 0) {
              e.preventDefault();
              e.stopPropagation();
              slides.go(currentSlide + step);
            }
          }}
          className={
            isSorter
              ? "grid grid-cols-[repeat(auto-fill,minmax(196px,1fr))] gap-4 outline-none"
              : "flex flex-col gap-1.5 py-2.5 pr-2.5 pl-1 outline-none"
          }
        >
          {Array.from({ length: thumbCount }, (_, i) => {
            if (hiddenBySection.has(i)) return null;
            const secIdx = sectionList.findIndex((s) => s.first === i);
            const sec = secIdx >= 0 ? sectionList[secIdx] : null;
            const secShut = sec ? collapsedSet.has(sec.first) : false;
            const secEnd = sec ? (secIdx + 1 < sectionList.length ? sectionList[secIdx + 1].first : thumbCount) : 0;
            const isSelected = i === currentSlide;
            const isHidden = Boolean(hiddenSlides[i]);
            const url = thumbUrls[i];
            return (
              <li
                key={i}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                aria-label={isHidden ? `Slide ${i + 1}, hidden` : `Slide ${i + 1}`}
                draggable
                onDragStart={() => setDragFrom(i)}
                onDragOver={(e) => { if (dragFrom !== null) e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFrom !== null && dragFrom !== i) void build.moveSlide(dragFrom, i);
                  setDragFrom(null);
                }}
                onDragEnd={() => setDragFrom(null)}
                onClick={() => slides.go(i)}
                onDoubleClick={() => { if (isSorter) { slides.go(i); views.setView("normal"); } }}
                onContextMenu={(e) => menus.openThumbContextMenu(e.nativeEvent, i)}
                className="thumb flex flex-col gap-1 cursor-pointer select-none"
              >
                {sec ? (
                  <button
                    type="button"
                    aria-expanded={!secShut}
                    onClick={(e) => { e.stopPropagation(); sections.toggleSection(sec.first); }}
                    onDoubleClick={(e) => { e.stopPropagation(); sections.renameSectionAt(secIdx); }}
                    className="ml-6 truncate rounded px-1.5 py-0.5 text-left text-micro font-medium text-cream-muted hover:bg-white/[0.06] hover:text-cream"
                  >
                    {secShut ? "▸" : "▾"} {sec.name} ({secEnd - sec.first})
                  </button>
                ) : null}
                <div className="flex items-start gap-1.5">
                  <span
                    className={`w-6 flex-none text-right text-micro pt-0.5 ${
                      isSelected ? "font-semibold text-cream" : "text-cream-muted"
                    } ${isHidden ? "line-through" : ""}`}
                  >
                    {i + 1}
                  </span>
                  <span
                    className={`relative block flex-1 overflow-hidden rounded-sm bg-white border transition-shadow ${
                      isSelected
                        ? "border-cream ring-1 ring-cream"
                        : "border-border hover:border-border-strong"
                    }`}
                    style={{ aspectRatio: thumbAspectRatio }}
                  >
                    {url ? (
                      <img
                        src={url}
                        alt=""
                        draggable={false}
                        className={`block h-full w-full ${isHidden ? "opacity-45" : "opacity-100"}`}
                      />
                    ) : null}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>

      {!isSorter ? (
        <div className="stage-col flex-1 min-w-0 flex flex-col overflow-hidden">
          {viewMode === "outline" ? (
            <section className="flex-1 overflow-y-auto p-6 bg-surface" aria-label="Outline">
              <ol className="mx-auto max-w-2xl flex flex-col gap-3">
                {outlineSlides.map((s) => (
                  <OutlineRow key={s.index} slide={s} isCurrent={s.index === currentSlide} />
                ))}
              </ol>
            </section>
          ) : viewMode === "notes" ? (
            <section className="flex-1 overflow-y-auto p-6 bg-surface flex justify-center" aria-label="Notes Page">
              <div className="flex flex-col gap-4 w-full max-w-2xl rounded-lg border border-border bg-surface-raised p-6 h-fit">
                {notesPage?.imgUrl ? (
                  <img src={notesPage.imgUrl} alt={`Slide ${currentSlide + 1}`} className="w-full rounded border border-border bg-white shadow" />
                ) : null}
                <p className={`text-body whitespace-pre-wrap ${notesPage?.empty ? "text-cream-muted italic" : "text-cream"}`}>
                  {notesPage?.error ?? notesPage?.notes ?? "Loading…"}
                </p>
              </div>
            </section>
          ) : (
            <section
              ref={(el) => { scope.surface.stage = el; }}
              id="stage"
              tabIndex={0}
              aria-label="Slide"
              aria-roledescription="slide"
              onContextMenu={(e) => menus.openStageContextMenu(e.nativeEvent)}
              className={`stage relative flex-1 min-h-0 flex items-center justify-center overflow-hidden outline-none ${zoomed ? "is-zoomed" : ""}`}
            >
              <div
                ref={(el) => { scope.surface.slideFrame = el; }}
                id="slide-frame"
                hidden={!slideFrameVisible}
                className="slide-frame"
              >
                <img
                  ref={(el) => { scope.surface.slideImg = el; }}
                  id="slide-img"
                  className="slide-img block h-full w-full select-none"
                  alt=""
                  draggable={false}
                />
                {commentThreads.length > 0 && commentSlideWidth > 0 && commentSlideHeight > 0 ? (
                  <div className="pointer-events-none absolute inset-0 z-10">
                    {commentThreads.map((t, idx) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-label={`Comment ${idx + 1} by ${t.author?.name || "Author"}`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); chooseCommentAction(t.id); }}
                        style={{
                          left: `${Math.min(97, ((t.x ?? 0) / commentSlideWidth) * 100)}%`,
                          top: `${Math.min(95, ((t.y ?? 0) / commentSlideHeight) * 100)}%`,
                        }}
                        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border shadow transition-transform hover:scale-110 ${
                          t.id === activeCommentId
                            ? "border-cream bg-cream text-canvas"
                            : "border-border-strong bg-surface-overlay text-cream"
                        } ${t.resolved ? "opacity-50" : ""}`}
                      >
                        <MessageSquare size={12} strokeWidth={1.75} />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {emptyState ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-surface-raised p-8 text-center max-w-sm">
                  <h1 className="text-body font-semibold text-cream">Open a presentation</h1>
                  <p className="text-caption text-cream-muted">
                    Choose a PowerPoint file, or drop one here. Everything runs locally and is never uploaded.
                  </p>
                  <Button size="sm" variant="primary" onClick={openFilePicker}>Open a file…</Button>
                </div>
              ) : null}

              {dropActive ? (
                <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/45">
                  <span className="rounded-lg border border-border-strong bg-surface-overlay px-4 py-2 text-body font-medium text-cream shadow">
                    Drop to open
                  </span>
                </div>
              ) : null}
            </section>
          )}

          {notesOpen && viewMode === "normal" ? <NotesEditorPane /> : null}
        </div>
      ) : null}

      <SlidesSidePanel />
    </main>
  );
}
