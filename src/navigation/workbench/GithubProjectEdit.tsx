// Orca useProjectRowMutations with Misty's explicit review step.
import { useState } from "react";
import { Text } from "../../display/Text";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Textarea } from "../../controls/Textarea";
import { OptionSelect } from "../../controls/OptionSelect";
import {
  displayValue,
  type GithubProjectChange,
  type GithubProjectField,
  type GithubProjectItem,
} from "./GithubProjectTable";

interface EditProps {
  row: GithubProjectItem;
  field: GithubProjectField;
  viewer: string;
  busy: boolean;
  onCancel: () => void;
  onChange: (change: GithubProjectChange) => void;
}
export function GithubProjectEdit({
  row,
  field,
  viewer,
  busy,
  onCancel,
  onChange,
}: EditProps) {
  const old = Object.hasOwn(row.values, field.id)
    ? row.values[field.id]
    : undefined;
  const [value, setValue] = useState(old ?? "");
  const [review, setReview] = useState<string | null>();
  const select = field.kind === "SINGLE_SELECT" || field.kind === "ITERATION";
  const valid =
    value.trim() &&
    old !== value &&
    (!select || field.options.some((o) => o.id === value));
  return (
    <div className="grid min-w-0 gap-3">
      <Text weight="medium" tone="bright" wrap>
        {row.kind} #{row.number} · {row.title}
      </Text>
      <Text wrap>
        {field.name} · Current value {displayValue(field, old)}
      </Text>
      {review === undefined ? (
        <>
          {select ? (
            <OptionSelect
              aria-label={field.name}
              value={value}
              placeholder="Choose a value"
              options={field.options.map((o) => ({
                value: o.id,
                label: o.name,
              }))}
              onValueChange={setValue}
            />
          ) : field.kind === "TEXT" ? (
            <Textarea
              aria-label={field.name}
              value={value}
              maxLength={4096}
              onChange={(e) => setValue(e.target.value)}
            />
          ) : (
            <Input
              aria-label={field.name}
              type={field.kind === "NUMBER" ? "number" : "date"}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="quiet" onClick={onCancel}>
              Cancel
            </Button>
            {old !== undefined && (
              <Button variant="secondary" onClick={() => setReview(null)}>
                Clear value
              </Button>
            )}
            <Button
              disabled={!valid}
              variant="primary"
              onClick={() => setReview(value)}
            >
              Review change
            </Button>
          </div>
        </>
      ) : (
        <>
          <Text wrap className="whitespace-pre-wrap">
            {review === null
              ? "Clear " + field.name + " on GitHub?"
              : "Set " +
                field.name +
                " to " +
                displayValue(field, review) +
                " on GitHub?"}
          </Text>
          <Text wrap size="meta" tone="muted">
            This changes the shared project as @{viewer}.
          </Text>
          <div className="flex justify-end gap-2">
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => setReview(undefined)}
            >
              Back
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() =>
                onChange({
                  itemId: row.id,
                  itemRevision: row.revision,
                  fieldId: field.id,
                  value: review,
                })
              }
            >
              Confirm change
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
