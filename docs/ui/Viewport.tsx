// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type CSSProperties } from "react";
import { controlProps, useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { engineBootHooks, engineBootSlice } from "../src/engine_boot";
import { fileOpenSlice } from "../src/editor_file_open";
import { reviewLiveSlice } from "../src/viewport_wiring";
import { A11yDocument } from "./A11yDocument";
import { ReviewSidebar } from "./ReviewSidebar";
import { Ruler } from "./Ruler";

/** The margin's "Add a comment" button: `review.comment`'s third face, its enablement and tooltip from
 *  `controlSlice`, shown by the review margin. */
function ReviewMarginComment() {
  const { t } = useT();
  const control = useControl<HTMLButtonElement>("reviewMarginComment");
  const handOver = useElementRef<HTMLButtonElement>("reviewMarginComment");
  const controlRef = control.ref;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      controlRef(element);
      handOver(element);
    },
    [controlRef, handOver],
  );
  const title = t("reviewMarginComment.addComment.title");
  const shown = controlProps(control.state, { title });
  return (
    <button
      ref={ref}
      id="reviewMarginComment"
      type="button"
      className="review-margin-add"
      hidden={shown.hidden ?? true}
      disabled={shown.disabled}
      title={shown.title}
      data-enabled-title={title}
      aria-label={t("reviewMarginComment.addCommentOnSelectedText.label")}
    >
      <span className="ms" aria-hidden="true">
        add_comment
      </span>
    </button>
  );
}

/** `editor.html` line 4519. The boot splash and failure card are `engine_boot.ts`'s, the drop overlay
 *  `editor_file_open.ts`'s; the live region's words come from `reviewLiveSlice` (`viewport_wiring.ts`). */
export function Viewport() {
  const { t } = useT();
  const live = useSlice(reviewLiveSlice, (state) => state.text);
  const scope = useScope();
  const boot = useSlice(engineBootSlice, (state) => state);
  const dropHidden = useSlice(fileOpenSlice, (state) => state.dropHidden);
  const progressStyle = boot.fraction === null ? undefined : ({ "--boot-progress": String(boot.fraction) } as CSSProperties);
  return (
    <main ref={useElementRef("viewport")} id="viewport" className="viewport">
      <div id="bootSplash" className="boot-splash" hidden={boot.splashHidden}>
        <div className="boot-sheet" aria-hidden="true">
          <span className="boot-line boot-line-title" />
          <span className="boot-line" />
          <span className="boot-line" />
          <span className="boot-line boot-line-short" />
          <span className="boot-line" />
          <span className="boot-line" />
          <span className="boot-line boot-line-short" />
        </div>
        <div className="boot-status">
          <div id="bootProgress" className="boot-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-label={t("bootSplash.loadingEditor.label")} data-state={boot.progress} aria-valuenow={boot.valueNow ?? undefined} style={progressStyle}>
            <span className="boot-progress-fill" />
          </div>
          {" "}
          <p className="boot-caption" aria-hidden="true">
            <span className="boot-caption-engine">{t("bootSplash.loadingEditor")}</span>
            {" "}
            <span className="boot-caption-document">{t("bootSplash.openingDocument")}</span>
            {" "}
            <span id="bootPercent" className="boot-percent">
              {boot.percent}
            </span>
          </p>
        </div>
      </div>
      <div id="bootFailure" className="boot-failure" role="alert" hidden={!boot.failureShown}>
        <section className="boot-failure-card">
          <span className="ms boot-failure-icon" aria-hidden="true">
            cloud_off
          </span>
          {" "}
          <h2 className="boot-failure-title">{t("bootFailure.title")}</h2>
          {" "}
          <p className="boot-failure-body">{t("bootFailure.body")}</p>
          {" "}
          <button ref={useElementRef<HTMLButtonElement>("bootRetry")} id="bootRetry" type="button" className="dialog-button dialog-button-primary" onClick={() => engineBootHooks(scope).retry?.()}>
            {t("bootFailure.tryAgain")}
          </button>
          {" "}
          <details className="boot-failure-details">
            <summary>{t("bootFailure.details")}</summary>
            {" "}
            <code id="bootFailureDetail" className="boot-failure-detail">
              {boot.failureDetail}
            </code>
          </details>
        </section>
      </div>
      <div id="drop" className="drop" hidden={dropHidden}>
        <div className="drop-card">
          <span className="ms drop-icon" aria-hidden="true">
            upload_file
          </span>
          {" "}
          <p className="drop-title">
            {t("drop.drop")}
            <strong>{t("drop.docxOdtJsonTxt")}</strong>
            {" file here"}
          </p>
          {" "}
          <p className="muted">
            {t("drop.use")}
            <em>{t("drop.open")}</em>
            {" above — rendered entirely in your browser by the Misty Docs engine (WASM). Nothing is uploaded."}
          </p>
        </div>
      </div>
      <div ref={useElementRef("pages")} id="pages" className="pages" tabIndex={0} aria-label={t("viewport.documentEditingSurface.label")}>
        <Ruler />
      </div>
      <textarea ref={useElementRef<HTMLTextAreaElement>("editorTextInput")} id="editorTextInput" className="editor-text-input" aria-label={t("viewport.documentTextInput.label")} tabIndex={-1} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} wrap="off" />
      <A11yDocument />
      <div ref={useElementRef("reviewLiveRegion")} id="reviewLiveRegion" className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {live}
      </div>
      <ReviewMarginComment />
      <ReviewSidebar />
    </main>
  );
}
