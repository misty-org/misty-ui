// Adapted from T3 Code ComposerPendingApprovalActions.tsx (3230a8a3, MIT).
// Copyright (c) 2026 T3 Tools Inc. See NOTICE.
import { Ellipsis, TriangleAlert } from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import { MenuItem } from "../overlays/MenuItem";

type Decision =
  "allow_once" | "allow_thread" | "allow_always" | "deny" | "cancel";
type Option = { kind: string; label: string; warning?: string };

function plain(value: unknown, max: number) {
  if (typeof value !== "string") return undefined;
  const text = value
    .slice(0, max + 1)
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, " ")
    .trim();
  if (text.length <= max) return text || undefined;
  return text.slice(0, max - 3).replace(/[\ud800-\udbff]$/u, "") + "...";
}

// An ACP label is untrusted display text. Keep the meaning and scope of each
// action in Misty's own words. Only the native runner can select an option ID.
export function approvalChoices(options: readonly Option[] | undefined) {
  const from = (kind: string) =>
    Array.isArray(options)
      ? (options.find((option: Option) => option?.kind === kind) as
          Option | undefined)
      : undefined;
  const once = from("allow_once");
  const standing = from("allow_always");
  const deny = from("reject_once");
  const provider = !!options?.length;
  function choice(decision: Decision, label: string, option?: Option) {
    const warning = plain(option?.warning, 512);
    const caption = plain(option?.label, 96);
    const description = [
      caption && caption !== label ? "Provider option " + caption : undefined,
      warning,
    ]
      .filter(Boolean)
      .join(". ");
    return { decision, label, description: description || undefined, warning };
  }
  const primary = [
    ...(!provider || once ? [choice("allow_once", "Allow once", once)] : []),
    ...(!provider || deny ? [choice("deny", "Deny", deny)] : []),
  ];
  const remembered =
    !provider || once
      ? [
          choice("allow_thread", "Allow for this thread", standing),
          choice("allow_always", "Always", standing),
        ]
      : [];
  const extra = [...remembered, choice("cancel", "Cancel")];
  const actions = provider
    ? primary
    : [...primary.slice(0, 1), ...remembered, ...primary.slice(1)];
  const warnings = new Map<string, string[]>();
  for (const c of [...primary, ...remembered]) {
    if (c.warning)
      warnings.set(c.warning, [...(warnings.get(c.warning) ?? []), c.label]);
  }
  return { actions, extra: provider ? extra : [], warnings };
}

type Choices = ReturnType<typeof approvalChoices>;

export function ApprovalWarnings({ choices }: { choices: Choices }) {
  if (!choices.warnings.size) return null;
  return (
    <div className="grid min-w-0 gap-1">
      {[...choices.warnings].map(([warning, labels]) => (
        <div key={warning} className="flex min-w-0 items-start gap-1">
          <TriangleAlert
            className="size-4 shrink-0 text-[var(--tone-waiting)]"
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
  choices: Choices;
  disabled: boolean;
  onChoose: (decision: Decision) => void;
}) {
  return (
    <>
      {choices.actions.map((o) => (
        <Button
          key={o.decision}
          variant={
            o.decision === "allow_once"
              ? "primary"
              : o.decision === "deny"
                ? "quiet"
                : undefined
          }
          aria-description={o.description}
          disabled={disabled}
          onClick={() => {
            if (!disabled) onChoose(o.decision);
          }}
        >
          {o.label}
        </Button>
      ))}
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
    </>
  );
}
