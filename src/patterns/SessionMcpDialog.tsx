// Adapted from Orca native-chat/mcp/{NativeChatMcpTray,NativeChatMcpServerRow,
// native-chat-mcp-server-text} and agent-session-mcp-server-presentation at 298e0587.
// MIT © 2026 Lovecast Inc. See NOTICE.
import { useState } from "react";
import { Button } from "../controls/Button";
import { SearchField } from "../controls/SearchField";
import { Text, type TextTone } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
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

const statusText = {
  connected: "Connected",
  pending: "Connecting",
  "needs-auth": "Needs sign-in",
  failed: "Failed",
  disabled: "Disabled",
  "not-started": "Not started",
  unreported: "No status",
};
type Status = keyof typeof statusText;
const tone: Record<Status, TextTone> = {
  connected: "done",
  pending: "working",
  "needs-auth": "waiting",
  failed: "danger",
  disabled: "muted",
  "not-started": "muted",
  unreported: "muted",
};

interface Server {
  name: string;
  builtin: boolean;
  status: Status;
  tools: string[];
}
export interface SessionMcpReport {
  active: boolean;
  filtered: boolean;
  collectedAt: number | null;
  servers: Server[];
}

// Orca lists the host first, preserving the provider's ordering within groups.
function groups(servers: Server[]) {
  const grouped = new Map<string, Server[]>();
  for (const server of servers) {
    const name = server.builtin ? "Misty" : "Other servers";
    const group = grouped.get(name);
    if (group) group.push(server);
    else grouped.set(name, [server]);
  }
  const builtIn = grouped.get("Misty");
  return builtIn
    ? [
        ["Misty", builtIn] as const,
        ...[...grouped].filter(([name]) => name !== "Misty"),
      ]
    : [...grouped];
}

function summary(servers: Server[]) {
  const count = (status: Status) =>
    servers.filter((server) => server.status === status).length;
  const connected = count("connected");
  const auth = count("needs-auth");
  const failed = count("failed");
  return [
    connected && connected + " connected",
    auth && auth + " need sign-in",
    failed && failed + " failed",
  ]
    .filter(Boolean)
    .join(" · ");
}

function ServerLine({ server, query }: { server: Server; query: string }) {
  const matches = (name: string) => name.toLowerCase().includes(query);
  const tools = matches(server.name)
    ? server.tools
    : server.tools.filter(matches);
  const title = (
    <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 text-left">
      <Text size="control" weight="medium" wrap className="min-w-0">
        {server.name}
      </Text>
      <Text size="caption" tone={tone[server.status]}>
        {statusText[server.status]}
        {server.tools.length
          ? " · " +
            server.tools.length +
            (server.tools.length === 1 ? " tool" : " tools")
          : ""}
      </Text>
    </span>
  );
  if (!tools.length) return <div className="px-2 py-1.5">{title}</div>;
  return (
    <Disclosure kind="row" key={query} defaultOpen={!!query} title={title}>
      <div className="space-y-1 px-3">
        {tools.map((tool) => (
          <Text
            key={tool}
            as="div"
            size="meta"
            wrap
            className="select-text font-mono"
          >
            {tool}
          </Text>
        ))}
      </div>
    </Disclosure>
  );
}

function SessionDetails({ report }: { report: SessionMcpReport }) {
  const [search, setSearch] = useState("");
  if (!report.active)
    return (
      <Text wrap tone="muted">
        There’s no local Claude Code session running for this chat.
      </Text>
    );
  if (!report.collectedAt)
    return (
      <Text wrap tone="muted">
        Claude Code hasn’t reported any MCP servers for this session.
      </Text>
    );
  const query = search.trim().toLowerCase();
  const matches = report.servers.filter((server) =>
    [server.name, ...server.tools].some((name) =>
      name.toLowerCase().includes(query),
    ),
  );
  const counts = summary(report.servers);
  return (
    <>
      <Text as="p" size="meta" tone="muted" wrap>
        {counts ? counts + " · " : ""}Reported{" "}
        {new Date(report.collectedAt).toLocaleString()}
      </Text>
      {report.servers.length > 0 && (
        <SearchField
          aria-label="Search session servers and tools"
          placeholder="Search servers and tools"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {groups(matches).map(([label, servers]) => (
        <section key={label} aria-label={label} className="min-w-0">
          <Text
            as="h3"
            size="caption"
            weight="medium"
            tone="muted"
            className="mb-1"
          >
            {label}
          </Text>
          {servers.map((server) => (
            <ServerLine key={server.name} server={server} query={query} />
          ))}
        </section>
      ))}
      {query && !matches.length && (
        <Text size="meta" tone="muted">
          No matching servers or tools
        </Text>
      )}
      {report.filtered && (
        <Text size="meta" tone="muted" wrap>
          Some names are hidden for privacy or because the report is too large.
        </Text>
      )}
    </>
  );
}

export function SessionMcpDialog({
  report,
  busy,
  error,
  onReload,
  onClose,
}: {
  report?: SessionMcpReport;
  busy: boolean;
  error: boolean;
  onReload: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="lg" layout="scroll">
        <DialogHeader>
          <DialogTitle>Session MCP servers</DialogTitle>
          <DialogDescription>
            Claude Code’s latest startup report on this computer. Refresh reads
            the local report without contacting any server.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {error ? (
            <Text role="alert" tone="danger" wrap>
              Can’t read this session. Return to the original chat and try
              again.
            </Text>
          ) : report ? (
            <SessionDetails report={report} />
          ) : (
            <PaneLoading row label="Reading session tools" />
          )}
        </DialogBody>
        <DialogFooter
          start={
            <Button variant="quiet" onClick={onReload} disabled={busy}>
              Refresh
            </Button>
          }
        >
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
