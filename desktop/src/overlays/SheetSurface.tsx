import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as React from "react";

import { cn } from "../classNames";
import { OutOfRow } from "../controls/RowContext";
import { createMover, prefersReducedMotion, type Mover } from "../gestures/motion";
import { usePan } from "../gestures/recognizers";
import { atScrollTop, scrollerWithin } from "../gestures/scrollEdge";
import { project, rubberBand } from "@misty-ui/shared/gestures/spring";
import { OverlaySideProvider } from "./OverlaySide";
import { PageDimmedContext } from "./pageDimmed";

/**
 * Where a sheet may rest: a share of the room above the keyboard (1 is all of it, under the status
 * bar), or `content`, as tall as what it holds.
 */
export type SheetDetent = number | "content";

type SheetRootValue = {
  open: boolean;
  close: () => void;
  mount: () => () => void;
  exited: () => void;
};

const SheetRootContext = React.createContext<SheetRootValue | null>(null);

type RootProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: React.ReactNode;
};

/**
 * Keeps a touch sheet's Radix root open while the sheet slides away, so it leaves with its spring
 * rather than vanishing, and tells the sheet whether it should be open.
 */
export function SheetRoot({
  open,
  onOpenChange,
  modal,
  root: Root = DialogPrimitive.Root,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modal?: boolean;
  root?: React.ComponentType<RootProps>;
  children?: React.ReactNode;
}) {
  const [present, setPresent] = React.useState(open);
  const mounted = React.useRef(0);
  if (open && !present) setPresent(true);
  React.useEffect(() => {
    if (!open && present && mounted.current === 0) setPresent(false);
  }, [open, present]);
  const value = React.useMemo<SheetRootValue>(
    () => ({
      open,
      close: () => onOpenChange(false),
      mount: () => {
        mounted.current += 1;
        return () => {
          mounted.current -= 1;
        };
      },
      exited: () => setPresent(false),
    }),
    [open, onOpenChange],
  );
  return (
    <SheetRootContext.Provider value={value}>
      <Root open={open || present} onOpenChange={onOpenChange} modal={modal}>
        {children}
      </Root>
    </SheetRootContext.Provider>
  );
}

type Part = React.ElementType;

/** The Radix parts a sheet is drawn with: a dialog's, or an alert dialog's. */
export type SheetParts = {
  Portal: Part;
  Overlay: Part;
  Content: Part;
  Title: Part;
};

export const dialogSheetParts: SheetParts = {
  Portal: DialogPrimitive.Portal,
  Overlay: DialogPrimitive.Overlay,
  Content: DialogPrimitive.Content,
  Title: DialogPrimitive.Title,
};

export type SheetSurfaceProps = {
  parts?: SheetParts;
  detents?: readonly SheetDetent[];
  initialDetent?: number;
  onDetentChange?: (index: number) => void;
  dismissible?: boolean;
  label?: string;
  fill?: "card" | "page";
  inset?: boolean;
  blocking?: boolean;
  contentProps?: Record<string, unknown>;
  contentRef?: React.Ref<HTMLDivElement>;
  className?: string;
  above?: React.ReactNode;
  children?: React.ReactNode;
};

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as React.RefObject<T | null>).current = value;
}

function naturalHeight(panel: HTMLElement): number {
  let total = 0;
  for (const child of Array.from(panel.children) as HTMLElement[]) {
    if (child.dataset.slot === "bottom-sheet-scroll") total += child.scrollHeight;
    else if (child.dataset.slot === "bottom-sheet-grab") total += child.offsetHeight;
  }
  return total;
}

/**
 * The surface every touch sheet is drawn on: a panel rising from the bottom over the scrim, its
 * top corners rounded, with a grab bar; dragged down it follows the finger and settles on the
 * nearest detent, or closes past the lowest. A drag that starts in content that can scroll goes to
 * the content until it is at its top. It rests above the keyboard and leaves with its spring.
 */
