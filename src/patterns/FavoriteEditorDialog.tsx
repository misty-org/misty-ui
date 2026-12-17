// T3 Code OpenInPicker.tsx, 3230a8a3 (MIT © 2026 T3 Tools Inc.).
// Only list verified local editors and show the exact checkout before opening.
import { useRef } from "react";
import { Button } from "../controls/Button";
import { ChoiceList } from "../controls/ChoiceList";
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

export function FavoriteEditorDialog({
  path,
  editors,
  selected,
  error,
  loading,
  opening,
  onSelect,
  onOpen,
  onClose,
}: {
  path?: string;
  editors: ReadonlyArray<{ label: string; value: string }>;
  selected?: string;
  error?: string;
  loading: boolean;
  opening: boolean;
  onSelect(id: string): void;
  onOpen(): void;
  onClose(): void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const choice = editors.find((editor) => editor.value === selected);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!opening && !open) onClose();
      }}
    >
      <DialogContent
        size="md"
        layout="scroll"
        hideClose={opening}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancel.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.repeat && event.key === "Enter") event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Open checkout in editor</DialogTitle>
          <DialogDescription>
            Your editor will have access to this local folder. Misty remembers
            your last editor on this desktop.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid min-w-0 gap-3">
            {loading ? (
              <PaneLoading inline label="Checking local editors" />
            ) : null}
            {path && (
              <Text
                as="div"
                size="control"
                className="select-text font-mono whitespace-pre-wrap [overflow-wrap:anywhere]"
              >
                {path}
              </Text>
            )}
            {editors.length > 0 && (
              <ChoiceList
                label="Installed editors"
                selected={selected ? [selected] : []}
                options={editors}
                disabled={opening}
                onSelect={onSelect}
              />
            )}
            {error && (
              <Text wrap tone="danger" size="control" role="alert">
                {error}
              </Text>
            )}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="quiet"
            ref={cancel}
            onClick={onClose}
            disabled={opening}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!!error || !choice || !path || loading || opening}
            onClick={onOpen}
          >
            {choice ? "Open in " + choice.label : "Open"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
