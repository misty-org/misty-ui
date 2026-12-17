// Adapted from T3 Code GuestShareControls.tsx, GuestPendingMessages.
// 3230a8a3, MIT © 2026 T3 Tools Inc. See NOTICE.
import { useRef, useState } from "react";
import { MessageCircle, Paperclip } from "lucide-react";
import { Button } from "../controls/Button";
import { Checkbox } from "../controls/Checkbox";
import { Text } from "../display/Text";
import { Disclosure } from "../layout/Disclosure";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import { ComposerStatusRow } from "./MessageComposer";

export type GuestCommentFile = { readonly name: string; readonly text: string };

// T3 GuestMessageAttachments uses attachment links. Misty guest files
// remain inert plaintext inside the original comment, with no asset URLs.
export function GuestCommentFiles({
  files,
  selected,
  onToggle,
}: {
  files: readonly GuestCommentFile[];
  selected?: ReadonlySet<GuestCommentFile>;
  onToggle?(file: GuestCommentFile): void;
}) {
  return (
    <div className="grid min-w-0 gap-1">
      {files.map((file) => (
        <Disclosure
          key={file.name}
          kind="row"
          title={
            <span className="flex min-w-0 items-center gap-2">
              <Paperclip aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{file.name}</span>
              <Text tone="muted">
                {selected?.has(file)
                  ? "Included"
                  : new TextEncoder()
                      .encode(file.text)
                      .length.toLocaleString() + " bytes"}
              </Text>
            </span>
          }
        >
          <Text
            as="div"
            dir="auto"
            wrap
            className="max-h-48 select-text overflow-auto whitespace-pre-wrap px-3 [overflow-wrap:anywhere]"
          >
            {file.text}
          </Text>
          {onToggle && (
            <label className="flex min-h-9 cursor-pointer items-center gap-2 px-3">
              <Checkbox
                aria-label={"Include " + file.name + " in quote"}
                checked={selected?.has(file) ?? false}
                onCheckedChange={() => onToggle(file)}
              />
              <Text wrap>Include file text in quote</Text>
            </label>
          )}
        </Disclosure>
      ))}
    </div>
  );
}

export type GuestCommentEntry = {
  id: string;
  name: string;
  text: string;
  files?: readonly GuestCommentFile[];
  status: "pending" | "dismissed" | "quoted";
};

export function GuestCommentTray({
  messages,
  onResolve,
  onReturnToDraft,
}: {
  messages: readonly GuestCommentEntry[];
  onResolve(
    entry: GuestCommentEntry,
    action: "quote" | "dismiss" | "restore",
    files?: readonly GuestCommentFile[],
  ): string | undefined;
  onReturnToDraft(): void;
}) {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<ReadonlySet<GuestCommentFile>>(
    new Set(),
  );
  const close = useRef<HTMLButtonElement>(null);
  const backToDraft = useRef(false);
  const pending = messages.filter((message) => message.status === "pending");
  const reviewed = messages.filter((message) => message.status !== "pending");
  if (!messages.length) return null;
  const rows = history ? reviewed : pending;
  const summary =
    pending.length === 1
      ? "1 guest comment waiting"
      : pending.length + " guest comments waiting";
  const resolve = (
    message: GuestCommentEntry,
    action: "quote" | "dismiss" | "restore",
  ) => {
    const included = message.files?.filter((file) => selected.has(file));
    const issue =
      action === "quote" && included?.length
        ? onResolve(message, action, included)
        : onResolve(message, action);
    setError(issue ?? "");
    if (issue) return;
    setSelected(new Set());
    if (action === "quote") {
      backToDraft.current = true;
      setOpen(false);
    } else if (rows.length === 1) setHistory(!history);
  };
  return (
    <>
      <ComposerStatusRow
        icon={MessageCircle}
        actions={
          <Button
            variant="quiet"
            aria-label={
              pending.length
                ? "Review guest comments"
                : "Show reviewed guest comments"
            }
            onClick={() => {
              backToDraft.current = false;
              setSelected(new Set());
              setError("");
              setHistory(!pending.length);
              setOpen(true);
            }}
          >
            {pending.length ? "Review" : "Show"}
          </Button>
        }
      >
        <span aria-live="polite">
          {pending.length ? summary : "Guest comments reviewed"}
        </span>
      </ComposerStatusRow>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) setSelected(new Set());
          setOpen(value);
        }}
      >
        <DialogContent
          layout="scroll"
          size="md"
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.repeat) event.preventDefault();
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            close.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (backToDraft.current) {
              event.preventDefault();
              onReturnToDraft();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Guest comments</DialogTitle>
            <DialogDescription>
              Quoting adds guest text to your editable draft. Review it before
              sending to this shared thread and its agent. Dismissal leaves the
              original comment in the thread.
              {rows.some((message) => message.files?.length) &&
                " Open a file to review it. Only selected files enter your draft. Sending that draft shares their text with guests too."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="grid min-w-0 gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text weight="medium" wrap>
                  {history ? "Reviewed in this window" : summary}
                </Text>
                {(history || reviewed.length > 0) && (
                  <Button
                    variant="quiet"
                    onClick={() => {
                      setError("");
                      setSelected(new Set());
                      setHistory(!history);
                    }}
                  >
                    {history
                      ? "Waiting (" + pending.length + ")"
                      : "Reviewed (" + reviewed.length + ")"}
                  </Button>
                )}
              </div>
              {!rows.length && (
                <Text tone="muted" wrap>
                  No loaded comments in this list.
                </Text>
              )}
              <ol
                className="grid gap-3"
                aria-label={history ? "Reviewed comments" : summary}
                aria-live="polite"
              >
                {rows.map((message) => (
                  <li
                    key={message.id}
                    className="grid min-w-0 gap-2 border-t border-charcoal-border pt-3"
                  >
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <Text weight="medium" className="wrap-anywhere" wrap>
                        {message.name}
                      </Text>
                      {history && (
                        <Text tone="muted">
                          {message.status === "dismissed"
                            ? "Dismissed"
                            : "Quoted"}
                        </Text>
                      )}
                    </div>
                    <Text
                      as="div"
                      wrap
                      dir="auto"
                      className="select-text whitespace-pre-wrap [overflow-wrap:anywhere]"
                    >
                      {message.text}
                    </Text>
                    {!!message.files?.length && (
                      <GuestCommentFiles
                        files={message.files}
                        selected={selected}
                        onToggle={
                          history
                            ? undefined
                            : (file) =>
                                setSelected((previous) => {
                                  const next = new Set(previous);
                                  if (next.has(file)) next.delete(file);
                                  else next.add(file);
                                  return next;
                                })
                        }
                      />
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {history ? (
                        <Button
                          aria-label={"Restore comment from " + message.name}
                          onClick={() => resolve(message, "restore")}
                        >
                          Restore
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="quiet"
                            aria-label={"Dismiss comment from " + message.name}
                            onClick={() => resolve(message, "dismiss")}
                          >
                            Dismiss
                          </Button>
                          <Button
                            aria-label={
                              "Quote comment from " + message.name + " in draft"
                            }
                            onClick={() => resolve(message, "quote")}
                          >
                            {message.files?.some((file) => selected.has(file))
                              ? "Quote with selected files"
                              : "Quote in draft"}
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </DialogBody>
          <DialogFooter>
            {error && (
              <Text role="alert" tone="danger" wrap>
                {error}
              </Text>
            )}
            <Button ref={close} onClick={() => setOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
