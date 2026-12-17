import { useState } from "react";
import { Field } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { OptionSelect } from "../../controls/OptionSelect";
import { Switch } from "../../controls/Switch";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";

export type PluginSettingField = {
  key: string;
  title: string;
  description?: string;
  type: "string" | "number" | "integer" | "boolean";
  value: string | number | boolean | undefined;
  defaultValue?: string | number | boolean;
  enumValues?: readonly (string | number)[];
  enumLabels?: readonly string[];
  minimum?: number;
  maximum?: number;
  maxLength?: number;
  multiline?: boolean;
  placeholder?: string;
  onChange?: (value: string | number | boolean) => void;
};

export function PluginSettingsSection({
  settings,
  busy,
}: {
  settings: readonly PluginSettingField[];
  busy?: boolean;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <section aria-label="Plugin settings" className="flex flex-col gap-3">
      <Text as="h2" size="body" weight="semibold">
        Settings
      </Text>
      <div className="flex flex-col gap-3">
        {settings.map((field) => {
          const current = field.value ?? field.defaultValue;
          const disabled = !!busy || !field.onChange;

          if (field.type === "boolean") {
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <Field label={field.title} layout="inline" error={errors[field.key]}>
                  <Switch
                    checked={Boolean(current)}
                    disabled={disabled}
                    onCheckedChange={(checked) => field.onChange?.(checked)}
                  />
                </Field>
                {field.description && (
                  <Text size="meta" tone="muted" wrap>
                    {field.description}
                  </Text>
                )}
              </div>
            );
          }

          if (field.enumValues?.length) {
            const options = field.enumValues.map((val, i) => ({
              value: String(val),
              label: field.enumLabels?.[i] ?? String(val),
            }));
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <Field label={field.title} error={errors[field.key]}>
                  <OptionSelect
                    value={current !== undefined ? String(current) : ""}
                    disabled={disabled}
                    options={options}
                    onValueChange={(next) => {
                      const matched = field.enumValues?.find((val) => String(val) === next);
                      if (matched !== undefined) field.onChange?.(matched);
                    }}
                  />
                </Field>
                {field.description && (
                  <Text size="meta" tone="muted" wrap>
                    {field.description}
                  </Text>
                )}
              </div>
            );
          }

          const textValue =
            drafts[field.key] ?? (current !== undefined ? String(current) : "");

          const commitValue = (raw: string) => {
            if (field.type === "string") {
              if (field.maxLength !== undefined && raw.length > field.maxLength) {
                setErrors((prev) => ({
                  ...prev,
                  [field.key]: `Must be at most ${field.maxLength} characters.`,
                }));
                return;
              }
              setErrors((prev) => {
                const next = { ...prev };
                delete next[field.key];
                return next;
              });
              field.onChange?.(raw);
              return;
            }
            const parsed = Number(raw);
            if (
              raw.trim() === "" ||
              !Number.isFinite(parsed) ||
              (field.type === "integer" && !Number.isInteger(parsed))
            ) {
              setErrors((prev) => ({
                ...prev,
                [field.key]:
                  field.type === "integer" ? "Enter a whole number." : "Enter a valid number.",
              }));
              return;
            }
            if (field.minimum !== undefined && parsed < field.minimum) {
              setErrors((prev) => ({
                ...prev,
                [field.key]: `Must be at least ${field.minimum}.`,
              }));
              return;
            }
            if (field.maximum !== undefined && parsed > field.maximum) {
              setErrors((prev) => ({
                ...prev,
                [field.key]: `Must be at most ${field.maximum}.`,
              }));
              return;
            }
            setErrors((prev) => {
              const next = { ...prev };
              delete next[field.key];
              return next;
            });
            field.onChange?.(parsed);
          };

          return (
            <div key={field.key} className="flex flex-col gap-1">
              <Field label={field.title} error={errors[field.key]}>
                {field.type === "string" && field.multiline ? (
                  <Textarea
                    value={textValue}
                    placeholder={field.placeholder}
                    maxLength={field.maxLength}
                    disabled={disabled}
                    onChange={(event) => {
                      const next = event.target.value;
                      setDrafts((prev) => ({ ...prev, [field.key]: next }));
                    }}
                    onBlur={(event) => commitValue(event.target.value)}
                  />
                ) : (
                  <Input
                    type={field.type === "string" ? "text" : "number"}
                    value={textValue}
                    placeholder={field.placeholder}
                    min={field.minimum}
                    max={field.maximum}
                    step={field.type === "integer" ? 1 : "any"}
                    maxLength={field.maxLength}
                    disabled={disabled}
                    onChange={(event) => {
                      const next = event.target.value;
                      setDrafts((prev) => ({ ...prev, [field.key]: next }));
                    }}
                    onBlur={(event) => commitValue(event.target.value)}
                  />
                )}
              </Field>
              {field.description && (
                <Text size="meta" tone="muted" wrap>
                  {field.description}
                </Text>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
