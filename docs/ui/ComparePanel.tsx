// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { compareHooks, compareSlice, PARSING, type CompareBody, type CompareNote } from "../src/compare_documents";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";

function ActionButton({ text, action, primary = false, disabled, title, onClick }: { text: string; action: string; primary?: boolean; disabled?: boolean; title?: string; onClick: () => void }) {
  return (
    <button type="button" className={primary ? "dialog-button dialog-button-primary" : "dialog-button"} data-compare-action={action} disabled={disabled} title={title} onClick={onClick}>
      {text}
    </button>
  );
}

function Notes({ title, notes }: { title: string; notes: readonly CompareNote[] }) {
  if (notes.length === 0) return null;
  return (
    <>
      <p className="muted">{title}</p>
      <ul className="compare-list">
        {notes.map((note, at) => (
          <li key={at} data-compare-finding={note.attribute === "finding" ? note.code : undefined} data-compare-unmarked={note.attribute === "unmarked" ? note.code : undefined}>
            {note.text}
          </li>
        ))}
      </ul>
    </>
  );
}

function Body({ body }: { body: CompareBody }) {
  const { t } = useT();
  const scope = useScope();
  const hooks = compareHooks(scope);
  const navRoot = useElementRef("compareNav");
  switch (body.kind) {
    case "empty":
      return null;
    case "chooser":
      return (
        <>
          <p className="muted">{t("compare.intro")}</p>
          <ActionButton text={t("compare.chooseFile")} action="choose-file" primary disabled={body.disabled} title={body.title ?? undefined} onClick={() => hooks.chooseFile()} />
          <p className="muted">{t("compare.showsOnPage")}</p>
        </>
      );
    case "progress":
      return (
        <>
          <p>{body.phase === PARSING ? t("compare.parsing") : t("compare.comparing")}</p>
          {body.total > 0 ? <progress max={body.total} value={Math.min(body.done, body.total)} data-compare-progress={body.phase} /> : <progress data-compare-progress={body.phase} />}
          <ActionButton text={t("compare.cancel")} action="cancel" onClick={() => hooks.cancel()} />
        </>
      );
    case "message":
      return <p className={body.muted ? "muted" : undefined}>{body.text}</p>;
    case "view": {
      const details = [...body.unmarked, ...body.findings];
      return (
        <>
          <p className="compare-heading" data-compare-view="">
            {body.heading}
          </p>
          <p className="muted">{t("compare.viewReadOnly")}</p>
          <div ref={navRoot} />
          {body.changes.length > 0 ? (
            <ol className="compare-changes">
              {body.changes.map((change, at) => (
                <li key={at}>
                  <button type="button" className={at === body.current ? "compare-change is-current" : "compare-change"} data-diff-kind={change.diffKind} onClick={() => hooks.change(at)}>
                    <span className="compare-change-kind">{change.label}</span>
                    <span className="compare-change-text">{change.text}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p>{t("compare.identical")}</p>
          )}
          <div className="compare-actions">
            {body.keep ? <ActionButton text={t("compare.keep")} action="keep" primary onClick={() => hooks.keep()} /> : null}
            <ActionButton text={t("compare.swap")} action="swap" onClick={() => hooks.swap()} />
            <ActionButton text={t("compare.closeView")} action="close" onClick={() => hooks.closeAll()} />
          </div>
          {details.length > 0 ? (
            <details className="compare-details">
              <summary>{t("diffCanvas.details")}</summary>
              <Notes title={t("compare.unmarkedTitle")} notes={body.unmarked} />
              <Notes title={t("compare.findingsTitle")} notes={body.findings} />
            </details>
          ) : null}
        </>
      );
    }
    case "kept":
      return (
        <>
          <p>{body.against}</p>
          {body.refused ? (
            <p data-compare-refused={body.refused.code}>{body.refused.message}</p>
          ) : (
            <>
              <p data-compare-marked="">{t("compare.marked")}</p>
              <p className="muted">{t("compare.reviewNav")}</p>
              <Notes title={t("compare.unmarkedTitle")} notes={body.unmarked} />
            </>
          )}
        </>
      );
  }
}

/** `editor.html` line 4673: the Compare panel, from `compareSlice` (`compare_documents.ts`). */
export function ComparePanel() {
  const { t } = useT();
  const scope = useScope();
  const hooks = compareHooks(scope);
  const open = useSlice(compareSlice, (s) => s.open);
  const body = useSlice(compareSlice, (s) => s.body);
  const file = useElementRef<HTMLInputElement>("compareFile");
  return (
    <aside id="comparePanel" className="side-panel compare-panel" hidden={!open} aria-label={t("ui.compareDocuments.label2")}>
      <div className="panel-head">
        <span className="panel-title">{t("comparePanel.compare")}</span>{" "}
        <button id="compareClose" type="button" className="panel-close" title={t("comparePanel.closeCompare.title")} aria-label={t("comparePanel.closeCompare.label")} onClick={() => hooks.closeAll()}>
          <span className="ms" aria-hidden="true">
            close
          </span>
        </button>
      </div>
      <div id="compareBody" className="panel-body compare-body">
        <Body body={body} />
      </div>
      <input
        ref={file}
        id="compareFile"
        type="file"
        accept=".docx,.odt,.rtf,.json,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,application/rtf,text/rtf,application/json,text/plain"
        hidden
        onChange={(e) => {
          const chosen = e.currentTarget.files?.[0] ?? null;
          e.currentTarget.value = "";
          hooks.fileChosen(chosen);
        }}
      />
    </aside>
  );
}
