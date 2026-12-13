// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  CUSTOM_FORMAT,
  type ChartCheckItem,
  type ChartFieldControl,
  type ChartFieldItem,
  type ChartFormatItem,
  type ChartFormatSection,
  type ChartInputControl,
  type ChartNumberFormatControl,
  type ChartSelectControl,
} from "../src/chart_panel_format";
import { useNativeChange } from "./kit/useNativeChange";

const blurOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key === "Enter") event.currentTarget.blur();
};

function Select({ control }: { control: ChartSelectControl }) {
  const ref = useNativeChange<HTMLSelectElement>((event) => control.onChange((event.currentTarget as HTMLSelectElement).value));
  return (
    <select ref={ref} defaultValue={control.value} disabled={control.disabled} title={control.title} data-chart-control={control.control}>
      {control.options.map((option, index) =>
        option.group ? (
          <optgroup key={`g${index}`} label={option.group}>
            {(option.options ?? []).map((child) => (
              <option key={child.value} value={child.value}>
                {child.label}
              </option>
            ))}
          </optgroup>
        ) : (
          <option key={`o${index}`} value={option.value}>
            {option.label}
          </option>
        ),
      )}
    </select>
  );
}

function Input({ control }: { control: ChartInputControl }) {
  const ref = useNativeChange<HTMLInputElement>((event) => control.onChange((event.currentTarget as HTMLInputElement).value));
  return (
    <input
      ref={ref}
      type={control.type}
      defaultValue={control.value}
      min={control.min}
      max={control.max}
      step={control.step}
      maxLength={control.maxLength}
      placeholder={control.placeholder}
      inputMode={control.inputMode}
      list={control.list}
      spellCheck={control.spellCheck}
      disabled={control.disabled}
      data-chart-control={control.control}
      data-axis={control.axis}
      onKeyDown={control.blurOnEnter ? blurOnEnter : undefined}
    />
  );
}

function NumberFormat({ control }: { control: ChartNumberFormatControl }) {
  const [custom, setCustom] = useState(false);
  const field = useRef<HTMLInputElement | null>(null);
  const select = useNativeChange<HTMLSelectElement>((event) => {
    const next = (event.currentTarget as HTMLSelectElement).value;
    if (next === CUSTOM_FORMAT) {
      setCustom(true);
      return;
    }
    control.select.onChange(next);
  });
  const code = useNativeChange<HTMLInputElement>(
    (event) => control.onCustom((event.currentTarget as HTMLInputElement).value),
    (element) => {
      field.current = element;
    },
  );
  useEffect(() => {
    if (custom) field.current?.focus();
  }, [custom]);
  return (
    <div className="chart-numfmt">
      <select ref={select} defaultValue={control.select.value} disabled={control.select.disabled} data-chart-control={control.select.control}>
        {control.select.options.map((option, index) => (
          <option key={index} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <input
        ref={code}
        type="text"
        defaultValue={control.custom.value}
        placeholder="#,##0.00"
        spellCheck={false}
        hidden={!custom}
        disabled={control.custom.disabled}
        data-chart-control={control.custom.control}
        aria-label={control.custom.label}
        onKeyDown={blurOnEnter}
      />
    </div>
  );
}

function Control({ control }: { control: ChartFieldControl }) {
  if (control.kind === "select") return <Select control={control} />;
  if (control.kind === "numberFormat") return <NumberFormat control={control} />;
  if (control.kind === "input") return <Input control={control} />;
  return <Color control={control} />;
}

function Color({ control }: { control: Extract<ChartFieldControl, { kind: "color" }> }) {
  const well = useNativeChange<HTMLInputElement>((event) => control.onChange((event.currentTarget as HTMLInputElement).value.toUpperCase()));
  return (
    <div className="chart-color-row">
      <input ref={well} type="color" defaultValue={control.value} disabled={control.disabled} data-chart-control={control.control} aria-label={control.label} />
      <button type="button" className="dialog-button chart-color-auto" disabled={control.disabled} data-chart-control={`${control.control}Auto`} onClick={() => control.onChange("")}>
        {control.automatic}
      </button>
    </div>
  );
}

function Field({ item }: { item: ChartFieldItem }) {
  return (
    <label className="dialog-field">
      {item.label}
      <Control control={item.control} />
    </label>
  );
}

function Check({ item }: { item: ChartCheckItem }) {
  return (
    <label className="chart-panel-check" title={item.disabledReason || undefined}>
      <input type="checkbox" defaultChecked={item.checked} disabled={!!item.disabledReason} onChange={(event) => item.onChange(event.currentTarget.checked)} />
      {item.label}
    </label>
  );
}

function Item({ item }: { item: ChartFormatItem }) {
  switch (item.kind) {
    case "field":
      return <Field item={item} />;
    case "check":
      return <Check item={item} />;
    case "grid2":
      return (
        <div className="property-grid-2">
          {item.fields.map((entry, index) => (
            <Field key={index} item={entry} />
          ))}
        </div>
      );
    case "checks":
      return (
        <div className="chart-panel-checks">
          {item.checks.map((entry, index) => (
            <Check key={index} item={entry} />
          ))}
        </div>
      );
    case "fontToggles":
      return (
        <div className="chart-font-toggles" role="group" aria-label={item.label}>
          {item.toggles.map((toggle) => (
            <button
              key={toggle.key}
              type="button"
              className="chart-font-toggle"
              data-chart-control={toggle.control}
              aria-pressed={toggle.pressed}
              aria-label={toggle.label}
              title={toggle.label}
              disabled={toggle.disabled}
              onClick={toggle.onToggle}
            >
              <span className="ms" aria-hidden="true">
                {toggle.icon}
              </span>
            </button>
          ))}
        </div>
      );
  }
}

/** The Chart settings panel's Axes, Series and Text sections (`chart_panel.ts`, `chart_panel_format.ts`), each a
 *  heading over its controls, placed before Data. */
export function ChartFormatSections({ sections }: { sections: readonly ChartFormatSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <fieldset key={section.key} className="dialog-group property-section chart-panel-section" data-chart-section={section.section}>
          <legend>{section.heading}</legend>
          {section.items.map((item, index) => (
            <Item key={index} item={item} />
          ))}
          {section.faces ? (
            <datalist id="chartFontFaces">
              {section.faces.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </datalist>
          ) : null}
        </fieldset>
      ))}
    </>
  );
}
