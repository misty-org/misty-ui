import type { ReactNode } from "react";
import {
  Ellipsis,
  FilePenLine,
  FileText,
  Plug,
  ShieldAlert,
  Terminal,
  TriangleAlert,
} from "lucide-react";
import { Button } from "../controls/Button";
import { CopyButton } from "../controls/CopyButton";
import { FieldError } from "../controls/Field";
import { IconButton } from "../controls/IconButton";
import { Badge } from "../display/Badge";
import { codeTokenClass } from "../display/CodeBlock";
import { highlightCode } from "../display/highlightCode";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import { MenuItem } from "../overlays/MenuItem";
import {
  approvalChoices,
  type ApprovalChoices,
  type ApprovalDecision,
} from "@misty-ui/shared/patterns/approvalChoices";

export { approvalChoices };

export type ApprovalKind =
  | "command"
  | "file-read"
  | "file-change"
  | "mcp-elicitation"
  | "permission";

const approvalIcons: Record<ApprovalKind, typeof Terminal> = {
  command: Terminal,
  "file-read": FileText,
  "file-change": FilePenLine,
  "mcp-elicitation": Plug,
  permission: ShieldAlert,
};

/**
 * Splits a tool-prefixed command prompt like `"Bash: ls -la"` into its tool badge (`"Bash"`)
 * and the raw command body (`"ls -la"`). Leaves non-prefixed prompts intact.
 */
export function parseApprovalPrompt(
  kind: ApprovalKind | string,
  prompt: string,
): { tool?: string; body: string; isCode: boolean } {
  const trimmed = prompt.trim();
  if (kind === "command") {
    const match = trimmed.match(/^([A-Za-z][A-Za-z0-9_.-]{1,24}):\s+([\s\S]+)$/);
    if (match) {
      return { tool: match[1], body: match[2], isCode: true };
    }
    return { body: trimmed, isCode: true };
  }
  return { body: trimmed, isCode: false };
}

/**
 * An inline approval request waiting on the person: elevated card surface with a quiet waiting
 * edge, single-line header (icon, human action title, optional tool badge), monospace scrollable
 * command well when approving a shell command, optional details/note input, and a right-aligned
 * action bar with the primary allow action at the end.
 */
export function ApprovalCard(props: {
  kind: ApprovalKind | string;
  /** Human title of the action, such as "Run a command" or "Change files". */
  title: string;
  /** The command or request payload to inspect before approving. */
  prompt: string;
  /** Optional explanation of why the agent is asking. */
  reason?: string | null;
  /** Optional error from submitting the decision. */
  error?: string;
  /** Optional extra content between the payload and the footer (warnings, note field). */
  children?: ReactNode;
  /** Action buttons rendered along the card footer. */
  actions?: ReactNode;
}) {
  const Icon =
    approvalIcons[props.kind as ApprovalKind] ?? ShieldAlert;
  const parsed = parseApprovalPrompt(props.kind, props.prompt);
  const isShell =
    parsed.isCode &&
    (!parsed.tool || /^(bash|sh|zsh|shell|powershell|cmd|fish)$/i.test(parsed.tool));

  return (
    <Surface
      role="group"
      aria-label="Approval"
      data-slot="approval-card"
      tone="card"
      edge="hairline"
      state="waiting"
      radius="xl"
      className="grid min-w-0 gap-3 p-4"
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon
            aria-hidden="true"
            className="size-(--ui-icon) shrink-0 text-tone-amber"
          />
          <Text size="control" tone="bright" weight="semibold">
            {props.title}
          </Text>
        </div>
        {parsed.tool ? <Badge>{parsed.tool}</Badge> : null}
      </div>

      {parsed.body ? (
        parsed.isCode ? (
          <Surface
            tone="page"
            edge="hairline"
            radius="lg"
            className="group/code relative min-w-0 overflow-hidden"
          >
            <pre className="misty-scrollbar-rounded m-0 max-h-48 overflow-y-auto px-3 py-2.5 pr-10 font-mono text-meta leading-[1.55] text-cream whitespace-pre-wrap [overflow-wrap:anywhere] [tab-size:2]">
              <code>
                {isShell
                  ? highlightCode(parsed.body, "bash").map((token, index) => (
                      <span key={index} className={codeTokenClass(token.kind)}>
                        {token.text}
                      </span>
                    ))
                  : parsed.body}
              </code>
            </pre>
            <CopyButton
              value={parsed.body}
              label="Copy command"
              size="sm"
              className="absolute top-1.5 right-1.5 opacity-0 transition-opacity group-hover/code:opacity-100 group-focus-within/code:opacity-100 data-[confirmed]:opacity-100 [@media(hover:none)]:opacity-100"
            />
          </Surface>
        ) : (
          <Text wrap size="control" tone="default" className="[overflow-wrap:anywhere]">
            {parsed.body}
          </Text>
        )
      ) : null}

      {props.reason ? (
        <Text wrap size="meta" tone="muted">
          {props.reason}
        </Text>
      ) : null}

      {props.children}
      <FieldError message={props.error} />

      {props.actions ? (
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 pt-0.5">
          {props.actions}
        </div>
      ) : null}
    </Surface>
  );
}

export function ApprovalWarnings({ choices }: { choices: ApprovalChoices }) {
  if (!choices.warnings.size) return null;
  return (
    <div className="grid min-w-0 gap-1">
      {[...choices.warnings].map(([warning, labels]) => (
        <div key={warning} className="flex min-w-0 items-start gap-1.5">
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-[var(--tone-waiting)]"
            aria-hidden="true"
          />
          <Text
            size="meta"
            tone="waiting"
            wrap
            className="[overflow-wrap:anywhere]"
          >
            {labels.join(" / ")} — <bdi>{warning}</bdi>
          </Text>
        </div>
      ))}
    </div>
  );
}

export function ApprovalActions({
  choices,
  disabled,
  onChoose,
}: {
  choices: ApprovalChoices;
  disabled: boolean;
  onChoose: (decision: ApprovalDecision) => void;
}) {
  const dismissive = choices.actions.filter((o) => o.decision === "deny");
  const affirmative = choices.actions.filter((o) => o.decision !== "deny");

  const renderButton = (o: ApprovalChoices["actions"][number]) => (
    <Button
      key={o.decision}
      variant={o.decision === "allow_once" ? "primary" : "secondary"}
      aria-description={o.description}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChoose(o.decision);
      }}
    >
      {o.label}
    </Button>
  );

  return (
    <>
      <div className="flex items-center gap-2">
        {dismissive.map(renderButton)}
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {!!choices.extra.length && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                label="More approval options"
                variant="secondary"
                disabled={disabled}
              >
                <Ellipsis />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top">
              {choices.extra.map((o) => (
                <MenuItem
                  key={o.decision}
                  label={o.label}
                  icon={o.warning ? TriangleAlert : undefined}
                  aria-description={o.description}
                  disabled={disabled}
                  onSelect={() => {
                    if (!disabled) onChoose(o.decision);
                  }}
                />
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {affirmative.map(renderButton)}
      </div>
    </>
  );
}
