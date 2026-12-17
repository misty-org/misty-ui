// Adapted from T3 Code ThreadWorkspaceDialog.tsx, 3230a8a3.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useLayoutEffect, useRef, useState } from "react";
import { Folder, FolderOpen } from "lucide-react";
import { Button } from "../controls/Button";
import { ChoiceList } from "../controls/ChoiceList";
import { SearchField } from "../controls/SearchField";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import { foldSearchText } from "../navigation/workbench/tracker_search";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogFooter,
  DialogTitle,
} from "../overlays/Dialog";

export interface ThreadWorkspaceOption {
  label: string;
  folder?: string;
}

export interface ThreadWorkspaceReview {
  current: string;
  projects: ThreadWorkspaceOption[];
  scratch?: ThreadWorkspaceOption;
  choose(signal: AbortSignal): Promise<ThreadWorkspaceOption | undefined>;
  move(selection: ThreadWorkspaceOption, signal: AbortSignal): Promise<void>;
}

export interface ThreadWorkspaceDialogProps {
  /** Stable for this request. Mount a fresh dialog when the thread changes. */
  read(signal: AbortSignal): Promise<ThreadWorkspaceReview>;
  onMoved(): void;
  onClose(): void;
}

/** Review the exact working folder for the next local CLI session. */
export function ThreadWorkspaceDialog({
  read,
  onMoved,
  onClose,
}: ThreadWorkspaceDialogProps) {
  const [review, setReview] = useState<ThreadWorkspaceReview>();
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<ThreadWorkspaceOption>();
  const [directory, setDirectory] = useState<ThreadWorkspaceOption>();
  const [pending, setPending] = useState<
    "read" | "choose" | "move" | undefined
  >("read");
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const locked = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    locked.current = false;
    setReview(undefined);
    setError("");
    setSelection(undefined);
    setDirectory(undefined);
    setSearch("");
    setPending("read");
    void read(signal)
      .then((value) => {
        if (!signal.aborted) setReview(value);
      })
      .catch(() => {
        if (!signal.aborted)
          setError(
            "Couldn’t verify this private thread. Check your connection and select this computer when the thread is idle.",
          );
      })
      .finally(() => {
        if (!signal.aborted) setPending(undefined);
      });
    return () => controller.abort();
  }, [read]);
  const query = foldSearchText(search.trim());
  const projects =
    review?.projects.filter(
      (project) =>
        !query ||
        foldSearchText(project.label).includes(query) ||
        (project.folder && foldSearchText(project.folder).includes(query)),
    ) ?? [];
  const choices = [
    ...(!query && directory ? [directory] : []),
    ...(!query && review?.scratch ? [review.scratch] : []),
    ...projects,
  ];
  const target = choices.find((item) => item === selection);
  const changeSearch = (value: string) => {
    if (locked.current) return;
    setSearch(value);
    setSelection(undefined);
  };
  const submit = async (action: "choose" | "move") => {
    const signal = request.current?.signal;
    if (
      !signal ||
      signal.aborted ||
      locked.current ||
      !review ||
      (!target && action === "move")
    )
      return;
    locked.current = true;
    setPending(action);
    setError("");
    try {
      if (action === "choose") {
        const value = await review.choose(signal);
        if (!signal.aborted && value) {
          setSearch("");
          setDirectory(value);
          setSelection(value);
        }
      } else if (target) {
        await review.move(target, signal);
        if (!signal.aborted) onMoved();
      }
    } catch {
      if (!signal.aborted) {
        setSelection(undefined);
        if (action === "move") {
          setReview(undefined);
          setError(
            "Couldn’t confirm the move. Reopen this dialog to check the current folder before trying again.",
          );
        } else {
          setError(
            "Choose a different folder already linked on this computer.",
          );
        }
      }
    } finally {
      if (!signal.aborted) {
        locked.current = false;
        setPending(undefined);
      }
    }
  };
  const close = () => {
    if (locked.current) return;
    request.current?.abort();
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        size="md"
        layout="scroll"
        hideClose={pending === "move" || pending === "choose"}
        onOpenAutoFocus={(event) => {
          if (input.current) {
            event.preventDefault();
            input.current.focus();
          }
        }}
        onEscapeKeyDown={(event) => {
          if (
            event.isComposing ||
            event.keyCode === 229 ||
            event.repeat ||
            search
          ) {
            event.preventDefault();
            if (!event.isComposing && event.keyCode !== 229) changeSearch("");
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Move thread to folder</DialogTitle>
          <DialogDescription>
            The next turn on this computer starts a fresh CLI session in the
            selected folder. Your conversation stays in this thread. Files,
            schedules and permissions stay unchanged.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid min-w-0 gap-3">
            {review && (
              <Text
                as="div"
                wrap
                className="select-text [overflow-wrap:anywhere]"
              >
                Current folder — {review.current}
              </Text>
            )}
            {(review || pending === "read") && (
              <SearchField
                ref={input}
                type="text"
                role="searchbox"
                value={search}
                onChange={(event) => changeSearch(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Escape" &&
                    (event.nativeEvent.isComposing || event.keyCode === 229)
                  )
                    event.stopPropagation();
                }}
                disabled={!!pending && pending !== "read"}
                placeholder="Search projects or paths"
                aria-label="Search projects"
              />
            )}
            {review && (
              <>
                {choices.length ? (
                  <ChoiceList
                    label="Working folder"
                    options={choices.map((item, i) => ({
                      value: String(i),
                      label: item.label,
                      description: item.folder,
                      icon: item === selection ? FolderOpen : Folder,
                    }))}
                    selected={target ? [String(choices.indexOf(target))] : []}
                    onSelect={(id) => setSelection(choices[Number(id)])}
                    disabled={!!pending}
                    className="max-h-56 overflow-y-auto"
                  />
                ) : (
                  <Text wrap tone="muted">
                    {query
                      ? "No matching projects."
                      : "No other project folders are linked on this computer."}
                  </Text>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    disabled={!!pending}
                    onClick={() => void submit("choose")}
                  >
                    Choose linked folder
                  </Button>
                  {target && (
                    <Button
                      variant="quiet"
                      disabled={!!pending}
                      onClick={() => setSelection(undefined)}
                    >
                      Clear selection
                    </Button>
                  )}
                </div>
                {target && (
                  <Text
                    role="status"
                    as="div"
                    wrap
                    className="select-text [overflow-wrap:anywhere]"
                  >
                    Next local session — {target.folder || target.label}
                  </Text>
                )}
              </>
            )}
            {pending && (
              <PaneLoading
                inline
                label={
                  pending === "read"
                    ? "Checking thread and folders"
                    : pending === "choose"
                      ? "Checking folder"
                      : "Updating working folder"
                }
              />
            )}
            {error && (
              <Text role="alert" tone="danger" wrap>
                {error}
              </Text>
            )}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="secondary"
            disabled={pending === "move" || pending === "choose"}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            disabled={!target || !!pending}
            onClick={() => void submit("move")}
          >
            Move thread
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
