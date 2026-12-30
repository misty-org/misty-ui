// The saved versions of a page: look at one, name the page as it is now, or put one back.
import { useCallback, useEffect, useState } from "react";
import { Bot, ExternalLink, GitCompareArrows, History } from "lucide-react";
import * as Y from "yjs";
import {
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  ListRow,
  PaneLoading,
  Text,
  cn,
  notify,
} from "../src/index";
import type { PageVersion } from "./host";
import { restorePage } from "./open";

export interface PageHistoryHost {
  list(): Promise<PageVersion[]>;
  state(version: string): Promise<Uint8Array>;
  /** Saves the page as it is and gives that version a name. */
  name(name: string): Promise<void>;
}

const day = (at: number) => {
  const date = new Date(at);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - date.setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return new Date(at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
};
const time = (at: number) =>
  new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** One row for each stretch of work: named versions, and the last of every ten minutes. */
function calm(versions: PageVersion[]): PageVersion[] {
  const out: PageVersion[] = [];
  for (const version of [...versions].sort((a, b) => b.at - a.at)) {
    const last = out[out.length - 1];
    if (
      last &&
      !version.name &&
      last.by === version.by &&
      (last.actorKind ?? "") === (version.actorKind ?? "") &&
      (last.actorAgentLabel ?? "") === (version.actorAgentLabel ?? "") &&
      (last.actorConversationId ?? "") === (version.actorConversationId ?? "") &&
      (last.actorBotId ?? "") === (version.actorBotId ?? "") &&
      last.at - version.at < 600_000
    ) {
      continue;
    }
    out.push(version);
  }
  return out;
}

function actorBadge(version: PageVersion): { label: string; className: string } | null {
  if (version.actorKind === "agents") {
    return { label: "Several agents", className: "bg-tone-violet/15 text-tone-violet" };
  }
  if (version.actorKind === "agent" || version.actorBotId || version.actorRunId) {
    return {
      label: version.actorAgentLabel ? `Agent · ${version.actorAgentLabel}` : "Agent",
      className: "bg-tone-blue/15 text-tone-blue",
    };
  }
  if (version.actorKind === "external") {
    return { label: "External", className: "bg-tone-amber/15 text-tone-amber" };
  }
  if (version.by === "You") {
    return { label: "You", className: "bg-row-hover text-cream-muted" };
  }
  return null;
}

/** What the history panel holds. The app shows `looking` in place of the page. */
export function PageHistory({
  doc,
  host,
  editable,
  looking,
  onLook,
  onCompare,
  onOpenChat,
}: {
  doc: Y.Doc;
  host: PageHistoryHost;
  editable: boolean;
  /** The version being looked at. */
  looking: PageVersion | null;
  onLook(version: PageVersion | null, state?: Uint8Array): void;
  onCompare?(version: PageVersion, parentVersion?: PageVersion): void;
  onOpenChat?(conversationId: string, botId?: string): void;
}) {
  const [versions, setVersions] = useState<PageVersion[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [naming, setNaming] = useState<string | null>(null);
  const load = useCallback(() => {
    setFailed(false);
    host.list().then(setVersions, () => setFailed(true));
  }, [host]);
  useEffect(load, [load]);
  if (failed && !versions) {
    return (
      <ErrorState
        title="The history couldn’t load"
        action={{ label: "Try again", onClick: load }}
      />
    );
  }
  if (!versions) return <PaneLoading label="Loading the history" what="the history" />;
  const look = (version: PageVersion) =>
    host.state(version.id).then(
      (state) => onLook(version, state),
      () => notify({ message: "That version couldn’t open.", tone: "error" }),
    );
  const name = () => {
    const text = naming?.trim();
    setNaming(null);
    if (!text) return;
    host.name(text.slice(0, 120)).then(load, () =>
      notify({ message: "The version wasn’t saved. Try again.", tone: "error" }),
    );
  };
  const rows = calm(versions);
  return (
    <div className="flex min-h-full flex-col gap-1 p-2">
      {editable ? (
        naming === null ? (
          <Button size="sm" variant="quiet" className="self-start" onClick={() => setNaming("")}>
            Name this version
          </Button>
        ) : (
          <Input
            autoFocus
            aria-label="Name of this version"
            placeholder="Name this version"
            value={naming}
            onChange={(event) => setNaming(event.target.value)}
            onBlur={name}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") {
                event.stopPropagation();
                setNaming(null);
              }
            }}
          />
        )
      ) : null}
      {rows.length ? (
        rows.map((version, index) => {
          const badge = actorBadge(version);
          const parent = rows[index + 1];
          const chatTarget = version.actorConversationId || version.actorBotId;
          return (
            <div key={version.id}>
              {index === 0 || day(rows[index - 1]!.at) !== day(version.at) ? (
                <Text as="h3" size="meta" weight="medium" tone="muted" className="px-2 pt-2 pb-1">
                  {day(version.at)}
                </Text>
              ) : null}
              <ListRow
                label={version.name ?? (version.current ? "Now" : time(version.at))}
                description={[version.name ? time(version.at) : null, version.by]
                  .filter(Boolean)
                  .join(" · ")}
                selected={looking ? looking.id === version.id : !!version.current}
                trailing={
                  <span className="flex items-center gap-1">
                    {badge ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium",
                          badge.className,
                        )}
                      >
                        {version.actorKind === "agent" || version.actorKind === "agents" ? (
                          <Bot className="size-3" />
                        ) : null}
                        {badge.label}
                      </span>
                    ) : null}
                    {chatTarget && onOpenChat ? (
                      <IconButton
                        label="Open agent chat"
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpenChat(version.actorConversationId ?? "", version.actorBotId);
                        }}
                      >
                        <ExternalLink />
                      </IconButton>
                    ) : null}
                    {parent && onCompare ? (
                      <IconButton
                        label="Compare with previous version"
                        onClick={(event) => {
                          event.stopPropagation();
                          onCompare(version, parent);
                        }}
                      >
                        <GitCompareArrows />
                      </IconButton>
                    ) : null}
                  </span>
                }
                onOpen={() => (version.current ? onLook(null) : void look(version))}
              />
            </div>
          );
        })
      ) : (
        <EmptyState icon={History} title="No versions yet" line="Misty keeps one as you write." />
      )}
    </div>
  );
}

/** Puts a version back, with a way out. */
export function putBack(doc: Y.Doc, state: Uint8Array) {
  const before = Y.encodeStateAsUpdate(doc);
  restorePage(doc, state);
  notify({
    message: "That version is back",
    action: { label: "Undo", onSelect: () => restorePage(doc, before) },
  });
}
