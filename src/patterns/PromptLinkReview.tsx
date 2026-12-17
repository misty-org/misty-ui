import { PaneLoading } from "../feedback/PaneLoading";
import { Button } from "../controls/Button";
import { Field } from "../controls/Field";
import { OptionSelect } from "../controls/OptionSelect";
import { Textarea } from "../controls/Textarea";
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

export type PromptLinkReviewProps = {
  spaceName: string;
  reference?: string;
  suggestion?: string;
  removed: number;
  text: string;
  options?: Array<{ value: string; label: string }>;
  target: string;
  matchNotice?: string;
  modelPicker?: {
    loading: boolean;
    value: string;
    options?: Array<{ value: string; label: string }>;
    alternative: boolean;
    onLoad: () => void;
    onSelect: (value: string) => void;
  };
  error?: string;
  loading: boolean;
  creating: boolean;
  saving?: boolean;
  onSave?: () => void;
  onChange: (value: string) => void;
  onSelect: (value: string) => void;
  onLoad: () => void;
  onCreate: () => void;
  onClose: () => void;
};

/** External links only provide draft text. Choosing a destination and sending
 * are separate deliberate actions, even if a single agent is available. */
export function PromptLinkReview(props: PromptLinkReviewProps) {
  const {
    spaceName,
    reference,
    suggestion,
    removed,
    text,
    options,
    matchNotice,
    modelPicker,
    error,
    loading,
    creating,
    saving,
    target,
  } = props;
  const busy = loading || creating || saving || modelPicker?.loading;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !creating && !saving) props.onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Review prompt link</DialogTitle>
          <DialogDescription>
            Check the instructions before creating a private draft in{" "}
            {spaceName}. You decide when to send it.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          {reference && (
            <Text size="control" wrap>
              Link reference
            </Text>
          )}
          {reference && (
            <Text size="meta" tone="muted" wrap className="break-all">
              {reference}
            </Text>
          )}
          {suggestion && (
            <Text size="meta" tone="muted" wrap className="break-all">
              The link suggests {suggestion}. Your agent settings stay
              unchanged.
            </Text>
          )}
          {removed > 0 && (
            <Text role="status" size="control" tone="waiting" wrap>
              {removed === 1
                ? "Removed one hidden character."
                : "Removed " + removed + " hidden characters."}{" "}
              Check the edited text carefully.
            </Text>
          )}
          <Field label="Draft">
            <Textarea
              rows={7}
              value={text}
              onChange={(e) => props.onChange(e.target.value)}
              disabled={creating || saving}
              spellCheck={false}
              autoFocus
            />
          </Field>
          {(loading || creating || saving) && (
            <PaneLoading
              inline
              label={
                saving
                  ? "Saving local draft"
                  : loading
                    ? "Finding private agents"
                    : "Creating draft"
              }
            />
          )}
          {options?.length ? (
            <Field label="Private agent">
              <OptionSelect
                aria-label="Private agent"
                options={[
                  { value: "", label: "Choose an agent", disabled: true },
                  ...options,
                ]}
                placeholder="Choose an agent"
                value={target}
                disabled={busy}
                onValueChange={props.onSelect}
              />
            </Field>
          ) : options && !loading ? (
            <Text size="control" tone="muted" wrap>
              No writable private agent is available in this Space.
            </Text>
          ) : null}
          {matchNotice && (
            <Text size="meta" tone="muted" role="status" wrap>
              {matchNotice}
            </Text>
          )}
          {modelPicker && (
            <>
              {modelPicker.loading ? (
                <PaneLoading inline label="Checking local models" />
              ) : modelPicker.options?.length ? (
                <Field label="Model for this thread">
                  <OptionSelect
                    aria-label="Model for this thread"
                    options={[
                      { value: "", label: "Keep agent settings" },
                      ...modelPicker.options.map((option) => ({
                        ...option,
                        value: "model/" + option.value,
                      })),
                    ]}
                    value={
                      modelPicker.value ? "model/" + modelPicker.value : ""
                    }
                    disabled={busy}
                    onValueChange={(key) =>
                      modelPicker.onSelect(key.slice("model/".length))
                    }
                  />
                </Field>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={modelPicker.onLoad}
                  >
                    {modelPicker.options ? "Check again" : "Choose local model"}
                  </Button>
                  <Text
                    size="meta"
                    tone="muted"
                    className="min-w-32 flex-1"
                    wrap
                  >
                    {modelPicker.options
                      ? "No models are available for this agent on this computer. You can still draft."
                      : "Optional. Check the local CLI for this thread only."}
                  </Text>
                </div>
              )}
              {modelPicker.alternative && (
                <Text size="meta" tone="waiting" role="status" wrap>
                  The suggestion is unavailable for this agent. Keep its
                  settings or choose a local model.
                </Text>
              )}
            </>
          )}
          <Text size="meta" tone="muted" wrap>
            {options?.length
              ? props.onSave
                ? "Create draft opens an empty private thread. Save local draft keeps only the edited text. Neither sends a message."
                : "Create draft opens an empty private thread. Your text stays on this device until you send it."
              : props.onSave
                ? "Local drafts keep only the edited text on this device. Your files, repositories and agent permissions stay unchanged."
                : "Opening a link leaves your files, repositories and agent permissions unchanged."}
          </Text>
          {error && (
            <Text size="control" tone="danger" role="alert" wrap>
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter className="flex-wrap">
          <Button
            variant="quiet"
            disabled={creating || saving}
            onClick={props.onClose}
          >
            Cancel
          </Button>
          {props.onSave && (
            <Button
              variant="secondary"
              disabled={busy || !text.trim()}
              onClick={props.onSave}
            >
              Save local draft
            </Button>
          )}
          {options?.length ? (
            <Button
              variant="primary"
              disabled={!text.trim() || !target || busy}
              onClick={props.onCreate}
            >
              Create draft
            </Button>
          ) : (
            <Button
              variant="primary"
              disabled={busy || !text.trim()}
              onClick={props.onLoad}
            >
              {options || error ? "Try again" : "Choose agent"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
