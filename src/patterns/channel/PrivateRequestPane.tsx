import { ArrowLeft, ArrowUpRight, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../controls/Button";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";

export function WorkbenchMentionActions({
  agents,
  onOpen,
}: {
  agents: readonly { id: string; name: string }[];
  onOpen(id: string): void;
}) {
  if (!agents.length) return null;
  return (
    <div
      className="flex max-h-28 min-w-0 flex-wrap items-center gap-1 overflow-y-auto overscroll-contain py-1"
      data-slot="workbench-mention-actions"
    >
      <Text size="meta" tone="muted" className="min-w-0 flex-auto" wrap>
        Sending here won’t run an agent.
      </Text>
      {agents.map((agent) => (
        <Button
          type="button"
          key={agent.id}
          variant="quiet"
          iconEnd={ArrowUpRight}
          onClick={() => onOpen(agent.id)}
          className="max-w-full"
        >
          <Text>
            {agents.length === 1
              ? "Open in Workbench"
              : `Ask ${agent.name} privately`}
          </Text>
        </Button>
      ))}
    </div>
  );
}

export interface PrivateRequestPaneProps {
  agent: string;
  destination: string;
  prompt: string;
  result: string;
  status: "draft" | "running" | "review";
  error?: string;
  progress?: string;
  approvals?: ReactNode;
  warning?: string;
  onBack(): void;
  onStop?: () => void;
  onRun(): void;
  onChange(field: "prompt" | "result", text: string): void;
  onReturn(): void;
}

/** The local work surface has no send action. A reply always returns to a human composer. */
export function PrivateRequestPane({
  agent,
  destination,
  prompt,
  result,
  status,
  progress,
  error,
  approvals,
  warning,
  onBack,
  onStop,
  onRun,
  onChange,
  onReturn,
}: PrivateRequestPaneProps) {
  const review = status === "review";
  const remaining = 3000 - result.length;
  return (
    <section
      data-slot="private-request"
      aria-label="Private Workbench request"
      className="misty-scrollbar-stable @container/request h-full min-h-0 overflow-y-auto"
    >
      <div className="mx-auto grid w-full max-w-2xl min-w-0 grid-cols-1 gap-4 p-2 @[16rem]/request:p-4">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <Button icon={ArrowLeft} variant="quiet" onClick={onBack}>
            Back to chat
          </Button>
          <Text className="flex items-center gap-1" size="meta" tone="muted">
            <LockKeyhole className="size-3.5" aria-hidden /> Private
          </Text>
        </div>
        <div className="grid min-w-0 gap-1">
          <Text as="h1" size="page" weight="semibold" tone="bright" wrap>
            {review ? "Review reply" : `Ask ${agent}`}
          </Text>
          <Text tone="muted" size="control" wrap>
            {review
              ? `Edit this reply for ${destination}. You’ll still need to send it in chat.`
              : "Only the request below goes to the local agent. Chat history and attachments stay in chat."}
          </Text>
        </div>
        {status === "draft" ? (
          <Textarea
            aria-label="Agent request"
            className="min-h-32 max-h-80"
            value={prompt}
            onChange={(e) => onChange("prompt", e.target.value)}
          />
        ) : (
          <Text
            size="control"
            tone="muted"
            className="max-h-48 overflow-y-auto whitespace-pre-wrap"
            wrap
          >
            {prompt}
          </Text>
        )}
        {review && (
          <>
            <Textarea
              aria-label="Reply draft"
              className="min-h-48 max-h-96"
              value={result}
              onChange={(e) => onChange("result", e.target.value)}
            />
            {remaining < 0 && (
              <Text size="meta" tone="danger" wrap>
                Shorten the draft by {-remaining} characters to fit the message.
              </Text>
            )}
            {warning && (
              <Text size="meta" tone="danger" wrap>
                {warning}
              </Text>
            )}
          </>
        )}
        {status === "running" && (
          <>
            <Text role="status" size="control" wrap>
              {progress || `${agent} is working…`}
            </Text>
            {approvals}
          </>
        )}
        {error && (
          <Text role="alert" size="control" tone="danger" wrap>
            {error}
          </Text>
        )}
        <div className="flex justify-end">
          {review ? (
            <Button
              variant="primary"
              className="max-w-full"
              onClick={onReturn}
              disabled={!!warning || remaining < 0 || !result.trim()}
            >
              Use draft in chat
            </Button>
          ) : status === "running" ? (
            <Button onClick={onStop} disabled={!onStop}>
              Stop
            </Button>
          ) : (
            <Button variant="primary" disabled={!prompt.trim()} onClick={onRun}>
              Run locally
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
