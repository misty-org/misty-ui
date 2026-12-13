// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { MAX_TOC_LEVELS, tocDialogSlice, tocHooks } from "../src/toc_commands";

const LEADERS = [
  { value: "none", label: "toc.leader.none" },
  { value: "dot", label: "toc.leader.dot" },
  { value: "hyphen", label: "toc.leader.hyphen" },
  { value: "underscore", label: "toc.leader.underscore" },
] as const;

const FORMATS = [
  { value: "current", label: "toc.format.current" },
  { value: "simple", label: "toc.format.simple" },
  { value: "standard", label: "toc.format.standard" },
  { value: "modern", label: "toc.format.modern" },
  { value: "classic", label: "toc.format.classic" },
  { value: "online", label: "toc.format.online" },
] as const;

/** `editor.html` line 3895: References ▸ Table of contents (and Table of figures), from `tocDialogSlice`
 *  (`toc_commands.ts`). */
export function TocDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("toc");
  const f = useSlice(tocDialogSlice, (state) => state);
  const set = (patch: Partial<typeof f>) => tocDialogSlice.set(scope, patch);
  const hooks = tocHooks(scope);
  const levelsRef = useElementRef<HTMLInputElement>("tocLevels");
  const captionRef = useElementRef<HTMLSelectElement>("tocCaptionLabel");
  const contents = f.mode === "contents";
  const styles = f.source === "styles";
  return (
    <div id="tocDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tocTitle" aria-describedby="tocDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tocTitle">
                <span data-toc-mode="contents" hidden={!contents}>
                  {t("toc.title")}
                </span>
                <span data-toc-mode="figures" hidden={contents}>
                  {t("toc.figures.title")}
                </span>
              </h2>
              <p id="tocDescription">
                <span data-toc-mode="contents" hidden={!contents}>
                  {t("toc.descriptionShort")}
                </span>
                <span data-toc-mode="figures" hidden={contents}>
                  {t("toc.figures.descriptionShort")}
                </span>
              </p>
            </div>
          </div>
          <button id="tocClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("toc.close.label")} onClick={() => hooks.insertClose?.()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form
          id="tocForm"
          className="dialog-body"
          onSubmit={(event) => {
            event.preventDefault();
            hooks.insertSubmit?.();
          }}
        >
          <label className="dialog-check">
            <input id="tocPageNumbers" type="checkbox" checked={f.pageNumbers} onChange={(event) => set({ pageNumbers: event.currentTarget.checked })} />
            <span>{t("toc.showPageNumbers")}</span>
          </label>
          <label className="dialog-check">
            <input id="tocRightAlign" type="checkbox" checked={f.rightAlign} disabled={!f.pageNumbers} onChange={(event) => set({ rightAlign: event.currentTarget.checked })} />
            <span>{t("toc.rightAlign")}</span>
          </label>
          <label className="dialog-field">
            <span>{t("toc.leader")}</span>
            <select id="tocLeader" className="dialog-select" value={f.leader} disabled={!f.pageNumbers || !f.rightAlign} onChange={(event) => set({ leader: event.currentTarget.value })}>
              {LEADERS.map((leader) => (
                <option key={leader.value} value={leader.value}>
                  {t(leader.label)}
                </option>
              ))}
            </select>
          </label>
          <label className="dialog-check">
            <input id="tocHyperlinks" type="checkbox" checked={f.hyperlinks} onChange={(event) => set({ hyperlinks: event.currentTarget.checked })} />
            <span>{t("toc.hyperlinks")}</span>
          </label>
          <div data-toc-mode="contents" hidden={!contents}>
            <fieldset className="dialog-group" aria-label={t("toc.buildFrom")}>
              <label className="dialog-check">
                <input type="radio" name="tocSource" value="outline" checked={!styles} onChange={() => set({ source: "outline" })} />
                <span>{t("toc.source.outline")}</span>
              </label>
              <label className="dialog-check">
                <input type="radio" name="tocSource" value="styles" checked={styles} onChange={() => set({ source: "styles" })} />
                <span>{t("toc.source.styles")}</span>
              </label>
            </fieldset>
            <label className="dialog-field" hidden={styles}>
              {t("toc.showLevels")}
              <input
                ref={levelsRef}
                id="tocLevels"
                type="number"
                min="1"
                max="9"
                step="1"
                inputMode="numeric"
                title={t("toc.showLevels.title")}
                value={f.levels}
                onChange={(event) => set({ levels: event.currentTarget.value })}
              />
            </label>
            <div id="tocStylesList" className="dialog-group" role="group" aria-label={t("toc.stylesList.label")} hidden={!styles}>
              {f.styles.map((row, at) => (
                <label key={row.name} className="dialog-field">
                  <span>{row.name}</span>
                  <input
                    type="number"
                    min="1"
                    max={String(MAX_TOC_LEVELS)}
                    step="1"
                    inputMode="numeric"
                    data-toc-style={row.name}
                    aria-label={t("toc.styleLevel", { style: row.name })}
                    value={row.level}
                    onChange={(event) => {
                      const level = event.currentTarget.value;
                      set({ styles: f.styles.map((other, index) => (index === at ? { ...other, level } : other)) });
                    }}
                  />
                </label>
              ))}
            </div>
            <label className="dialog-field">
              <span>{t("toc.format")}</span>
              <select id="tocFormat" className="dialog-select" value={f.format} onChange={(event) => set({ format: event.currentTarget.value })}>
                {FORMATS.map((format) => (
                  <option key={format.value} value={format.value}>
                    {t(format.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div data-toc-mode="figures" hidden={contents}>
            <label className="dialog-field">
              <span>{t("toc.captionLabel")}</span>
              <select ref={captionRef} id="tocCaptionLabel" className="dialog-select" value={f.caption} onChange={(event) => set({ caption: event.currentTarget.value })}>
                {f.captions.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-check">
              <input id="tocIncludeLabel" type="checkbox" checked={f.includeLabel} onChange={(event) => set({ includeLabel: event.currentTarget.checked })} />
              <span>{t("toc.includeLabel")}</span>
            </label>
          </div>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="tocCancel" type="button" className="dialog-button" onClick={() => hooks.insertClose?.()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="submit" form="tocForm" className="dialog-button dialog-button-primary">
              {t("toc.insert")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
