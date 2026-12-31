import { useState } from "react";
import { Button } from "../../controls/Button";
import { Field } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import { modelFacts } from "@misty-ui/shared/patterns/usage/usageSummary";
import {
  USAGE_PRICE_FIELDS,
  isUsagePriceEdit,
  parseUsagePriceForm,
  usagePriceForm,
  type UsageModelPriceOverride,
} from "@misty-ui/shared/patterns/usage/usagePriceForm";
import type { UsageDashboardModel } from "@misty-ui/shared/patterns/usage/usageDashboardTypes";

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
        Custom price (USD / 1M tokens)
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
  return (
    <div className="grid gap-4 px-2 pb-4 pt-2">
      <dl className="grid grid-cols-2 gap-3 @lg/usage-dashboard:grid-cols-4">
        {modelFacts(model).map(([name, value]) => (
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