export function SheetSurface({
  parts = dialogSheetParts,
  detents = ["content"],
  initialDetent = 0,
  onDetentChange,
  dismissible = true,
  label,
  fill = "card",
  inset = false,
  blocking = false,
  contentProps,
  contentRef,
  className,
  above,
  children,
}: SheetSurfaceProps) {
  const { Portal, Overlay, Content, Title } = parts;
  const root = React.useContext(SheetRootContext);
  const open = root?.open ?? true;
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const [panel, setPanel] = React.useState<HTMLDivElement | null>(null);
  const scrimRef = React.useRef<HTMLDivElement | null>(null);
  const mover = React.useRef<Mover | null>(null);
  const scrim = React.useRef<Mover | null>(null);
  const detent = React.useRef(Math.min(Math.max(0, initialDetent), detents.length - 1));
  const releaseSpeed = React.useRef(0);
  const start = React.useRef<{ from: number; target: EventTarget | null }>({
    from: 0,
    target: null,
  });
  const [leaving, setLeaving] = React.useState(false);
  const shares = detents.filter((one): one is number => typeof one === "number");
  const tallest = shares.length ? Math.min(1, Math.max(...shares)) : null;
  const detentKey = detents.join(",");

  const geometry = React.useCallback(() => {
    const panel = panelRef.current;
    const height = panel?.offsetHeight ?? 0;
    const room = panel?.parentElement?.clientHeight ?? height;
    const natural = panel ? Math.min(height, naturalHeight(panel)) : height;
    const offsets = detents.map((one) =>
      Math.max(0, height - Math.min(height, one === "content" ? natural : one * room)),
    );
    return { height, offsets };
  }, [detentKey]);

  const scrimFor = React.useCallback(
    (y: number) => {
      const { height, offsets } = geometry();
      const lowest = Math.max(...offsets);
      if (y <= lowest || height <= lowest) return 1;
      return Math.max(0, 1 - (y - lowest) / (height - lowest));
    },
    [geometry],
  );

  const close = React.useCallback(() => {
    if (root) root.close();
    else
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      );
  }, [root]);

  React.useEffect(() => root?.mount(), [root]);

  const openNow = React.useRef(open);
  openNow.current = open;

  React.useLayoutEffect(() => {
    if (!panel) return;
    detent.current = Math.min(Math.max(0, initialDetent), detents.length - 1);
    const { height, offsets } = geometry();
    const sheet = createMover(panel, { y: height });
    const shade = scrimRef.current ? createMover(scrimRef.current, { opacity: 0 }) : null;
    mover.current = sheet;
    scrim.current = shade;
    if (openNow.current) {
      void sheet.animate({ y: offsets[detent.current] ?? 0 }, { spring: "sheet" });
      void shade?.animate({ opacity: 1 }, { spring: "sheet" });
    }
    return () => {
      sheet.stop();
      shade?.stop();
      if (mover.current === sheet) mover.current = null;
      if (scrim.current === shade) scrim.current = null;
    };
  }, [panel]);

  React.useEffect(() => {
    if (open) {
      setLeaving(false);
      const { offsets } = geometry();
      if (mover.current && mover.current.get().y > Math.max(...offsets)) {
        void mover.current.animate({ y: offsets[detent.current] ?? 0 }, { spring: "sheet" });
        void scrim.current?.animate({ opacity: 1 }, { spring: "sheet" });
      }
      return;
    }
    setLeaving(true);
    const { height } = geometry();
    const velocity = { y: releaseSpeed.current };
    releaseSpeed.current = 0;
    const done = mover.current
      ? mover.current.animate({ y: height }, { spring: "snappy", velocity })
      : Promise.resolve();
    void scrim.current?.animate({ opacity: 0 }, { spring: "snappy" });
    let live = true;
    void done.then(() => {
      if (live) root?.exited();
    });
    return () => {
      live = false;
    };
  }, [open, geometry, root]);

  React.useEffect(() => {
    if (!panel || typeof ResizeObserver === "undefined") return;
    let last = panel.offsetHeight;
    const observer = new ResizeObserver(() => {
      const height = panel.offsetHeight;
      if (height === last || !open) return;
      last = height;
      const { offsets } = geometry();
      mover.current?.set({ y: offsets[detent.current] ?? 0 });
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [panel, geometry, open]);

  React.useEffect(() => {
    if (!panel) return;
    const down = (event: PointerEvent) => {
      start.current.target = event.target;
    };
    let touchX = 0;
    let touchY = 0;
    let scroller: HTMLElement | null = null;
    let decided: boolean | null = null;
    const touchStart = (event: TouchEvent) => {
      const finger = event.touches[0];
      if (!finger || event.touches.length > 1) {
        decided = false;
        return;
      }
      touchX = finger.clientX;
      touchY = finger.clientY;
      scroller = scrollerWithin(event.target, panel);
      decided = null;
    };
    const touchMove = (event: TouchEvent) => {
      const finger = event.touches[0];
      if (!finger || decided === false || !open) return;
      const dx = finger.clientX - touchX;
      const dy = finger.clientY - touchY;
      if (decided === null) {
        if (dx === 0 && dy === 0) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          decided = false;
          return;
        }
        if (!scroller) decided = true;
        else if (dy > 0) decided = atScrollTop(scroller);
        else {
          const { offsets } = geometry();
          decided = (offsets[detent.current] ?? 0) > Math.min(...offsets);
        }
      }
      if (decided && event.cancelable) event.preventDefault();
    };
    panel.addEventListener("pointerdown", down, { capture: true });
    panel.addEventListener("touchstart", touchStart, {
      capture: true,
      passive: true,
    });
    panel.addEventListener("touchmove", touchMove, {
      capture: true,
      passive: false,
    });
    return () => {
      panel.removeEventListener("pointerdown", down, { capture: true });
      panel.removeEventListener("touchstart", touchStart, { capture: true });
      panel.removeEventListener("touchmove", touchMove, { capture: true });
    };
  }, [panel, open, geometry]);

  usePan(panel, {
    axis: "y",
    name: "sheet",
    preventScroll: true,
    touchAction: false,
    enabled: open,
    canStart: (info) => {
      const current = panelRef.current;
      if (!current) return false;
      const scroller = scrollerWithin(start.current.target, current);
      if (!scroller) return true;
      if (info.dy > 0) return atScrollTop(scroller);
      const { offsets } = geometry();
      return (offsets[detent.current] ?? 0) > Math.min(...offsets);
    },
    onStart: () => {
      start.current.from = mover.current?.get().y ?? 0;
    },
    onMove: ({ dy }) => {
      const { height, offsets } = geometry();
      const top = Math.min(...offsets);
      const lowest = Math.max(...offsets);
      let y = start.current.from + dy;
      if (y < top) y = top + rubberBand(y - top, height);
      else if (!dismissible && y > lowest) y = lowest + rubberBand(y - lowest, height);
      mover.current?.set({ y });
      scrim.current?.set({ opacity: scrimFor(y) });
    },
    onEnd: ({ vy, cancelled }) => {
      const { height, offsets } = geometry();
      const y = mover.current?.get().y ?? 0;
      const landing = y + (cancelled ? 0 : project(vy, 0.99));
      const choices = offsets.map((offset, index) => ({ offset, index }));
      if (dismissible && !cancelled) choices.push({ offset: height, index: -1 });
      const nearest = choices.reduce((best, one) =>
        Math.abs(one.offset - landing) < Math.abs(best.offset - landing) ? one : best,
      );
      if (nearest.index === -1) {
        releaseSpeed.current = Math.max(0, vy);
        close();
        return;
      }
      const velocity = { y: prefersReducedMotion() ? 0 : vy };
      void mover.current?.animate({ y: nearest.offset }, { spring: "sheet", velocity });
      void scrim.current?.animate({ opacity: 1 }, { spring: "sheet" });
      if (nearest.index !== detent.current) {
        detent.current = nearest.index;
        onDetentChange?.(nearest.index);
      }
    },
  });

  const { onEscapeKeyDown, onPointerDownOutside, onInteractOutside, ...restProps } =
    (contentProps ?? {}) as {
      onEscapeKeyDown?: (event: KeyboardEvent) => void;
      onPointerDownOutside?: (event: Event) => void;
      onInteractOutside?: (event: Event) => void;
    } & Record<string, unknown>;
  const describedBy = "aria-describedby" in restProps ? restProps["aria-describedby"] : undefined;

  return (
    <Portal>
      <Overlay
        ref={scrimRef}
        data-slot="bottom-sheet-scrim"
        className={cn(
          "fixed inset-0 bg-scrim",
          blocking ? "layer-blocking-backdrop" : "layer-dialog-backdrop",
        )}
        style={{ opacity: 0 }}
      />
      <div
        data-slot="bottom-sheet-positioner"
        className={cn(
          "pointer-events-none fixed inset-x-0 top-[calc(var(--inset-top)+var(--spacing)*2)] bottom-(--keyboard-h)",
          blocking ? "layer-blocking-popup" : "layer-dialog",
        )}
      >
        <Content
          {...restProps}
          aria-describedby={describedBy as string | undefined}
          ref={(node: HTMLDivElement | null) => {
            panelRef.current = node;
            setPanel(node);
            setRef(contentRef, node);
          }}
          data-slot="bottom-sheet"
          data-touch=""
          data-leaving={leaving ? "" : undefined}
          onEscapeKeyDown={(event: KeyboardEvent) => {
            onEscapeKeyDown?.(event);
            if (!dismissible) event.preventDefault();
          }}
          onPointerDownOutside={(event: Event) => {
            onPointerDownOutside?.(event);
            if (!dismissible) event.preventDefault();
          }}
          onInteractOutside={(event: Event) => {
            onInteractOutside?.(event);
            if (!dismissible) event.preventDefault();
          }}
          className={cn(
            "group/sheet pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col overflow-hidden",
            "rounded-t-[1.5rem] text-body text-cream outline-none",
            fill === "page" ? "bg-charcoal-bg" : "bg-charcoal-card",
            tallest === null && "max-h-full",
            leaving && "pointer-events-none",
            className,
          )}
          style={{
            height: tallest === null ? undefined : `${tallest * 100}%`,
            transform: "translate3d(0, 100%, 0)",
          }}
        >
          {label ? <Title className="sr-only">{label}</Title> : null}
          <div
            data-slot="bottom-sheet-grab"
            aria-hidden
            className="flex h-6 shrink-0 touch-none items-center justify-center"
          >
            <span className="h-1 w-9 rounded-full bg-cream/25" />
          </div>
          <div
            data-slot="bottom-sheet-scroll"
            className={cn(
              "flex min-h-0 flex-1 touch-pan-y touch-pinch-zoom flex-col overflow-y-auto overscroll-contain",
              inset && "gap-4 px-4 [--sheet-pad:--spacing(4)]",
            )}
          >
            <PageDimmedContext.Provider value>
              <OutOfRow>
                <OverlaySideProvider value={undefined}>{children}</OverlaySideProvider>
              </OutOfRow>
            </PageDimmedContext.Provider>
          </div>
          {above}
        </Content>
      </div>
    </Portal>
  );
}
