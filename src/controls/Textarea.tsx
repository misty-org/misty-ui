import * as React from "react";

import { cn } from "../class_names";

const textareaVariants = {
  default: [
    "flex field-sizing-content min-h-16 w-full rounded-lg border border-edge-faint",
    "bg-charcoal-card px-(--ui-control-inset) py-1.5 text-control text-cream transition-colors outline-none",
    "placeholder:text-cream-muted hover:border-charcoal-border hover:bg-control-hover focus:border-charcoal-border-strong focus:bg-control-hover",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
  ],
  code: [
    "flex field-sizing-content min-h-16 w-full rounded-lg border border-edge-faint",
    "bg-charcoal-card px-(--ui-control-inset) py-1.5 font-mono text-meta text-cream transition-colors outline-none",
    "overflow-x-auto whitespace-pre [tab-size:2]",
    "placeholder:font-sans placeholder:text-cream-muted",
    "hover:border-charcoal-border hover:bg-control-hover focus:border-charcoal-border-strong focus:bg-control-hover",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
  ],
  quiet: [
    "block w-full resize-none field-sizing-content min-h-(--ui-row-height) rounded-(--ui-control-radius) bg-transparent px-(--ui-row-inset) py-1",
    "text-control text-cream outline-none transition-colors placeholder:text-cream-muted",
    "hover:bg-row-hover focus:bg-control-hover disabled:cursor-not-allowed disabled:opacity-50",
  ],
  title: [
    "w-full resize-none field-sizing-content overflow-hidden bg-transparent text-title font-semibold",
    "text-cream-bright caret-cream outline-none placeholder:text-cream-muted",
    "disabled:cursor-not-allowed",
  ],
  canvas: [
    "absolute resize-none overflow-hidden bg-transparent caret-current outline-none",
    "placeholder:text-cream-muted",
  ],
  composer: [
    "w-full resize-none overflow-x-hidden bg-transparent text-cream caret-cream outline-none",
    "placeholder:text-cream-muted",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ],
} as const;

type TextareaProps = React.ComponentProps<"textarea"> & {
  /**
   * default for prose, code for config and command editors, composer inside a MessageComposer,
   * whose placeholder stays while it has focus and goes only once something is typed. title is a
   * heading edited where it stands, such as a task's title on its page: no frame, the title role,
   * growing onto as many lines as it takes. quiet is a note written where it stands, plain text
   * that takes a soft fill under the pointer and while typing, as Input's quiet does. canvas is text typed in place on a canvas (a
   * whiteboard's note, a shape's label): no frame and no fill, placed absolutely over the shape,
   * its size, font and color the drawing's own, set through `style` as the shape and the zoom say.
   */
  variant?: keyof typeof textareaVariants;
};

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const code = variant === "code";
    return (
      <textarea
        data-slot="textarea"
        data-variant={variant}
        spellCheck={code ? false : undefined}
        autoCapitalize={code ? "off" : undefined}
        autoCorrect={code ? "off" : undefined}
        wrap={code ? "off" : undefined}
        className={cn(textareaVariants[variant], className)}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
