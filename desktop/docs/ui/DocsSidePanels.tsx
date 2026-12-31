// SPDX-License-Identifier: Apache-2.0

import { useMemo, useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { Button } from "../../src";
import { OfficeSidePanel } from "../../office-chrome";
import {
  closeDocsPanel,
  docsUiSlice,
  setDocsUi,
  type DocsPanelId,
} from "../src/docsUiStore";
import { useEd, useScope, useSlice } from "../src/scope";

const PANEL_TITLES: Record<DocsPanelId, string> = {
  outline: "Document Outline",
  pages: "Pages",
  review: "Comments & Revisions",
  versions: "Version History",
  compare: "Compare Documents",
  paragraph: "Paragraph",
  table: "Table",
  object: "Object",
  chart: "Chart",
  properties: "Document Properties",
  settings: "Settings",
  find: "Find & Replace",
};

interface OutlineHeading {
  node?: string;
  text?: string;
  level?: number;
  page?: number;
}

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function DocsSidePanels() {
  const ed = useEd();
  const scope = useScope();
  const ui = useSlice(docsUiSlice, (s) => s);
  const panel = ui.activePanel;

  // Find & Replace state
  const [findQuery, setFindQuery] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [findStatus, setFindStatus] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);

  // Review comment composer state
  const [commentText, setCommentText] = useState("");

  // Local snapshot versions
  const [versions, setVersions] = useState<Array<{ id: string; label: string; bytes: Uint8Array }>>([]);

  // Paragraph controls
  const [lineSpacing, setLineSpacing] = useState("1.15");
  const [spaceBefore, setSpaceBefore] = useState("0");
  const [spaceAfter, setSpaceAfter] = useState("8");
  const [leftIndent, setLeftIndent] = useState("0");
  const [firstIndent, setFirstIndent] = useState("0");

  // Document properties
  const [propTitle, setPropTitle] = useState("");
  const [propAuthor, setPropAuthor] = useState("");
  const [propSubject, setPropSubject] = useState("");
  const [propKeywords, setPropKeywords] = useState("");

  const headings = useMemo<OutlineHeading[]>(() => {
    if (panel !== "outline" || !ed?.doc) return [];
    try {
      const raw = (ed.doc as any).documentOutline?.();
      const parsed = typeof raw === "string" ? safeJson<OutlineHeading[]>(raw, []) : Array.isArray(raw) ? raw : [];
      return parsed;
    } catch {
      return [];
    }
  }, [panel, ed?.doc, ui.syncTick, ui.panelTick]);

  const reviewData = useMemo(() => {
    if (panel !== "review" || !ed?.doc) return { comments: [], revisions: [] };
    try {
      const data = ed.readReviewData?.();
      return data ?? { comments: [], revisions: [] };
    } catch {
      return { comments: [], revisions: [] };
    }
  }, [panel, ed, ui.syncTick, ui.panelTick]);

  if (!panel) return null;

  const doc = ed?.doc ?? null;

  const jumpToNode = (nodeId?: string) => {
    if (!nodeId || !ed) return;
    ed.selection = { anchor: { node: nodeId, offset: 0 }, focus: { node: nodeId, offset: 0 } };
    ed.drawSelection?.();
    ed.scrollCaretIntoView?.();
    ed.focusEditorSurface();
  };

  const runFind = (dir: 1 | -1 = 1) => {
    if (!doc || !findQuery) {
      setFindStatus("");
      return;
    }
    try {
      const raw = (doc as any).findMatches?.(findQuery, matchCase, wholeWord, false);
      const matches: Array<{ node?: string; start?: number; end?: number }> =
        typeof raw === "string" ? safeJson(raw, []) : Array.isArray(raw) ? raw : [];
      if (!matches.length) {
        setFindStatus("No matches");
        return;
      }
      const next = (matchIndex + dir + matches.length) % matches.length;
      setMatchIndex(next);
      const m = matches[next];
      if (m?.node != null && ed) {
        ed.selection = {
          anchor: { node: m.node, offset: m.start ?? 0 },
          focus: { node: m.node, offset: m.end ?? (m.start ?? 0) },
        };
        ed.drawSelection?.();
        ed.scrollCaretIntoView?.();
      }
      setFindStatus(`${next + 1} of ${matches.length}`);
    } catch {
      setFindStatus("Search unavailable");
    }
  };

  const runReplaceAll = async () => {
    if (!doc || !findQuery || !ed) return;
    try {
      await ed.runEdit(() => (doc as any).replaceAll(findQuery, replaceText, matchCase, wholeWord, false));
      setFindStatus("Replaced all matches");
    } catch {
      setFindStatus("Replace failed");
    }
  };

  const inputCls =
    "h-7 w-full rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2 text-[12px] text-[var(--misty-theme-text)]";
  const labelCls = "block text-[11px] font-medium text-[var(--misty-theme-text-muted)] mb-1";

  return (
    <OfficeSidePanel
      open
      title={PANEL_TITLES[panel]}
      onClose={() => closeDocsPanel(scope)}
      widthClass="w-[280px]"
    >
      {/* OUTLINE */}
      {panel === "outline" ? (
        <div className="flex flex-col gap-1">
          {headings.length === 0 ? (
            <p className="text-[12px] text-[var(--misty-theme-text-muted)]">
              Add Heading styles to build a document outline.
            </p>
          ) : (
            headings.map((h, i) => (
              <button
                key={`${h.node ?? i}`}
                type="button"
                onClick={() => jumpToNode(h.node)}
                style={{ paddingLeft: `${8 + Math.max(0, (h.level ?? 1) - 1) * 12}px` }}
                className="flex w-full items-center justify-between rounded-[5px] py-1.5 pr-2 text-left text-[12px] text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
              >
                <span className="truncate">{h.text || "(Untitled heading)"}</span>
                {h.page != null ? (
                  <span className="ml-2 shrink-0 text-[11px] text-[var(--misty-theme-text-muted)]">
                    {h.page}
                  </span>
                ) : null}
              </button>
            ))
          )}
        </div>
      ) : null}

      {/* PAGES */}
      {panel === "pages" ? (
        <div className="flex flex-col gap-2">
          {(ed?.pages ?? []).map((p, idx) => (
            <button
              key={p.pageNumber ?? idx}
              type="button"
              onClick={() => {
                const vp = scope.surface.viewport;
                const el = p.wrap as HTMLElement | null;
                if (el?.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
                else if (vp) vp.scrollTop = idx * 960;
              }}
              className="flex items-center justify-between rounded-[6px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-3 py-2 text-[12px] text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
            >
              <span>Page {idx + 1}</span>
              <span className="text-[11px] text-[var(--misty-theme-text-muted)]">
                {Math.round((p.wTwip || 12240) / 1440 * 10) / 10}″ ×{" "}
                {Math.round((p.hTwip || 15840) / 1440 * 10) / 10}″
              </span>
            </button>
          ))}
          {(!ed?.pages || ed.pages.length === 0) ? (
            <p className="text-[12px] text-[var(--misty-theme-text-muted)]">No pages rendered yet.</p>
          ) : null}
        </div>
      ) : null}

      {/* REVIEW (Comments & Revisions) */}
      {panel === "review" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className={labelCls}>Add comment at selection</label>
            <textarea
              rows={2}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment…"
              className="w-full rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] p-2 text-[12px] text-[var(--misty-theme-text)]"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="primary"
                disabled={!doc || !ed?.selection || !commentText.trim()}
                onClick={async () => {
                  if (!doc || !ed?.selection || !commentText.trim()) return;
                  const author = String(ed.settings?.reviewerName || "Author");
                  await ed.runToolbarEdit((a, b, c, d) =>
                    (doc as any).addComment(a, b, c, d, author, commentText.trim(), new Date().toISOString()),
                  );
                  setCommentText("");
                }}
              >
                <Plus size={12} strokeWidth={1.75} className="mr-1" />
                Comment
              </Button>
            </div>
          </div>

          <div className="border-t border-[var(--misty-theme-border)] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--misty-theme-text-muted)]">
                Comments ({reviewData.comments.length})
              </span>
            </div>
            {reviewData.comments.length === 0 ? (
              <p className="text-[12px] text-[var(--misty-theme-text-muted)]">No comments yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {reviewData.comments.map((c: any, idx: number) => (
                  <div
                    key={String(c.id ?? idx)}
                    className="rounded-[6px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] p-2.5 text-[12px]"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[var(--misty-theme-text-bright)]">
                        {String(c.author || "Author")}
                      </span>
                      <button
                        type="button"
                        title="Delete comment"
                        onClick={() => {
                          if (doc && c.id) void ed?.runEdit(() => (doc as any).deleteComment(String(c.id)));
                        }}
                        className="rounded p-0.5 text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)]"
                      >
                        <Trash2 size={12} strokeWidth={1.75} />
                      </button>
                    </div>
                    <p className="text-[var(--misty-theme-text)]">{String(c.text || "")}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--misty-theme-border)] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--misty-theme-text-muted)]">
                Tracked Changes ({reviewData.revisions.length})
              </span>
              {reviewData.revisions.length > 0 ? (
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="quiet"
                    onClick={() => doc && void ed?.runEdit(() => doc.decideAllRevisions(true))}
                  >
                    Accept all
                  </Button>
                  <Button
                    size="sm"
                    variant="quiet"
                    onClick={() => doc && void ed?.runEdit(() => doc.decideAllRevisions(false))}
                  >
                    Reject all
                  </Button>
                </div>
              ) : null}
            </div>
            {reviewData.revisions.length === 0 ? (
              <p className="text-[12px] text-[var(--misty-theme-text-muted)]">No tracked changes.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {reviewData.revisions.map((r: any, idx: number) => (
                  <div
                    key={String(r.id ?? idx)}
                    className="rounded-[6px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] p-2.5 text-[12px]"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[var(--misty-theme-text-bright)]">
                        {String(r.kind || "Change")} · {String(r.author || "Author")}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          title="Accept"
                          onClick={() => doc && r.id && void ed?.runEdit(() => (doc as any).decideRevision(String(r.id), true))}
                          className="rounded p-1 hover:bg-[var(--misty-theme-hover)]"
                        >
                          <Check size={12} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          title="Reject"
                          onClick={() => doc && r.id && void ed?.runEdit(() => (doc as any).decideRevision(String(r.id), false))}
                          className="rounded p-1 hover:bg-[var(--misty-theme-hover)]"
                        >
                          <X size={12} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                    {r.text ? (
                      <p className="truncate text-[11px] text-[var(--misty-theme-text-muted)]">
                        {String(r.text)}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* FIND & REPLACE */}
      {panel === "find" ? (
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelCls}>Find</label>
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") runFind(e.shiftKey ? -1 : 1);
              }}
              placeholder="Search document…"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Replace with</label>
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Replacement text…"
              className={inputCls}
            />
          </div>
          <div className="flex items-center gap-3 text-[12px]">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} />
              Match case
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} />
              Whole word
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => runFind(-1)}>
              Previous
            </Button>
            <Button size="sm" variant="secondary" onClick={() => runFind(1)}>
              Next
            </Button>
            <Button size="sm" variant="primary" onClick={() => { void runReplaceAll(); }}>
              Replace all
            </Button>
          </div>
          {findStatus ? (
            <div className="text-[11px] text-[var(--misty-theme-text-muted)]">{findStatus}</div>
          ) : null}
        </div>
      ) : null}

      {/* VERSIONS */}
      {panel === "versions" ? (
        <div className="flex flex-col gap-3">
          <Button
            size="sm"
            variant="primary"
            disabled={!doc}
            onClick={() => {
              if (!doc) return;
              try {
                const bytes = (doc as any).saveDocxBytes?.() ?? new Uint8Array();
                const label = `Snapshot ${new Date().toLocaleTimeString()}`;
                setVersions((prev) => [{ id: String(Date.now()), label, bytes }, ...prev]);
              } catch {
                ed?.setStatus("Could not capture version snapshot.", "error");
              }
            }}
          >
            Save Snapshot
          </Button>
          {versions.length === 0 ? (
            <p className="text-[12px] text-[var(--misty-theme-text-muted)]">
              Save snapshots as you edit to restore earlier versions.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-[6px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2.5 py-2 text-[12px]"
                >
                  <span className="truncate">{v.label}</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (ed && v.bytes.length > 0) void ed.openBytes(v.bytes, ed.currentName);
                    }}
                  >
                    Restore
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* COMPARE */}
      {panel === "compare" ? (
        <div className="flex flex-col gap-3">
          <p className="text-[12px] text-[var(--misty-theme-text-muted)]">
            Choose another `.docx` file to compare against the current document and mark differences as tracked changes.
          </p>
          <input
            type="file"
            accept=".docx"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file || !doc || !ed) return;
              void file.arrayBuffer().then(async (buf) => {
                try {
                  await ed.runEdit(() =>
                    (doc as any).applyDiffAsRevisions(
                      new Uint8Array(buf),
                      String(ed.settings?.reviewerName || "Comparison"),
                      new Date().toISOString(),
                    ),
                  );
                  ed.setStatus(`Compared against ${file.name}.`);
                } catch {
                  ed.setStatus("Could not compare document.", "error");
                }
              });
            }}
            className="text-[12px] text-[var(--misty-theme-text)]"
          />
        </div>
      ) : null}

      {/* PARAGRAPH */}
      {panel === "paragraph" ? (
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelCls}>Alignment</label>
            <div className="grid grid-cols-4 gap-1">
              {(["left", "center", "right", "justify"] as const).map((a) => (
                <Button
                  key={a}
                  size="sm"
                  variant={ui.fmt.align === a ? "primary" : "secondary"}
                  onClick={() => ed?.applyParagraphAlign?.(a)}
                >
                  {a[0].toUpperCase() + a.slice(1)}
                </Button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Line spacing</label>
              <input value={lineSpacing} onChange={(e) => setLineSpacing(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Space before (pt)</label>
              <input value={spaceBefore} onChange={(e) => setSpaceBefore(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Space after (pt)</label>
              <input value={spaceAfter} onChange={(e) => setSpaceAfter(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Left indent (in)</label>
              <input value={leftIndent} onChange={(e) => setLeftIndent(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>First-line (in)</label>
              <input value={firstIndent} onChange={(e) => setFirstIndent(e.target.value)} className={inputCls} />
            </div>
          </div>
          <Button
            size="sm"
            variant="primary"
            disabled={!doc || !ed?.selection}
            onClick={async () => {
              if (!doc || !ed) return;
              const ls = Math.round((Number(lineSpacing) || 1.15) * 240);
              const sb = Math.round((Number(spaceBefore) || 0) * 20);
              const sa = Math.round((Number(spaceAfter) || 0) * 20);
              const li = Math.round((Number(leftIndent) || 0) * 1440);
              const fi = Math.round((Number(firstIndent) || 0) * 1440);
              await ed.runToolbarEdit((a, b, c, d) =>
                (doc as any).setParagraphSpacing?.(a, b, c, d, sb, sa, ls, "auto") ??
                (doc as any).setParagraphIndent?.(a, b, c, d, li, 0, fi),
              );
            }}
          >
            Apply Spacing
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "tabStops" } }, scope)}>
            Tab Stops…
          </Button>
        </div>
      ) : null}

      {/* TABLE */}
      {panel === "table" ? (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => doc && void ed?.runNodeEdit((n) => doc.insertRow(n, false))}>
              Row above
            </Button>
            <Button size="sm" variant="secondary" onClick={() => doc && void ed?.runNodeEdit((n) => doc.insertRow(n, true))}>
              Row below
            </Button>
            <Button size="sm" variant="secondary" onClick={() => doc && void ed?.runNodeEdit((n) => doc.insertColumn(n, false))}>
              Col left
            </Button>
            <Button size="sm" variant="secondary" onClick={() => doc && void ed?.runNodeEdit((n) => doc.insertColumn(n, true))}>
              Col right
            </Button>
            <Button size="sm" variant="quiet" onClick={() => doc && void ed?.runNodeEdit((n) => doc.deleteRow(n))}>
              Delete row
            </Button>
            <Button size="sm" variant="quiet" onClick={() => doc && void ed?.runNodeEdit((n) => doc.deleteColumn(n))}>
              Delete col
            </Button>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "splitCell" } }, scope)}>
            Split Cell…
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "tableBorders" } }, scope)}>
            Borders & Shading…
          </Button>
        </div>
      ) : null}

      {/* OBJECT */}
      {panel === "object" ? (
        <div className="flex flex-col gap-2">
          <p className="text-[12px] text-[var(--misty-theme-text-muted)]">
            Adjust selected object layout, wrapping, shadows, and accessibility text.
          </p>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "objectLayout" } }, scope)}>
            Size & Wrapping…
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "shapeShadow" } }, scope)}>
            Shadow…
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "altText" } }, scope)}>
            Alt Text…
          </Button>
        </div>
      ) : null}

      {/* CHART */}
      {panel === "chart" ? (
        <div className="flex flex-col gap-2">
          <p className="text-[12px] text-[var(--misty-theme-text-muted)]">
            Edit chart series, categories, and values.
          </p>
          <Button size="sm" variant="primary" onClick={() => setDocsUi({ modal: { kind: "chartData" } }, scope)}>
            Edit Chart Data…
          </Button>
        </div>
      ) : null}

      {/* PROPERTIES */}
      {panel === "properties" ? (
        <div className="flex flex-col gap-2.5">
          <div>
            <label className={labelCls}>Title</label>
            <input value={propTitle} onChange={(e) => setPropTitle(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Author</label>
            <input value={propAuthor} onChange={(e) => setPropAuthor(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Subject</label>
            <input value={propSubject} onChange={(e) => setPropSubject(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Keywords</label>
            <input value={propKeywords} onChange={(e) => setPropKeywords(e.target.value)} className={inputCls} />
          </div>
          <Button
            size="sm"
            variant="primary"
            disabled={!doc}
            onClick={() => {
              if (!doc) return;
              try {
                (doc as any).setDocumentProperties?.(
                  JSON.stringify({ title: propTitle, creator: propAuthor, subject: propSubject, keywords: propKeywords }),
                );
                ed?.setStatus("Document properties updated.");
              } catch {
                ed?.setStatus("Could not update properties.", "error");
              }
            }}
          >
            Save Properties
          </Button>
        </div>
      ) : null}

      {/* SETTINGS */}
      {panel === "settings" ? (
        <div className="flex flex-col gap-3 text-[12px]">
          <label className="flex items-center justify-between">
            <span>Dark page canvas</span>
            <input
              type="checkbox"
              checked={ui.fmt.darkDoc}
              onChange={() => ed?.toggleDarkDoc?.()}
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Show formatting marks</span>
            <input
              type="checkbox"
              checked={ui.fmt.formattingMarks}
              onChange={() => ed?.toggleFormattingMarks?.()}
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Multiple pages side by side</span>
            <input
              type="checkbox"
              checked={ui.fmt.multiPage}
              onChange={() => ed?.toggleMultiPage?.()}
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Spell check</span>
            <input
              type="checkbox"
              checked={Boolean(ed?.settings?.spellCheck ?? true)}
              onChange={(e) => {
                if (!ed) return;
                ed.settings = { ...ed.settings, spellCheck: e.target.checked };
                ed.saveSettings?.();
              }}
            />
          </label>
          <div>
            <label className={labelCls}>Reviewer name</label>
            <input
              value={String(ed?.settings?.reviewerName ?? "")}
              onChange={(e) => {
                if (!ed) return;
                ed.settings = { ...ed.settings, reviewerName: e.target.value };
                ed.saveSettings?.();
              }}
              placeholder="Your name"
              className={inputCls}
            />
          </div>
          <Button size="sm" variant="secondary" onClick={() => setDocsUi({ modal: { kind: "autocorrect" } }, scope)}>
            AutoCorrect Options…
          </Button>
        </div>
      ) : null}
    </OfficeSidePanel>
  );
}
