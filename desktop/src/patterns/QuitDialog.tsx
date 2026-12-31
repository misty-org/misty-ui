import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

export function QuitDialog(props: {
  activity?: string;
  error?: string;
  busy: boolean;
  onCancel(): void;
  onHide(): void;
  onStop(): void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !props.busy) props.onCancel();
      }}
    >
      <DialogContent hideClose>
        <DialogHeader>
          <DialogTitle>Quit Misty?</DialogTitle>
          <DialogDescription>
            Hiding Misty keeps agents and terminals running. Quitting stops active agents, closes
            terminals, and shuts down all Misty background processes, including misty-agents.
          </DialogDescription>
        </DialogHeader>
        {props.activity || props.error ? (
          <DialogBody>
            {props.activity && (
              <Text as="p" wrap>
                {props.activity}
              </Text>
            )}
            {props.error && (
              <Text as="p" wrap role="alert" tone="danger">
                {props.error}
              </Text>
            )}
          </DialogBody>
        ) : null}
        <DialogFooter>
          <Button variant="quiet" disabled={props.busy} onClick={props.onCancel}>
            Cancel
          </Button>
          <Button variant="secondary" disabled={props.busy} onClick={props.onStop}>
            Stop and quit
          </Button>
          <Button variant="primary" disabled={props.busy} onClick={props.onHide}>
            Hide Misty
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
