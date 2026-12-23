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
import {
  approvalChoices,
  type ApprovalChoices,
  type ApprovalDecision,
} from "./approval_choices";

export { approvalChoices };

export function ApprovalWarnings({ choices }: { choices: ApprovalChoices }) {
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
  choices: ApprovalChoices;
  disabled: boolean;
  onChoose: (decision: ApprovalDecision) => void;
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
