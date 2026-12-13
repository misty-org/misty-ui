// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { versionPanelActions, versionPanelSlice } from "../src/version_panel";

/** `editor.html` line 4438: the bar over a previewed version, from `versionPanelSlice` (`version_panel.ts`).
 *  `#versionPreviewChanges` is the change navigator's (`diff_canvas.ts`). */
export function VersionPreviewBanner() {
  const { t } = useT();
  const scope = useScope();
  const actions = () => versionPanelActions(scope).actions;
  const shown = useSlice(versionPanelSlice, (s) => s.bannerShown);
  const text = useSlice(versionPanelSlice, (s) => s.bannerText);
  const showDiff = useSlice(versionPanelSlice, (s) => s.showDiff);
  const showChangesDisabled = useSlice(versionPanelSlice, (s) => s.showChangesDisabled);
  const backHidden = useSlice(versionPanelSlice, (s) => s.backHidden);
  const restoreHidden = useSlice(versionPanelSlice, (s) => s.restoreHidden);
  const restoreDisabled = useSlice(versionPanelSlice, (s) => s.restoreDisabled);
  const restoreTitle = useSlice(versionPanelSlice, (s) => s.restoreTitle);
  const copyHidden = useSlice(versionPanelSlice, (s) => s.copyHidden);
  const copyDisabled = useSlice(versionPanelSlice, (s) => s.copyDisabled);
  const copyTitle = useSlice(versionPanelSlice, (s) => s.copyTitle);
  const downloadHidden = useSlice(versionPanelSlice, (s) => s.downloadHidden);
  const downloadDisabled = useSlice(versionPanelSlice, (s) => s.downloadDisabled);
  const downloadTitle = useSlice(versionPanelSlice, (s) => s.downloadTitle);
  const changesRef = useElementRef<HTMLSpanElement>("versionPreviewChanges");
  return (
    <div id="versionPreviewBanner" className="suggesting-banner version-preview-banner" hidden={!shown}>
      <span className="ms" aria-hidden="true">
        history
      </span>
      {" "}
      <span id="versionPreviewBannerText" role="status">
        {text}
      </span>
      {" "}
      <span ref={changesRef} id="versionPreviewChanges" hidden />
      {" "}
      <label className="diff-toggle">
        <input id="versionPreviewShowChanges" type="checkbox" checked={showDiff} disabled={showChangesDisabled} onChange={(e) => actions()?.showChanges(e.currentTarget.checked)} />
        {" "}
        <span id="versionPreviewShowChangesLabel">{t("versionPanel.showChanges")}</span>
      </label>
      {" "}
      <button id="versionPreviewRestore" type="button" hidden={restoreHidden} disabled={restoreDisabled} title={restoreTitle ?? undefined} onClick={() => actions()?.restore()}>
        {t("versionPreviewBanner.restoreThisVersion")}
      </button>
      {" "}
      <button id="versionPreviewCopy" type="button" hidden={copyHidden} disabled={copyDisabled} title={copyTitle ?? undefined} onClick={() => actions()?.copy()}>
        {t("versionPreviewBanner.makeACopy")}
      </button>
      {" "}
      <button id="versionPreviewDownload" type="button" hidden={downloadHidden} disabled={downloadDisabled} title={downloadTitle ?? undefined} onClick={() => actions()?.download()}>
        {t("versionPreviewBanner.download")}
      </button>
      {" "}
      <button id="versionPreviewBack" type="button" hidden={backHidden} onClick={() => actions()?.back()}>
        {t("versionPreviewBanner.backToCurrent")}
      </button>
    </div>
  );
}
