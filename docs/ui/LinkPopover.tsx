// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { linkActions, linkPopoverSlice } from "../src/editor_link_dialog";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4152: the link popover at the selection, from `linkPopoverSlice` (`editor_link_dialog.ts`),
 *  which places it by measuring it. */
export function LinkPopover() {
  const { t } = useT();
  const scope = useScope();
  const actions = linkActions(scope);
  const shown = useSlice(linkPopoverSlice, (s) => s.shown);
  const text = useSlice(linkPopoverSlice, (s) => s.text);
  const url = useSlice(linkPopoverSlice, (s) => s.url);
  const removeHidden = useSlice(linkPopoverSlice, (s) => s.removeHidden);
  const places = useSlice(linkPopoverSlice, (s) => s.places);
  const placesHidden = useSlice(linkPopoverSlice, (s) => s.placesHidden);
  const expanded = useSlice(linkPopoverSlice, (s) => s.expanded);
  const activePlace = useSlice(linkPopoverSlice, (s) => s.activePlace);
  const applyDisabled = useSlice(linkPopoverSlice, (s) => s.applyDisabled);
  const invalid = useSlice(linkPopoverSlice, (s) => s.invalid);
  const error = useSlice(linkPopoverSlice, (s) => s.error);
  return (
    <div ref={useElementRef("linkPopover")} id="linkPopover" className="link-popover" role="dialog" aria-label={t("linkPopover.label")} hidden={!shown} onKeyDown={(e) => actions.popKeyDown?.(e)}>
      <form
        id="linkPopoverForm"
        className="link-popover-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          actions.popSubmit?.();
        }}
      >
        <label className="link-popover-field">
          <span>{t("linkDialogForm.textDisplay")}</span>
          <input ref={useElementRef<HTMLInputElement>("linkPopoverText")} id="linkPopoverText" className="settings-input" type="text" autoComplete="off" spellCheck="false" value={text} onChange={(e) => actions.popText?.(e.currentTarget.value)} />
        </label>
        <label className="link-popover-field">
          <span>{t("linkPopover.link")}</span>
          <input
            ref={useElementRef<HTMLInputElement>("linkPopoverUrl")}
            id="linkPopoverUrl"
            className="settings-input"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck="false"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls="linkPopoverPlaces"
            aria-describedby="linkPopoverError"
            aria-activedescendant={activePlace >= 0 && activePlace < places.length ? `linkPopoverPlace${activePlace}` : undefined}
            aria-invalid={invalid === null ? undefined : invalid}
            placeholder={t("linkPopover.placeholder")}
            value={url}
            onChange={(e) => actions.popUrl?.(e.currentTarget.value)}
            onKeyDown={(e) => actions.popUrlKeyDown?.(e)}
          />
        </label>
        <ul
          ref={useElementRef("linkPopoverPlaces")}
          id="linkPopoverPlaces"
          className="link-popover-places"
          role="listbox"
          aria-label={t("linkPopover.places.label")}
          hidden={placesHidden}
          onMouseDown={(e) => e.preventDefault()}
        >
          {places.map((name, index) => (
            <li key={name} id={`linkPopoverPlace${index}`} role="option" aria-selected={index === activePlace} className="link-popover-place" data-anchor={name} onClick={() => actions.popChoose?.(name)}>
              {name}
            </li>
          ))}
        </ul>
        <p id="linkPopoverError" className="link-popover-error" role="alert">
          {error}
        </p>
        <div className="link-popover-actions">
          <button id="linkPopoverMore" type="button" className="dialog-button dialog-button-utility" aria-haspopup="dialog" onClick={() => actions.popMore?.()}>
            {t("linkPopover.more")}
          </button>
          <button id="linkPopoverRemove" type="button" className="dialog-button" hidden={removeHidden} onClick={() => void actions.popRemove?.()}>
            {t("linkDialog.removeLink")}
          </button>
          <button id="linkPopoverApply" type="submit" className="dialog-button dialog-button-primary" disabled={applyDisabled}>
            {t("linkDialog.apply")}
          </button>
        </div>
      </form>
    </div>
  );
}
