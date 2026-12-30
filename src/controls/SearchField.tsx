import { Search, X } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { controlFrame } from "./control_frame";
import { IconButton } from "./IconButton";

type SearchFieldProps = Omit<React.ComponentProps<"input">, "size" | "type"> & {
  /**
   * Layout only (width, flex, margins) for the field's frame; `className` goes to the text box
   * inside it. Its height and corners are the shared field frame's and never change.
   */
  containerClassName?: string;
  /** Use text when handling Escape during IME composition to avoid the
   * browser clearing an unfinished search. Defaults to a native search box. */
  type?: "search" | "text";
  /** Opt the primary page filter into Misty's scoped Find shortcut. No global key listener. */
  findScope?: "page" | "settings";
  /** Clears the search. Without it, clearing empties the box through its own `onChange`. */
  onClear?: () => void;
  /**
   * A field's frame instead of the fill: a hairline around the card's color, as Kura's search. The
   * edge turns strong under the pointer and while typing.
   */
  framed?: boolean;
  /**
   * Fills its place instead of stopping at `--ui-field-max` (styles/form_widths.css), for the
   * search that stands over a pane's list and shares its edges.
   */
  wide?: boolean;
};

/** Sets a React-controlled input's text as if typed, so its own `onChange` sees the change. */
function typeInto(input: HTMLInputElement, text: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Misty's one search box: a filled field with no hairline, in the same standard frame as the selects,
 * buttons and chips beside it, so a bar of them lines up. It brightens under the pointer and takes
 * a soft neutral edge while typing in it. A clear button shows once there is text, and Escape
 * clears it too.
 */
const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ className, containerClassName, onClear, onKeyDown, findScope, framed = false, wide = false, ...props }, ref) => {
    const inner = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inner.current as HTMLInputElement);
    const filled = props.value !== undefined ? String(props.value) !== "" : undefined;
    const clear = () => {
      if (onClear) onClear();
      else if (inner.current) typeInto(inner.current, "");
      inner.current?.focus();
    };
    return (
      <div
        role="search"
        data-slot="search-field"
        className={cn(
          controlFrame.md,
          "pl-(--ui-control-inset) pr-1",
          "group/search flex min-w-0 items-center gap-(--ui-row-gap) text-cream-muted",
          "border transition-colors",
          framed
            ? "border-edge-faint bg-charcoal-card hover:border-charcoal-border hover:bg-control-hover focus-within:border-charcoal-border-strong focus-within:bg-control-hover"
            : "border-edge-faint bg-row-hover hover:border-charcoal-border hover:bg-control-hover focus-within:border-charcoal-border-strong focus-within:bg-control-hover",
          props.disabled && "pointer-events-none opacity-50",
          wide && "[--ui-field-max:100%]",
          containerClassName,
        )}
      >
        <Search
          aria-hidden="true"
          className="size-(--ui-icon) shrink-0 transition-colors group-focus-within/search:text-cream"
        />
        <input
          ref={inner}
          type="search"
          autoComplete="off"
          spellCheck={false}
          data-slot="search-field-input"
          data-find-scope={findScope}
          className={cn(
            "h-full w-full min-w-0 bg-transparent text-control text-cream-bright outline-none",
            "placeholder:text-cream-muted [&::-webkit-search-cancel-button]:appearance-none",
            className,
          )}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.isPropagationStopped() || event.key !== "Escape" || !event.currentTarget.value)
              return;
            event.preventDefault();
            event.stopPropagation();
            clear();
          }}
          {...props}
        />
        {filled ? (
          <IconButton
            size="sm"
            variant="quiet"
            label="Clear search"
            className="shrink-0"
            onMouseDown={(event) => event.preventDefault()}
            onClick={clear}
          >
            <X />
          </IconButton>
        ) : (
          <span aria-hidden="true" className="w-1 shrink-0" />
        )}
      </div>
    );
  },
);
SearchField.displayName = "SearchField";

export { SearchField };
