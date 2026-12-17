// T3 Code SnapShotCoordinator.tsx (3230a8a3, MIT © 2026 T3 Tools Inc.)
// with separate selection, preview and attachment actions for a private draft.
import { useRef } from "react";
import { Button } from "../controls/Button";
import { Field } from "../controls/Field";
import { OptionSelect } from "../controls/OptionSelect";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

export function WindowSnapShotPicker(props: {
  agentName: string;
  options: { value: string; label: string }[];
  selected: string;
  preview?: string;
  busy?: "listing" | "capturing" | "attaching";
  error?: string;
  onSelect(value: string): void;
  onList(): void;
  onPreview(): void;
  onAttach(): void;
  onClose(): void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const pending = !!props.busy;
  const adding = props.busy === "attaching";
  const title = props.options.find(
    (option) => option.value === props.selected,
  )?.label;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !adding) props.onClose();
      }}
    >
      <DialogContent
        size="lg"
        layout="scroll"
        hideClose={adding}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancel.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Window snapshot</DialogTitle>
          <DialogDescription>
            Choose one window on this Mac. Check the preview for sensitive
            details before attaching it to your private draft for{" "}
            {props.agentName}. Nothing runs or posts here.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 content-start gap-3">
          <Field label="Window">
            <OptionSelect
              aria-label="Window"
              value={props.selected}
              placeholder="Choose a window"
              options={props.options}
              disabled={pending || !props.options.length}
              onValueChange={props.onSelect}
            />
          </Field>
          {title && (
            <Text size="meta" tone="muted" wrap>
              {title}
            </Text>
          )}
          {props.busy ? (
            <PaneLoading
              row
              label={
                props.busy === "listing"
                  ? "Checking windows"
                  : adding
                    ? "Preparing attachment"
                    : "Capturing window"
              }
            />
          ) : !props.error && !props.options.length ? (
            <Text tone="muted" wrap>
              No named windows are available. Check Screen Recording access for
              Misty in System Settings and refresh.
            </Text>
          ) : null}
          {props.error && (
            <Text role="alert" tone="danger" wrap>
              {props.error}
            </Text>
          )}
          {props.preview && (
            <img
              alt="Selected window preview"
              className="max-h-80 w-full rounded-lg object-contain"
              src={props.preview}
            />
          )}
        </DialogBody>
        <DialogFooter className="flex-wrap">
          <Button
            variant="quiet"
            ref={cancel}
            disabled={adding}
            onClick={props.onClose}
          >
            Cancel
          </Button>
          <Button variant="quiet" disabled={pending} onClick={props.onList}>
            Refresh windows
          </Button>
          <Button
            variant={props.preview ? "secondary" : "primary"}
            disabled={pending || !title}
            onClick={props.onPreview}
          >
            {props.preview ? "Retake" : "Capture preview"}
          </Button>
          {props.preview && (
            <Button
              variant="primary"
              disabled={pending || !title}
              onClick={props.onAttach}
            >
              Attach to draft
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
