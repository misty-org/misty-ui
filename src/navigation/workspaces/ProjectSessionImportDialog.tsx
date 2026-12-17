// T3 Code 3230a8a3 WelcomePage ImportCandidateList and IMPORT_SOURCE_NAMES.
// Selection starts empty. You review an individual local transcript before
// saving a reference or linking a private thread. MIT © 2026 T3 Tools Inc.
import { useState } from "react";
import { ArrowLeft, Bookmark, FolderSearch, RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import { SearchablePicker } from "../../overlays/SearchablePicker";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogHeader,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "../../overlays/Dialog";

type Session = {
  id: string;
  title: string;
  modifiedMs: number;
  provider: string;
  saved: boolean;
  missing?: boolean;
  bound?: {threadId: string};
};
type SessionReview = {
  targets: readonly {id: string; name: string}[];
  imported?: {threadId: string; name: string};
};
type Transcript = {
  canResume?: boolean;
  id: string;
  title: string;
  messages: readonly { role: "user" | "assistant"; text: string }[];
};
const labels = {
  scan: "Finding sessions",
  read: "Reading session",
  save: "Updating saved sessions",
  check: "Checking access",
  targets: "Checking private agents",
  import: "Linking private thread",
  open: "Opening private thread",
};
type List = "all" | "saved";

function PlainTranscript({
  transcript,
  provider,
}: {
  transcript: Transcript;
  provider: string;
}) {
  const [limit, show] = useState(100);
  const visible = transcript.messages.slice(0, limit);
  // No Markdown renderer, message actions, URL handling, telemetry or composer.
  return (
    <div
      role="region"
      aria-label="Local transcript"
      data-private-editor=""
      translate="no"
      spellCheck={false}
      className="grid min-w-0 gap-3"
    >
      <Text size="control" weight="medium" wrap>
        {transcript.title || provider}
      </Text>
      {!visible.length && (
        <Text tone="muted" wrap>
          No user or assistant messages were recorded.
        </Text>
      )}
      {visible.map((message, index) => (
        <article className="grid min-w-0 gap-1 border-t pt-2" key={index}>
          <Text size="meta" weight="medium" tone="muted">
            {message.role === "user" ? "You" : provider}
          </Text>
          <div
            dir="auto"
            className="min-w-0 select-text whitespace-pre-wrap break-words"
          >
            <Text size="control" bare>
              {message.text}
            </Text>
          </div>
        </article>
      ))}
      {visible.length < transcript.messages.length && (
        <Button variant="quiet" onClick={() => show(limit + 100)}>
          Show more messages
        </Button>
      )}
    </div>
  );
}
export function ProjectSessionImportDialog({
  project,
  folder,
  rows,
  transcript,
  error,
  pending,
  onClose,
  onScan,
  onRead,
  onChange,
  onBack,
  resume,
  onPrepare,
  onImport,
  onOpenThread,
}: {
  project: string;
  folder: string;
  rows?: readonly Session[];
  transcript?: Transcript;
  error?: string;
  pending?: keyof typeof labels;
  onClose(): void;
  onScan(): void;
  onRead(id: string): void;
  onChange(id: string, saved: boolean): void;
  onBack(): void;
  resume?: SessionReview;
  onPrepare?(id: string): void;
  onImport?(id: string, targetId: string): void;
  onOpenThread?(id: string): void;
}) {
  const [query, search] = useState("");
  const [list, choose] = useState<List>("all");
  const [limit, show] = useState(50);
  const saved = rows?.filter((row) => row.saved) ?? [];
  const active =
    transcript && rows?.find((row) => row.id === transcript.id && !row.missing);
  const busy = !!pending;
  const [choice, chooseAgent] = useState<{session: string; agent: string}>();
  const target = active && choice?.session === active.id
    ? resume?.targets.find((agent) => agent.id === choice.agent)
    : undefined;
  const canLink = active && !active.bound && transcript?.canResume === true;
  const confirmation = canLink ? resume : undefined;
  const q = query.trim().toLowerCase();
  const matches = (list === "saved" ? saved : (rows ?? [])).filter((row) =>
    (row.title + " " + row.provider).toLowerCase().includes(q),
  );
  const visible = matches.slice(0, limit);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="lg" layout="scroll" data-private-editor="">
        <DialogHeader>
          <DialogTitle>
            {confirmation ? "Continue in a private thread" : active ? "Recent local transcript" : "Import CLI sessions"}
          </DialogTitle>
          <DialogDescription>
            {confirmation
              ? project + " in Personal."
              : active
                ? "Text only. Up to the last 200 messages (2 MiB)."
                : "Scan the linked checkout for " + project + "."}{" "}
            Session titles, transcripts and CLI credentials stay on this computer.
          </DialogDescription>
        </DialogHeader>
        <DialogBody
          key={confirmation ? "confirm" : active?.id ?? "list"}
          className="flex min-w-0 flex-col gap-3"
        >
          {error && (
            <Text tone="danger" role="alert" wrap>
              {error}
            </Text>
          )}
          {pending && <PaneLoading label={labels[pending]} inline />}
          {!rows && !pending && (
            <div className="grid min-w-0 gap-2">
              <Text size="control" wrap>
                Look for up to 50 Claude Code, Codex and Pi sessions in this
                checkout. Files larger than 32 MiB are skipped. Choose a session
                to review its text.
              </Text>
              <Text size="meta" tone="muted" wrap>
                {folder}
              </Text>
            </div>
          )}
          {active && transcript && pending !== "check" ? (
            confirmation ? (
              <div className="grid min-w-0 gap-3">
                <div className="grid min-w-0 gap-1">
                  <Text weight="medium" wrap>{transcript.title || active.provider}</Text>
                  <Text size="meta" tone="muted" wrap>{active.provider + " in " + folder}</Text>
                </div>
                {confirmation.imported ? (
                  <Text wrap>This session already has a private thread with {confirmation.imported.name}. Open it to continue.</Text>
                ) : confirmation.targets.length ? (
                  <>
                    <Text wrap>Choose the agent for this session. Misty syncs only the new private thread’s details. Your CLI history stays local.</Text>
                    <SearchablePicker
                      variant="field"
                      value={target?.id}
                      label="Private agent"
                      placeholder="Choose an agent"
                      searchLabel="Find an agent"
                      emptyLabel="No matching agents"
                      disabled={busy}
                      options={confirmation.targets.map((agent) => ({
                        value: agent.id,
                        label: agent.name,
                      }))}
                      onPick={(agent) => chooseAgent({ session: active.id, agent })}
                    />
                    <Text size="meta" tone="muted" wrap>
                      Nothing runs now. Sending a new message resumes this session in {active.provider}. New messages follow the usual thread settings.
                    </Text>
                  </>
                ) : (
                  <Text role="status" wrap>No eligible private agent was found. Set up a Personal agent that uses {active.provider}, then try again.</Text>
                )}
              </div>
            ) : (
              <>
                {active.bound ? (
                  <Text size="meta" tone="muted" wrap>This session is already linked to a private thread.</Text>
                ) : !canLink && onPrepare ? (
                  <Text size="meta" tone="muted" wrap>Read-only session. You can save a reference on this device.</Text>
                ) : null}
                <PlainTranscript transcript={transcript} provider={active.provider} />
              </>
            )
          ) : (
            rows &&
            !active && (
              <>
                <ChoiceGroup<List>
                  label="Session list"
                  size="sm"
                  fill
                  value={list}
                  onChange={(value) => {
                    choose(value);
                    show(50);
                  }}
                  options={[
                    { value: "all", label: "All sessions" },
                    {
                      value: "saved",
                      label: "Added to project (" + saved.length + ")",
                    },
                  ]}
                />
                <SearchField
                  aria-label="Find sessions"
                  placeholder="Find by name or CLI"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value.slice(0, 512));
                    show(50);
                  }}
                />
                {!visible.length && !busy && (
                  <Text wrap tone="muted">
                    {q
                      ? "No matching sessions."
                      : list === "saved"
                        ? "Review a local session to add it here."
                        : "No local sessions were found for this checkout."}
                  </Text>
                )}
                {visible.map((row) => (
                  <div
                    key={row.id}
                    className="flex min-w-0 items-center gap-2 border-t pt-2"
                  >
                    <div className="grid min-w-0 flex-1">
                      <Text size="control" weight="medium" full>
                        {row.title || row.provider}
                      </Text>
                      <Text size="meta" tone="muted" wrap>
                        {row.missing
                          ? "Unavailable in this scan. The original may have changed."
                          : row.provider +
                            ", " +
                            new Date(row.modifiedMs).toLocaleString()}
                      </Text>
                    </div>
                    {row.saved && !row.missing && (
                      <Text size="meta" tone="muted">
                        Added
                      </Text>
                    )}
                    {!row.missing && row.bound && onOpenThread && (
                      <Button variant="quiet" disabled={busy} onClick={() => onOpenThread(row.id)}>
                        Open thread
                      </Button>
                    )}
                    {row.missing ? (
                      <Button
                        size="sm"
                        variant="quiet"
                        disabled={busy}
                        onClick={() => onChange(row.id, false)}
                      >
                        Remove reference
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        aria-label={"Review " + row.title}
                        onClick={() => onRead(row.id)}
                      >
                        Review
                      </Button>
                    )}
                  </div>
                ))}
                {matches.length > visible.length && (
                  <Button variant="quiet" onClick={() => show(limit + 50)}>
                    Show more sessions
                  </Button>
                )}
              </>
            )
          )}
        </DialogBody>
        <DialogFooter className="flex-wrap">
          <Button variant="quiet" onClick={onClose}>
            Close
          </Button>
          {active ? (
            <>
              <Button
                icon={ArrowLeft}
                disabled={busy}
                variant="quiet"
                onClick={() => { chooseAgent(undefined); onBack(); }}
              >
                {confirmation ? "Back to transcript" : "Back to sessions"}
              </Button>
              {!confirmation && (
                <Button
                  icon={Bookmark}
                  disabled={busy}
                  variant={active.saved || canLink || active.bound ? "secondary" : "primary"}
                  onClick={() => onChange(active.id, !active.saved)}
                >
                  {active.saved ? "Remove from project" : "Add to project"}
                </Button>
              )}
              {(active.bound || confirmation?.imported) && onOpenThread ? (
                <Button disabled={busy} variant="primary" onClick={() => onOpenThread(active.id)}>Open thread</Button>
              ) : confirmation ? (
                confirmation.targets.length > 0 && onImport && (
                  <Button
                    variant="primary"
                    disabled={busy || !target}
                    onClick={() => { if (target) onImport(active.id, target.id); }}
                  >
                    Import into Personal
                  </Button>
                )
              ) : canLink && onPrepare && (
                <Button disabled={busy} variant="primary" onClick={() => { chooseAgent(undefined); onPrepare(active.id); }}>Continue in Misty</Button>
              )}
            </>
          ) : (
            <Button
              variant={rows ? "secondary" : "primary"}
              icon={rows ? RefreshCw : FolderSearch}
              disabled={busy}
              onClick={onScan}
            >
              {rows ? "Scan again" : "Scan checkout"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
