// Adapted from Orca's components/bots/items/{BotItemPane,BotItemStepper,
// BotItemCommentBox}. MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FilePenLine,
  Inbox,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Textarea } from "../../controls/Textarea";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { NavRow, NavRowLabel } from "../NavRow";
import { BotItemTriage, type TriageAction } from "./BotItemTriage";

export type BotItemAction = "back" | "previous" | "next";
export interface BotReviewItem {
  id: string;
  title: string;
  status: string;
  agent: string;
  revision?: number;
  triage?: "active" | "snoozed" | "resolved";
  until?: number;
}
interface Props {
  items: readonly BotReviewItem[];
  shortcuts: Record<BotItemAction, string>;
  bind(
    root: HTMLElement,
    onAction: (action: BotItemAction) => void,
  ): () => void;
  renderItem(
    item: BotReviewItem,
    note: ReactNode,
    onOpened: () => void,
  ): ReactNode;
  onSave?(item: BotReviewItem, note: string): Promise<void>;
  onTriage?(item: BotReviewItem, action: TriageAction): Promise<void>;
}

function deferred(item: BotReviewItem) {
  return item.triage === "snoozed" || item.triage === "resolved";
}

export function BotItemReview({
  items,
  shortcuts,
  bind,
  renderItem,
  onSave,
  onTriage,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string>();
  const [selectedRevision, setSelectedRevision] = useState<number>();
  const [walk, setWalk] = useState<string[]>([]);
  const [drafts, setDrafts] = useState(new Map<string, string>());
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [triageError, setTriageError] = useState(false);
  const [showDeferred, setShowDeferred] = useState(false);
  const [notice, setNotice] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const restore = useRef<string | undefined>(undefined);
  const stepFocus = useRef<BotItemAction | undefined>(undefined);
  const selection = query.trim().toLowerCase();
  const laterCount = items.filter(deferred).length;
  const later = showDeferred && laterCount > 0;
  const queue = items.filter((row) => deferred(row) === later);
  const filtered = queue.filter((row) =>
    [row.title, row.status, row.agent]
      .join(" ")
      .toLowerCase()
      .includes(selection),
  );
  // Orca shared/bots/bot-item-walk. Keep the filtered order at opening.
  // New arrivals wait for Back. Never retain unavailable message content.
  const available = new Map(queue.map((row) => [row.id, row]));
  const visible = active
    ? walk.flatMap((id) => available.get(id) ?? [])
    : filtered;
  const index = visible.findIndex((row) => row.id === active);
  const item = visible[index];
  const note = item ? (drafts.get(item.id) ?? "") : "";
  const place = index + 1 + " of " + visible.length;
  const close = () => {
    if (saving) return;
    setActive(undefined);
    setOpen(false);
    setEditing(false);
    setError(false);
    setShowDeferred(false);
    setNotice("");
  };
  const select = (row: BotReviewItem) => {
    setNotice("");
    setError(false);
    setTriageError(false);
    setEditing(drafts.has(row.id));
    setSelectedRevision(row.revision);
    setActive(row.id);
  };
  async function triage(action: TriageAction) {
    if (
      !item?.triage ||
      item.revision !== selectedRevision ||
      !onTriage ||
      saving ||
      note
    )
      return;
    setSaving(true);
    setTriageError(false);
    try {
      await onTriage(item, action);
      restore.current = item.id;
      setActive(undefined);
    } catch {
      setTriageError(true);
    } finally {
      setSaving(false);
    }
  }
  const act = (action: BotItemAction) => {
    if (!item || saving) return;
    if (action === "back") {
      restore.current = item.id;
      setActive(undefined);
      return;
    }
    const next = visible[index + (action === "next" ? 1 : -1)];
    if (!next) {
      setNotice(action === "next" ? "Last item" : "First item");
      return;
    }
    stepFocus.current = action;
    select(next);
  };
  useLayoutEffect(() => {
    if (!open || !item || !root.current) return;
    return bind(root.current, act);
  });
  useLayoutEffect(() => {
    if (!open) return;
    if (item) {
      const preferred = root.current?.querySelector<HTMLButtonElement>(
        '[data-bot-item-step="' + (stepFocus.current ?? "back") + '"]',
      );
      const next = preferred && !preferred.disabled ? preferred : root.current;
      next?.focus({ preventScroll: true });
      stepFocus.current = undefined;
    } else if (active || restore.current) {
      const row = restore.current && rows.current.get(restore.current);
      (row || search.current)?.focus();
      restore.current = undefined;
      setActive(undefined);
    }
  }, [open, active, item?.id]);

  const draft =
    item && onSave ? (
      <div className="flex shrink-0 flex-col gap-1.5 px-2 py-1.5">
        {editing && (
          <Textarea
            aria-label="Private reply draft"
            rows={2}
            maxLength={8000}
            placeholder="Write a private draft. Only your text is saved."
            value={note}
            disabled={saving}
            onChange={(e) => {
              const value = e.currentTarget.value;
              const updated = new Map(drafts);
              if (value) updated.set(item.id, value);
              else updated.delete(item.id);
              setDrafts(updated);
              setError(false);
            }}
          />
        )}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Text
            size="caption"
            tone="muted"
            className="min-w-0 flex-1"
            wrap
            role="status"
          >
            {error
              ? "Couldn’t save. Your draft is still here."
              : "Only you can see this draft."}
          </Text>
          <Button
            icon={FilePenLine}
            size="sm"
            disabled={saving || (editing && !note.trim())}
            onClick={async () => {
              if (!editing) {
                setEditing(true);
                return;
              }
              setSaving(true);
              try {
                await onSave(item, note);
                const updated = new Map(drafts);
                updated.delete(item.id);
                setDrafts(updated);
                close();
              } catch {
                setError(true);
              } finally {
                setSaving(false);
              }
            }}
          >
            {editing ? "Save local draft" : "Draft a reply"}
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <>
      <Button
        variant="quiet"
        icon={Inbox}
        className="self-start"
        ref={trigger}
        onClick={() => setOpen(true)}
      >
        Review agent items <Badge>{items.length - laterCount}</Badge>
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) close();
        }}
      >
        <DialogContent
          ref={root}
          size="lg"
          layout="scroll"
          className="h-[min(78dvh,44rem)]"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            search.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
          onEscapeKeyDown={(event) => {
            if (event.isComposing || event.keyCode === 229 || saving || item) {
              event.preventDefault();
              if (!event.isComposing && event.keyCode !== 229 && !event.repeat)
                act("back");
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Agent items</DialogTitle>
            <DialogDescription>
              {item
                ? "Open the original thread to answer a question or review an approval."
                : "Questions, approvals, failures and unread updates from loaded threads."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex min-h-0 flex-1 flex-col gap-2">
            {item ? (
              <>
                <div
                  className="flex min-w-0 shrink-0 items-center gap-1"
                  role="group"
                  aria-label={"Item " + place}
                >
                  <IconButton
                    label="Back to items"
                    shortcut={shortcuts.back}
                    data-bot-item-step="back"
                    disabled={saving}
                    onClick={() => act("back")}
                  >
                    <ArrowLeft />
                  </IconButton>
                  <Text size="meta" className="min-w-0 flex-1" tone="muted">
                    {item.status}
                  </Text>
                  <Text
                    size="caption"
                    tone="muted"
                    className="shrink-0 tabular-nums"
                    aria-hidden
                  >
                    {index + 1} / {visible.length}
                  </Text>
                  <IconButton
                    label="Previous item"
                    shortcut={shortcuts.previous}
                    data-bot-item-step="previous"
                    disabled={saving || index === 0}
                    onClick={() => act("previous")}
                  >
                    <ChevronUp />
                  </IconButton>
                  <IconButton
                    label="Next item"
                    shortcut={shortcuts.next}
                    data-bot-item-step="next"
                    disabled={saving || index === visible.length - 1}
                    onClick={() => act("next")}
                  >
                    <ChevronDown />
                  </IconButton>
                  <span className="sr-only" aria-live="polite">
                    {notice || "Item " + place + ", " + item.title}
                  </span>
                </div>
                {item.triage &&
                  onTriage &&
                  item.revision !== selectedRevision && (
                    <Text size="meta" role="status" wrap>
                      New activity arrived. Reopen this item before updating it.
                    </Text>
                  )}
                {item.triage &&
                  onTriage &&
                  item.revision === selectedRevision && (
                    <BotItemTriage
                      state={item.triage}
                      until={item.until}
                      disabled={saving || !!note}
                      error={triageError}
                      change={(action) => void triage(action)}
                    />
                  )}
                {renderItem(item, draft, close)}
              </>
            ) : (
              <>
                <SearchField
                  ref={search}
                  aria-label="Search agent items"
                  value={query}
                  maxLength={500}
                  placeholder="Search agent items"
                  onChange={(event) => setQuery(event.target.value)}
                />
                {laterCount > 0 && (
                  <Button
                    size="sm"
                    variant="quiet"
                    className="self-start"
                    onClick={() => setShowDeferred(!later)}
                  >
                    {later ? "Back to inbox" : "Snoozed and resolved"}
                    <Badge>
                      {later ? items.length - laterCount : laterCount}
                    </Badge>
                  </Button>
                )}
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {!visible.length && (
                    <Text tone="muted" role="status">
                      {queue.length ? "No matching items" : "All caught up"}
                    </Text>
                  )}
                  {visible.map((row) => (
                    <NavRow
                      key={row.id}
                      tone="page"
                      ref={(node) => {
                        if (node) rows.current.set(row.id, node);
                        else rows.current.delete(row.id);
                      }}
                      onClick={() => {
                        setWalk(filtered.map((item) => item.id));
                        select(row);
                      }}
                    >
                      <NavRowLabel>{row.title}</NavRowLabel>
                      <Text size="caption" tone="muted" className="min-w-0">
                        {row.agent}
                      </Text>
                      <Badge>
                        {row.triage === "resolved"
                          ? "Resolved"
                          : row.triage === "snoozed"
                            ? "Snoozed"
                            : row.status}
                      </Badge>
                    </NavRow>
                  ))}
                </div>
              </>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
