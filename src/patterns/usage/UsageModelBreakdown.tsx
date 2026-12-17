// Adapted from T3 Code's UsageModelDialog, usageBreakdown and usagePriceForm (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useState } from "react";
import { Button } from "../../controls/Button";
import { Field } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import { formatCount, formatPercent, formatUsd } from "./usage_format";
import {
  USAGE_PRICE_FIELDS,
  isUsagePriceEdit,
  parseUsagePriceForm,
  usagePriceForm,
  type UsageModelPriceOverride,
} from "./usage_price_form";
import type { UsageDashboardModel } from "./usage_dashboard_types";

function PriceEditor({
  model,
  price,
  onSave,
}: {
  model: string;
  price?: UsageModelPriceOverride;
  onSave: (price: UsageModelPriceOverride | undefined) => void;
}) {
  const [form, setForm] = useState(() => usagePriceForm(model, price));
  const parsed = parseUsagePriceForm(form);
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (parsed) onSave(parsed.price);
      }}
    >
      <Text size="meta" weight="medium">
        Custom price in USD per million tokens
      </Text>
      <Text size="meta" tone="muted" wrap>
        This replaces reported prices for {model} in this view only. Blank cache
        prices use the input price.
      </Text>
      <div className="grid grid-cols-2 gap-3 @lg/usage-dashboard:grid-cols-4">
        {USAGE_PRICE_FIELDS.map((field) => (
          <Field key={field.key} label={field.label}>
            <Input
              inputMode="decimal"
              autoComplete="off"
              placeholder={field.optional ? "Input price" : "Required"}
              value={form[field.key]}
              required={!field.optional}
              onChange={(event) => {
                const value = event.target.value;
                if (isUsagePriceEdit(form[field.key], value))
                  setForm({ ...form, [field.key]: value });
              }}
            />
          </Field>
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {price && (
          <Button
            type="button"
            variant="quiet"
            onClick={() => onSave(undefined)}
          >
            Reset price
          </Button>
        )}
        <Button type="submit" disabled={!parsed}>
          Save price
        </Button>
      </div>
    </form>
  );
}

export function UsageModelBreakdown({
  model,
  price,
  onSave,
}: {
  model: UsageDashboardModel;
  price?: UsageModelPriceOverride;
  onSave: (price: UsageModelPriceOverride | undefined) => void;
}) {
  const { tokens } = model;
  const input =
    tokens.uncachedInputTokens +
    tokens.cachedInputTokens +
    tokens.cacheCreationTokens;
  const pricedTokens = model.totalTokens - model.unpricedTokens;
  const thinking = Math.min(tokens.outputTokens, tokens.reasoningTokens);
  const fields = [
    ["Input", formatCount(tokens.uncachedInputTokens)],
    ["Cache read", formatCount(tokens.cachedInputTokens)],
    ["Cache write", formatCount(tokens.cacheCreationTokens)],
    ["Output", formatCount(tokens.outputTokens - thinking)],
    ["Reasoning", formatCount(thinking)],
    [
      "Cache hit rate",
      input ? formatPercent(tokens.cachedInputTokens / input) : "Unavailable",
    ],
    [
      "Cost per million",
      pricedTokens > 0
        ? formatUsd((model.costUsd / pricedTokens) * 1_000_000)
        : "Unpriced",
    ],
    ["Unpriced tokens", formatCount(model.unpricedTokens)],
  ] as const;
  return (
    <div className="grid gap-4 px-2 pb-4 pt-2">
      <dl className="grid grid-cols-2 gap-3 @lg/usage-dashboard:grid-cols-4">
        {fields.map(([name, value]) => (
          <div key={name} className="min-w-0">
            <dt>
              <Text size="caption" tone="muted">
                {name}
              </Text>
            </dt>
            <dd className="m-0 tabular-nums">
              <Text size="body">{value}</Text>
            </dd>
          </div>
        ))}
      </dl>
      {model.model !== "Unknown model" && (
        <PriceEditor
          key={JSON.stringify(price)}
          model={model.model}
          price={price}
          onSave={onSave}
        />
      )}
    </div>
  );
}
