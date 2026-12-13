// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { contentControlsLocal, controlFillSlice } from "../src/content_controls";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

function FillOption({ index, display, selected, focusable }: { index: number; display: string; selected: boolean; focusable: boolean }) {
  const scope = useScope();
  const ref = useElementRef<HTMLLIElement>(`controlFillOption:${index}`);
  return (
    <li ref={ref} role="option" className="control-fill-option" data-display={display} tabIndex={focusable ? 0 : -1} aria-selected={selected} onClick={() => contentControlsLocal(scope).handlers?.chooseOption(index, true)}>
      {display}
    </li>
  );
}

/** `editor.html` line 1791: a content control's chooser (a list, a combo box, a date), from `controlFillSlice`
 *  (`content_controls.ts`), and the hidden file picker a picture control opens. */
export function ControlFillDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("controlFill");
  const textRef = useElementRef<HTMLInputElement>("controlFillText");
  const dateRef = useElementRef<HTMLInputElement>("controlFillDate");
  const pickerRef = useElementRef<HTMLInputElement>("controlFillPicker");
  const s = useSlice(controlFillSlice, (state) => state);
  const handlers = () => contentControlsLocal(scope).handlers;
  const active = s.selected >= 0 ? s.selected : 0;
  return (
    <>
      <div id="controlFillDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="controlFillTitle" {...overlay}>
        <section className="dialog-card dialog-card-compact control-fill-dialog">
          <header className="dialog-head">
            <div className="dialog-heading">
              <div>
                <h2 id="controlFillTitle">{s.heading}</h2>
              </div>
            </div>
          </header>
          {" "}
          <div className="dialog-body">
            <ul id="controlFillList" className="control-fill-list" role="listbox" aria-label={t("controls.fill.list")} hidden={s.listHidden} onKeyDown={(e) => handlers()?.fillKeyDown(e.nativeEvent)}>
              {s.options.map((display, index) => (
                <FillOption key={index} index={index} display={display} selected={index === s.selected} focusable={index === active} />
              ))}
            </ul>
            {" "}
            <label id="controlFillTextRow" className="dialog-field" hidden={s.textRowHidden}>
              {t("controls.fill.text")}
              <input ref={textRef} id="controlFillText" type="text" maxLength={255} value={s.text} onChange={(e) => controlFillSlice.set(scope, { text: e.currentTarget.value })} />
            </label>
            {" "}
            <label id="controlFillDateRow" className="dialog-field" hidden={s.dateRowHidden}>
              {t("controls.fill.date")}
              <input ref={dateRef} id="controlFillDate" type="date" value={s.date} onChange={(e) => controlFillSlice.set(scope, { date: e.currentTarget.value })} />
            </label>
          </div>
          {" "}
          <footer className="dialog-foot">
            <div className="dialog-actions">
              <button id="controlFillCancel" type="button" className="dialog-button" onClick={() => handlers()?.closeFill()}>
                {t("watermarkDialog.cancel")}
              </button>
              {" "}
              <button id="controlFillOk" type="button" className="dialog-button dialog-button-primary" onClick={() => handlers()?.applyFill()}>
                {t("controls.props.apply")}
              </button>
            </div>
          </footer>
        </section>
      </div>
      <input ref={pickerRef} type="file" accept="image/png,image/jpeg,image/gif,image/bmp,image/webp" hidden onChange={(e) => handlers()?.pickedFile(e.currentTarget)} />
    </>
  );
}
