import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Check, Slash, X } from "lucide-react";
import { cn } from "../class_names";
import { Tooltip } from "../overlays/Tooltip";
import { controlFrame } from "./control_frame";

export type PermissionChoiceValue = "deny" | "inherit" | "allow";

const choices: { value: PermissionChoiceValue; Icon: typeof X; tone: string }[] = [
  { value: "deny", Icon: X, tone: "aria-checked:bg-state-failed/15 aria-checked:text-state-failed" },
  { value: "inherit", Icon: Slash, tone: "aria-checked:bg-control-active aria-checked:text-cream-bright" },
  { value: "allow", Icon: Check, tone: "aria-checked:bg-state-done/15 aria-checked:text-state-done" },
];

const defaultNames: Record<PermissionChoiceValue, string> = {
  deny: "Deny",
  inherit: "From roles",
  allow: "Allow",
};

export type PermissionChoiceProps = {
  /** Accessible name of the choice, usually the permission's own ("Send messages"). */
  label: string;
  value: PermissionChoiceValue;
  onChange: (value: PermissionChoiceValue) => void;
  disabled?: boolean;
  /** The three choices' names in their tooltips; "From roles" fits a role's override, "From the category" a channel's. */
  names?: Partial<Record<PermissionChoiceValue, string>>;
  /** Layout only: margins or alignment. */
  className?: string;
};

/**
 * One permission overridden in one place, as Discord's channel permissions are: deny it, leave it to
 * what the roles say, or allow it, as three icon segments (a cross, a slash, a check) on a faint
 * track, 27px tall so it sits at a settings row's end. The chosen deny washes in the failed tone and
 * the chosen allow in the done tone; leaving it to the roles stays neutral. Each segment names itself
 * in its tooltip. For a permission a role simply has or hasn't, use `Switch`.
 *
 * ```tsx
 * <PermissionChoice label="Send messages" value={value} onChange={setValue} />
 * ```
 */
export function PermissionChoice({
  label,
  value,
  onChange,
  disabled,
  names,
  className,
}: PermissionChoiceProps) {
  return (
    <RadioGroupPrimitive.Root
      value={value}
      disabled={disabled}
      orientation="horizontal"
      aria-label={label}
      data-slot="permission-choice"
      className={cn(
        controlFrame.sm,
        "flex w-fit shrink-0 items-stretch gap-0.5 bg-row-hover p-0.5",
        disabled && "opacity-50",
        className,
      )}
      onValueChange={(next) => onChange(next as PermissionChoiceValue)}
    >
      {choices.map(({ value: choice, Icon, tone }) => {
        const name = names?.[choice] ?? defaultNames[choice];
        return (
          <Tooltip key={choice} content={name}>
            <RadioGroupPrimitive.Item
              value={choice}
              aria-label={name}
              className={cn(
                "inline-flex w-7 items-center justify-center rounded-sm text-cream-muted outline-none select-none",
                "cursor-pointer hover:bg-control-hover hover:text-cream focus-visible:bg-control-hover",
                "disabled:pointer-events-none",
                "[&_svg]:pointer-events-none [&_svg]:size-(--ui-icon)",
                tone,
              )}
            >
              <Icon aria-hidden="true" />
            </RadioGroupPrimitive.Item>
          </Tooltip>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}
