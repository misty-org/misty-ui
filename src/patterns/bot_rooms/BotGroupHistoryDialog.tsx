// Orca BotGroupTurn and BotGroupReplyPicker, with a private review step
// before handoffs. MIT, Copyright (c) 2026 Lovecast Inc.
import { Check } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { Button } from "../../controls/Button";
import { Pressable } from "../../controls/Pressable";
import { OptionSelect } from "../../controls/OptionSelect";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";

type Line = {
  key: string;
  author: string;
  text: string;
  engine: string;
  selected: boolean;
  required: boolean;
};
type Props = {
  source?: string;
  options: { value: string; label: string }[];
  mode: string;
  lines: Line[];
  preview: string;
  error?: string;
  canCatchUp: boolean;
  onMode(mode: string): void;
  onCatchUp(): void;
  onToggle(key: string): void;
  onClose(): void;
  onApply(): void;
};

export function BotGroupHistoryDialog({
  source,
  options,
  mode,
  lines,
  preview,
  error,
  canCatchUp,
  onMode,
  onCatchUp,
  onToggle,
  onClose,
  onApply,
}: Props) {
  const count = lines.filter((line) => line.selected).length;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>
            {source
              ? "Hand off " + source + "’s reply"
              : "Include group history"}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text wrap size="meta" tone="muted">
            Choose who receives these messages. You’ll add your own request
            before running the selected local CLI.
          </Text>
          <OptionSelect
            aria-label="History recipients"
            value={mode}
            options={options}
            onValueChange={onMode}
          />
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-1">
            <Text size="meta">{count} selected</Text>
            {canCatchUp && (
              <Button variant="quiet" onClick={onCatchUp}>
                Select since last reply
              </Button>
            )}
          </div>
          <div
            role="group"
            aria-label="Previous group messages"
            className="grid min-w-0 max-h-48 gap-1 overflow-y-auto"
          >
            {lines.map((line) => (
              <Pressable
                key={line.key}
                wash="row"
                selected={line.selected}
                aria-pressed={line.selected}
                disabled={line.required}
                className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left"
                onClick={() => onToggle(line.key)}
              >
                <div className="grid min-w-0 flex-1">
                  <Text size="meta" weight="medium">
                    {line.author}
                    {line.engine && " via " + line.engine}
                  </Text>
                  <Text size="control" tone="muted">
                    {line.text}
                  </Text>
                </div>
                {line.selected && <Check aria-hidden />}
              </Pressable>
            ))}
          </div>
          {preview && (
            <Textarea
              aria-label="Exact history to include"
              readOnly
              rows={5}
              value={preview}
              variant="code"
            />
          )}
          {!!count && !preview && (
            <Text wrap size="meta" tone="changed" role="alert">
              Too much history. Choose fewer or shorter messages.
            </Text>
          )}
          {error && (
            <Text wrap size="meta" tone="danger" role="alert">
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!mode || !preview || !!error}
            onClick={onApply}
          >
            Add to request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
