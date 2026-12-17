import type * as React from "react";
import { Button } from "../../controls/Button";
import { Checkbox } from "../../controls/Checkbox";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Field } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { OptionSelect } from "../../controls/OptionSelect";
import { Slider } from "../../controls/Slider";
import { Switch } from "../../controls/Switch";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";
import { pluginStatusIcon } from "../plugin_status/plugin_status_icons";
import {
  isPluginUiCallback,
  type PluginUiElement,
  type PluginUiNode,
} from "./plugin_declarative_validate";

export type PluginUiEventHandler = (callbackId: string, args: unknown[]) => void;

type OptionItem = { value: string; label?: string; disabled?: boolean };

function parseOptions(raw: unknown): { value: string; label: string; disabled?: boolean }[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (typeof item === "string") return [{ value: item, label: item }];
    if (item && typeof item === "object" && typeof (item as OptionItem).value === "string") {
      const opt = item as OptionItem;
      return [{ value: opt.value, label: opt.label ?? opt.value, disabled: opt.disabled }];
    }
    return [];
  });
}

function invokeCb(prop: unknown, onEvent: PluginUiEventHandler, ...args: unknown[]) {
  if (isPluginUiCallback(prop)) onEvent(prop.$callback, args);
}

export function renderDeclarativeControl(
  el: PluginUiElement,
  key: React.Key,
  onEvent: PluginUiEventHandler,
  renderChildren: (nodes?: PluginUiNode[]) => React.ReactNode,
): React.ReactNode | undefined {
  const p = el.props ?? {};

  switch (el.type) {
    case "Button": {
      const Icon = typeof p.icon === "string" ? pluginStatusIcon(p.icon) : undefined;
      const variant =
        p.variant === "solid"
          ? "primary"
          : p.variant === "ghost"
            ? "quiet"
            : p.tone === "danger"
              ? "danger"
              : undefined;
      return (
        <Button
          key={key}
          variant={variant}
          size={p.size === "xs" || p.size === "sm" ? "sm" : "md"}
          disabled={Boolean(p.disabled)}
          title={typeof p.tooltip === "string" ? p.tooltip : undefined}
          onClick={() => invokeCb(p.onPress, onEvent)}
        >
          {Icon && <Icon aria-hidden className="size-4" />}
          {renderChildren(el.children)}
        </Button>
      );
    }
    case "IconButton": {
      const Icon = typeof p.icon === "string" ? pluginStatusIcon(p.icon) : undefined;
      const label = typeof p.label === "string" ? p.label : "Action";
      return (
        <IconButton
          key={key}
          label={label}
          size={p.size === "xs" || p.size === "sm" ? "sm" : "md"}
          disabled={Boolean(p.disabled)}
          onClick={() => invokeCb(p.onPress, onEvent)}
        >
          {Icon ? <Icon aria-hidden className="size-4" /> : <span>{label.slice(0, 1)}</span>}
        </IconButton>
      );
    }
    case "Input": {
      const input = (
        <Input
          type={typeof p.type === "string" ? p.type : "text"}
          value={typeof p.value === "string" ? p.value : undefined}
          defaultValue={typeof p.defaultValue === "string" ? p.defaultValue : undefined}
          placeholder={typeof p.placeholder === "string" ? p.placeholder : undefined}
          maxLength={typeof p.maxLength === "number" ? p.maxLength : undefined}
          disabled={Boolean(p.disabled)}
          aria-invalid={Boolean(p.invalid) || undefined}
          aria-label={p.labelHidden && typeof p.label === "string" ? p.label : undefined}
          onChange={(e) => invokeCb(p.onChange, onEvent, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") invokeCb(p.onSubmit, onEvent, e.currentTarget.value);
          }}
        />
      );
      if (typeof p.label === "string" && !p.labelHidden) {
        return <Field key={key} label={p.label}>{input}</Field>;
      }
      return <div key={key}>{input}</div>;
    }
    case "Textarea": {
      const area = (
        <Textarea
          value={typeof p.value === "string" ? p.value : undefined}
          defaultValue={typeof p.defaultValue === "string" ? p.defaultValue : undefined}
          placeholder={typeof p.placeholder === "string" ? p.placeholder : undefined}
          rows={typeof p.rows === "number" ? p.rows : undefined}
          maxLength={typeof p.maxLength === "number" ? p.maxLength : undefined}
          disabled={Boolean(p.disabled)}
          aria-invalid={Boolean(p.invalid) || undefined}
          aria-label={p.labelHidden && typeof p.label === "string" ? p.label : undefined}
          onChange={(e) => invokeCb(p.onChange, onEvent, e.target.value)}
        />
      );
      if (typeof p.label === "string" && !p.labelHidden) {
        return <Field key={key} label={p.label}>{area}</Field>;
      }
      return <div key={key}>{area}</div>;
    }
    case "Switch": {
      const sw = (
        <Switch
          checked={typeof p.checked === "boolean" ? p.checked : undefined}
          defaultChecked={typeof p.defaultChecked === "boolean" ? p.defaultChecked : undefined}
          disabled={Boolean(p.disabled)}
          onCheckedChange={(v) => invokeCb(p.onChange, onEvent, v)}
        />
      );
      return (
        <Field key={key} label={typeof p.label === "string" ? p.label : "Toggle"} layout="inline">
          {sw}
        </Field>
      );
    }
    case "Checkbox": {
      return (
        <label key={key} className="flex items-start gap-2 text-control text-cream">
          <Checkbox
            checked={typeof p.checked === "boolean" ? p.checked : undefined}
            defaultChecked={typeof p.defaultChecked === "boolean" ? p.defaultChecked : undefined}
            disabled={Boolean(p.disabled)}
            onCheckedChange={(v) => invokeCb(p.onChange, onEvent, Boolean(v))}
          />
          <span className="flex flex-col">
            {typeof p.label === "string" && <span>{p.label}</span>}
            {typeof p.description === "string" && (
              <Text size="meta" tone="muted" wrap>{p.description}</Text>
            )}
          </span>
        </label>
      );
    }
    case "Select": {
      const options = parseOptions(p.options);
      const select = (
        <OptionSelect
          value={typeof p.value === "string" ? p.value : typeof p.defaultValue === "string" ? p.defaultValue : ""}
          placeholder={typeof p.placeholder === "string" ? p.placeholder : undefined}
          disabled={Boolean(p.disabled)}
          options={options}
          onValueChange={(v) => invokeCb(p.onChange, onEvent, v)}
        />
      );
      if (typeof p.label === "string" && !p.labelHidden) {
        return <Field key={key} label={p.label}>{select}</Field>;
      }
      return <div key={key}>{select}</div>;
    }
    case "RadioGroup": {
      const options = parseOptions(p.options);
      const val =
        typeof p.value === "string"
          ? p.value
          : typeof p.defaultValue === "string"
            ? p.defaultValue
            : (options[0]?.value ?? "");
      return (
        <ChoiceGroup
          key={key}
          label={typeof p.label === "string" ? p.label : "Options"}
          value={val}
          disabled={Boolean(p.disabled)}
          options={options}
          onChange={(v) => invokeCb(p.onChange, onEvent, v)}
        />
      );
    }
    case "Slider": {
      const val =
        typeof p.value === "number"
          ? [p.value]
          : undefined;
      const def =
        typeof p.defaultValue === "number"
          ? [p.defaultValue]
          : [typeof p.min === "number" ? p.min : 0];
      return (
        <div key={key} className="flex flex-col gap-1">
          {typeof p.label === "string" && !p.labelHidden && (
            <div className="flex items-center justify-between">
              <Text size="meta">{p.label}</Text>
              {Boolean(p.showValue) && (
                <Text size="caption" tone="muted">{val?.[0] ?? def[0]}</Text>
              )}
            </div>
          )}
          <Slider
            aria-label={typeof p.label === "string" ? p.label : "Slider"}
            value={val}
            defaultValue={def}
            min={typeof p.min === "number" ? p.min : 0}
            max={typeof p.max === "number" ? p.max : 100}
            step={typeof p.step === "number" ? p.step : 1}
            disabled={Boolean(p.disabled)}
            onValueChange={(nums) => invokeCb(p.onChange, onEvent, nums[0])}
          />
        </div>
      );
    }
    case "Field": {
      return (
        <div key={key} className="flex flex-col gap-1">
          {typeof p.label === "string" && (
            <Text size="meta" weight="medium">
              {p.label}
              {p.required ? " *" : ""}
            </Text>
          )}
          {renderChildren(el.children)}
          {typeof p.description === "string" && (
            <Text size="caption" tone="muted" wrap>{p.description}</Text>
          )}
          {typeof p.error === "string" && (
            <Text size="caption" tone="danger" wrap>{p.error}</Text>
          )}
        </div>
      );
    }
    default:
      return undefined;
  }
}
