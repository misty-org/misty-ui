import * as React from "react";

import { cn } from "../class_names";
import { BackButton } from "../controls/BackButton";
import { OverflowFadeText } from "./OverflowFadeText";
import { useStack, useStackPageScroller } from "../navigation/StackNavigator";

export type LargeTitleHeaderProps = {
  /** The page's name: large under the bar, then small in the bar once it scrolls away. */
  title: string;
  /** The page's own controls at the bar's end: IconButtons, or a MenuTrigger. */
  actions?: React.ReactNode;
  /** Whether a Back button leads the bar; by default, whenever the stack has a page under this one. */
  back?: boolean;
  /** What Back does; by default it pops the stack. */
  onBack?: () => void;
  /** The scroller it follows, when it is not the `StackPage` it sits in. */
  scrollRef?: React.RefObject<HTMLElement | null>;
};

/**
 * The top of a page on a phone, as iOS's large titles: a bar under the status bar holding Back
 * (whenever the stack can go back) and the page's own controls, and under it the page's name in
 * the display role, which scrolls away with the content; as it passes under the bar the small title
 * fades into the bar and a hairline appears beneath it. Put it first inside a `StackPage`. Only
 * opacity changes, so nothing is laid out again as it scrolls. Only on touch: a computer's page
 * names itself in the sidebar and keeps its controls in its `FramedPage` toolbar.
 */
export function LargeTitleHeader({ title, actions, back, onBack, scrollRef }: LargeTitleHeaderProps) {
  const stack = useStack();
  const pageScroller = useStackPageScroller();
  const largeRef = React.useRef<HTMLHeadingElement | null>(null);
  const barRef = React.useRef<HTMLDivElement | null>(null);
  const [under, setUnder] = React.useState(false);
  const showBack = back ?? Boolean(stack?.canGoBack);

  React.useEffect(() => {
    const scroller = scrollRef?.current ?? pageScroller?.current ?? largeRef.current?.parentElement;
    const large = largeRef.current;
    const bar = barRef.current;
    if (!scroller || !large || !bar) return;
    const update = () => {
      if (large.offsetHeight === 0 || bar.offsetHeight === 0) {
        setUnder(false);
        return;
      }
      const passed =
        scroller.scrollTop > 0 &&
        scroller.scrollTop + bar.offsetHeight >= large.offsetTop + large.offsetHeight;
      setUnder((current) => (current === passed ? current : passed));
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [scrollRef, pageScroller]);

  return (
    <>
      <div
        ref={barRef}
        data-slot="large-title-bar"
        data-under={under ? "" : undefined}
        className={cn(
          "sticky top-0 layer-chrome flex shrink-0 items-center gap-1 bg-charcoal-bg px-2",
          "h-[calc(var(--touch-header)+var(--inset-top))] pt-(--inset-top)",
        )}
      >
        <span className="flex min-w-(--touch-hit) items-center">
          {showBack ? <BackButton onClick={onBack ?? (() => stack?.pop())} /> : null}
        </span>
        <OverflowFadeText
          aria-hidden={!under}
          className={cn(
            "min-w-0 flex-1 text-center text-control font-semibold text-cream-bright",
            "transition-opacity duration-150",
            under ? "opacity-100" : "opacity-0",
          )}
        >
          {title}
        </OverflowFadeText>
        <span className="flex min-w-(--touch-hit) items-center justify-end gap-1">{actions}</span>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-px bg-charcoal-border",
            "transition-opacity duration-150",
            under ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
      <h1
        ref={largeRef}
        data-slot="large-title"
        className="px-4 pt-1 pb-2 text-display font-semibold text-cream-bright"
      >
        {title}
      </h1>
    </>
  );
}
