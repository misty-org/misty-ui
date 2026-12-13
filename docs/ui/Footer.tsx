// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { WordCountStatus } from "./WordCountStatus";
import { TextLanguageStatus } from "./TextLanguageStatus";
import { LanguageStatus } from "./LanguageStatus";
import { DraftStatus } from "./DraftStatus";
import { PdfLayoutStatus } from "./PdfLayoutStatus";
import { useElementRef, useSlice } from "../src/scope";
import { useT } from "../src/localize";
import { footerCountsSlice } from "../src/footer_wiring";
import { useBootInert } from "../src/engine_boot";

/** `editor.html` line 5013. */
export function Footer() {
  const bootInert = useBootInert();
  const { t } = useT();
  return (
    <footer className="footer" {...bootInert}>
      <span className="foot-left">
        <span ref={useElementRef("status")} id="status" className="status">
          Loading engine…
        </span>
        {" "}
        <WordCountStatus />
        {" "}
        <DraftStatus />
      </span>
      {" "}
      <span className="foot-right">
        <button id="addinIssuesStatus" className="compatibility-status addin-issues-status" type="button" hidden />
        {" "}
        <span ref={useElementRef("accessBadge")} id="accessBadge" className="access-badge" role="status" title={t("access.badge.tip")}>
          <span className="ms" aria-hidden="true">
            shield_person
          </span>
          <span ref={useElementRef("accessBadgeLevel")} id="accessBadgeLevel" className="access-badge-level" />
          <span ref={useElementRef("accessBadgeSource")} id="accessBadgeSource" className="access-badge-source" />
        </span>
        {" "}
        <span ref={useElementRef("statPages")} id="statPages" className="stat-pages" data-status-priority="1" hidden={!useSlice(footerCountsSlice, (state) => state.pagesShown)}>
          {useSlice(footerCountsSlice, (state) => state.pages) ?? t("ui.page11")}
        </span>
        {" "}
        <TextLanguageStatus />
        {" "}
        <PdfLayoutStatus />
        {" "}
        <LanguageStatus />
        {" "}
        <span className="zoom">
          <button ref={useElementRef("zoomOut")} id="zoomOut" type="button" className="zbtn" title={t("ui.zoomOut.title")} aria-label={t("ui.zoomOut.label")}>
            <span className="ms" aria-hidden="true">
              remove
            </span>
          </button>
          {" "}
          <span className="zoom-value-control">
            <input ref={useElementRef<HTMLInputElement>("zoom")} id="zoom" type="text" className="zoom-input" inputMode="numeric" autoComplete="off" spellCheck="false" defaultValue="100%" aria-label={t("ui.zoomLevelTypePercentage.label")} title={t("ui.zoomLevelTypePercentage.title")} />
            {" "}
            <button ref={useElementRef("zoomMenuBtn")} id="zoomMenuBtn" type="button" className="zoom-caret" title={t("ui.zoomPresets.title")} aria-label={t("ui.zoomPresets.label2")} aria-haspopup="menu" aria-controls="zoomMenu" aria-expanded="false">
              <span className="ms" aria-hidden="true">
                arrow_drop_down
              </span>
            </button>
          </span>
          {" "}
          <button ref={useElementRef("zoomIn")} id="zoomIn" type="button" className="zbtn" title={t("ui.zoom.title")} aria-label={t("ui.zoom.label")}>
            <span className="ms" aria-hidden="true">
              add
            </span>
          </button>
        </span>
      </span>
    </footer>
  );
}
