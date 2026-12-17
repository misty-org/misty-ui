import { Check } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { Mark } from "../icons/Mark";
import { glyphSize } from "../icons/glyph_size";
import { OverflowFadeText } from "../layout/OverflowFadeText";

/** Keep the logo column aligned with AppLogoImage's row size. */
export const logoRowMarkSize = glyphSize.leading;

export type LogoRowProps = {
  /** The row's name, bright and medium: it leads the row. */
  label: string;
  /** One muted line under the name ("With a ChatGPT account"). */
  description?: string;
  /** A third-party mark's id (`engine:codex`, `github`), drawn bare at the row's logo size. */
  mark?: string;
  /**
   * Any other logo, in place of `mark`: an `AppLogoImage size="row"`-sized icon, a `LetterTile`, an
   * `Avatar size="sm"`. It sits bare, centered in the logo slot; never on a tile of its own.
   */
  logo?: React.ReactNode;
  /**
   * What sits at the row's end while there is something to do (Install, Sign in, Check again, a
   * `PaneLoading row`): it stays pressable and never picks the row.
   */
  end?: React.ReactNode;
  /**
   * Picks the row, making it one choice of a radio group (put the rows in a `ListCard` with
   * `role="radiogroup"`). Leave it out for rows that only show something.
   */
  onSelect?: () => void;
  /** The picked choice: the row's picked fill and a check at its end, after `end`. */
  selected?: boolean;
  /** Can't be picked right now; dimmed. */
  disabled?: boolean;
  /** Layout only. */
  className?: string;
};

/**
 * A row that leads with a brand's logo (an engine, an app, a provider): the logo bare in a nine-step
 * slot, its name over one muted line, then its one action at the end, or a check while it is the
 * choice. Twelve steps tall, so the logo has room above and below. With `onSelect` the whole row is a radio:
 * it washes under the pointer and its picked fill follows the group's curve. It belongs on a
 * group's fill (`ListCard`, `RowGroup`) with rows like it. A row whose item has only a glyph is a
 * `ListRow`; a setting is a `SettingsRow`.
 *
 * ```tsx
 * <ListCard aria-label="Engines" role="radiogroup">
 *   <li><LogoRow mark="engine:codex" label="Codex" description="With a ChatGPT account"
 *     selected={chosen === "codex"} onSelect={() => choose("codex")} /></li>
 * </ListCard>
 * ```
 */
export function LogoRow({
  label,
  description,
  mark,
  logo,
  end,
  onSelect,
  selected = false,
  disabled = false,
  className,
}: LogoRowProps) {
  const choosable = Boolean(onSelect);
  const descriptionId = React.useId();
  return (
    <div
      data-slot="logo-row"
      data-selected={(choosable && selected) || undefined}
      data-disabled={disabled || undefined}
      className={cn(
        "group/row relative flex min-h-12 min-w-0 items-center gap-3 rounded-lg py-1.5 pr-3 pl-2",
        "text-cream transition-colors",
        choosable && "hover:bg-control-hover has-[[data-slot=logo-row-pick]:focus-visible]:bg-control-hover",
        "data-[selected]:bg-control-active",
        "data-[disabled]:opacity-50",
        className,
      )}
    >
      <span
        aria-hidden="true"
        data-slot="logo-row-logo"
        className="flex size-9 shrink-0 items-center justify-center text-cream-bright"
      >
        {mark ? <Mark of={mark} size={logoRowMarkSize} /> : logo}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <OverflowFadeText full className="text-control font-medium text-cream-bright">
          {label}
        </OverflowFadeText>
        {description ? (
          <OverflowFadeText full id={descriptionId} className="text-meta text-cream-muted">
            {description}
          </OverflowFadeText>
        ) : null}
      </span>
      {choosable ? (
        <button
          type="button"
          role="radio"
          aria-checked={selected}
          aria-label={label}
          aria-describedby={description ? descriptionId : undefined}
          disabled={disabled}
          data-slot="logo-row-pick"
          onClick={onSelect}
          className="absolute inset-0 cursor-pointer rounded-[inherit] outline-none disabled:cursor-default"
        />
      ) : null}
      {end ? (
        <span data-slot="logo-row-end" className="relative flex shrink-0 items-center gap-2">
          {end}
        </span>
      ) : null}
      {choosable && selected ? (
        <Check aria-hidden="true" className="relative shrink-0 text-cream-bright" />
      ) : null}
    </div>
  );
}
