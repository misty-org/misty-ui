import { Check, Circle } from "lucide-react";
import { cn } from "../class_names";

export type RuleChecklistProps = {
  /** The rules' name for screen readers, such as "Password rules". */
  label: string;
  /** Each rule in a few words, and whether what is typed meets it. */
  rules: readonly { label: string; met: boolean }[];
  /** Set it as the field's `aria-describedby`. */
  id?: string;
  /** Layout only. */
  className?: string;
};

/**
 * What a new value needs, each rule ticked as it is met, such as under a new password. Put it right
 * under its field so nobody has to submit to find out.
 *
 * ```tsx
 * <RuleChecklist label="Password rules" rules={[{ label: "At least 8 characters", met: true }]} />
 * ```
 */
export function RuleChecklist({ label, rules, id, className }: RuleChecklistProps) {
  return (
    <ul id={id} aria-label={label} data-slot="rule-checklist" className={cn("grid gap-1", className)}>
      {rules.map((rule) => {
        const Icon = rule.met ? Check : Circle;
        return (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-2 text-meta transition-colors",
              rule.met ? "text-cream" : "text-cream-muted",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn("size-3.5 shrink-0", rule.met && "text-state-done")}
            />
            {rule.label}
            <span className="sr-only">{rule.met ? ", met" : ", not met"}</span>
          </li>
        );
      })}
    </ul>
  );
}
