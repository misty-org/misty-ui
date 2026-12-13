// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { radioIndex } from "../src/radio_group";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { pageSetupHooks, watermarkSlice, WATERMARK_SIZES } from "../src/page_setup";

const KINDS = [
  { value: "none", label: "watermarkDialog.noWatermark" },
  { value: "text", label: "watermarkDialog.textWatermark" },
  { value: "picture", label: "watermarkDialog.pictureWatermark" },
] as const;

const LAYOUTS = [
  { value: "diagonal", icon: "text_rotation_angleup", label: "watermarkDialog.diagonal" },
  { value: "horizontal", icon: "text_rotation_none", label: "watermarkDialog.horizontal" },
] as const;

function KindOption({ id, option, checked }: { id: string; option: (typeof KINDS)[number]; checked: boolean }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>(`watermarkKind:${option.value}`);
  const picture = option.value === "picture";
  return (
    <label className="dialog-check" title={picture ? t("watermarkDialog.pictureUnavailable.title") : undefined}>
      <input ref={ref} id={id} type="radio" name="watermarkKind" value={option.value} checked={checked} disabled={picture} onChange={() => pageSetupHooks(scope).watermarkKind(option.value)} />
      <span>{t(option.label)}</span>
    </label>
  );
}

function LayoutOption({ option, checked, tabStop }: { option: (typeof LAYOUTS)[number]; checked: boolean; tabStop: boolean }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(`watermarkLayout:${option.value}`);
  return (
    <button
      ref={ref}
      type="button"
      data-watermark-layout={option.value}
      role="radio"
      aria-checked={checked}
      tabIndex={tabStop ? 0 : -1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.preventDefault();
        pageSetupHooks(scope).watermarkLayout(option.value, false);
      }}
    >
      <span className="ms" aria-hidden="true">
        {option.icon}
      </span>
      <span>{t(option.label)}</span>
    </button>
  );
}

/** `editor.html` line 2377: Layout ▸ Watermark, from `watermarkSlice` (`page_setup.ts`). */
export function WatermarkDialog() {
  const { t } = useT();
  const scope = useScope();
  const hooks = pageSetupHooks(scope);
  const overlay = useModalOverlay("watermark");
  const textRef = useElementRef<HTMLInputElement>("watermarkText");
  const kind = useSlice(watermarkSlice, (s) => s.kind);
  const text = useSlice(watermarkSlice, (s) => s.text);
  const fonts = useSlice(watermarkSlice, (s) => s.fonts);
  const font = useSlice(watermarkSlice, (s) => s.font);
  const extraSizes = useSlice(watermarkSlice, (s) => s.extraSizes);
  const size = useSlice(watermarkSlice, (s) => s.size);
  const color = useSlice(watermarkSlice, (s) => s.color);
  const semiTransparent = useSlice(watermarkSlice, (s) => s.semiTransparent);
  const layout = useSlice(watermarkSlice, (s) => s.layout);
  const checkedLayout = LAYOUTS.some((option) => option.value === layout);
  const layoutKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const at = LAYOUTS.findIndex((option) => option.value === (e.target as HTMLElement).dataset.watermarkLayout);
    const next = radioIndex(e.key, at, LAYOUTS.length);
    if (next === null) return;
    e.preventDefault();
    hooks.watermarkLayout(LAYOUTS[next]!.value, true);
  };
  return (
    <div id="watermarkDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="watermarkTitle" aria-describedby="watermarkDescription" {...overlay}>
      <section className="dialog-card watermark-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="watermarkTitle">{t("watermarkDialog.watermark")}</h2>
              <p id="watermarkDescription">{t("watermarkDialog.stampBehindText")}</p>
            </div>
          </div>
          <button id="watermarkClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("watermarkDialog.closeWatermark.label")} onClick={() => hooks.watermarkClose()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body watermark-body">
          <fieldset className="dialog-group watermark-kinds" aria-label={t("watermarkDialog.kind")}>
            <KindOption id="watermarkKindNone" option={KINDS[0]} checked={kind === "none"} />
            <KindOption id="watermarkKindText" option={KINDS[1]} checked={kind === "text"} />
            <KindOption id="watermarkKindPicture" option={KINDS[2]} checked={kind === "picture"} />
          </fieldset>
          <fieldset id="watermarkTextFields" className="dialog-group" disabled={kind !== "text"}>
            <legend>{t("watermarkDialog.textWatermarkFields")}</legend>
            <label className="dialog-field">
              {t("watermarkDialog.text")}
              <input ref={textRef} id="watermarkText" type="text" maxLength={255} placeholder={t("watermarkDialog.confidential.placeholder")} autoComplete="off" spellCheck="false" required value={text} onChange={(e) => watermarkSlice.set(scope, { text: e.currentTarget.value })} />
            </label>
            <div className="dialog-field-grid">
              <label className="dialog-field">
                {t("watermarkDialog.font")}
                <select id="watermarkFont" className="dialog-select" value={font} onChange={(e) => watermarkSlice.set(scope, { font: e.currentTarget.value })}>
                  <option value="">{t("watermark.fontDefault")}</option>
                  {fonts.map((name, index) => (
                    <option key={`${index}:${name}`} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="dialog-field">
                {t("watermarkDialog.size")}
                <select id="watermarkSize" className="dialog-select" value={size} onChange={(e) => watermarkSlice.set(scope, { size: e.currentTarget.value })}>
                  <option value="">{t("watermarkDialog.sizeAuto")}</option>
                  {WATERMARK_SIZES.map((points) => (
                    <option key={points} value={String(points * 2)}>
                      {String(points)}
                    </option>
                  ))}
                  {extraSizes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="dialog-field">
                {t("watermarkDialog.color")}
                <input id="watermarkColor" type="color" value={color} onChange={(e) => watermarkSlice.set(scope, { color: e.currentTarget.value })} />
              </label>
            </div>
            <label className="dialog-check">
              <input id="watermarkSemiTransparent" type="checkbox" checked={semiTransparent} onChange={(e) => watermarkSlice.set(scope, { semiTransparent: e.currentTarget.checked })} />
              <span>{t("watermarkDialog.semitransparent")}</span>
            </label>
            <div className="segmented orientation-segmented" id="watermarkLayoutSeg" role="radiogroup" aria-label={t("watermarkDialog.layout.label")} onKeyDown={layoutKeyDown}>
              {LAYOUTS.map((option, index) => (
                <LayoutOption key={option.value} option={option} checked={layout === option.value} tabStop={layout === option.value || (!checkedLayout && index === 0)} />
              ))}
            </div>
          </fieldset>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" id="watermarkCancel" className="dialog-button" onClick={() => hooks.watermarkClose()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="button" id="watermarkApply" className="dialog-button dialog-button-primary" onClick={() => hooks.watermarkApply()}>
              {t("watermarkDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
