import * as React from "react";

import { cn } from "../class_names";
import { createMover, prefersReducedMotion, type Mover } from "../gestures/motion";
import { useEdgePan } from "../gestures/recognizers";
import { useControllable } from "../lib/controllable";
import { useTabReselect } from "./tab_reselect";

/** One page of a stack: its `key` (unique in the stack), what it draws, and its title for Back. */
export type StackRoute = {
  key: string;
  title?: string;
  render: () => React.ReactNode;
};

/** What a page can do to the stack it is in. */
export type StackApi = {
  routes: readonly StackRoute[];
  /** Whether there is a page under this one, so a Back button shows. */
  canGoBack: boolean;
  push: (route: StackRoute) => void;
  pop: () => void;
  popTo: (key: string) => void;
  replace: (route: StackRoute) => void;
  reset: (routes: readonly StackRoute[]) => void;
};

const StackContext = React.createContext<StackApi | null>(null);

type PageMemory = { key: string; scrolls: Map<string, number> };
const StackPageMemory = React.createContext<PageMemory | null>(null);
const StackPageScroller = React.createContext<React.RefObject<HTMLDivElement | null> | null>(null);

const mountedPages = 8;
const parallax = 0.3;

export type StackNavigatorProps = {
  /** The pages, bottom first, when the caller holds them (to keep them or open a deep link). */
  routes?: readonly StackRoute[];
  /** The pages it starts with when it holds them itself. */
  initialRoutes?: readonly StackRoute[];
  /** Told the pages each time they change. */
  onChange?: (routes: readonly StackRoute[]) => void;
  /** Its accessible name. */
  label?: string;
  className?: string;
};

/**
 * Pages pushed and popped as iOS's navigation stack: a pushed page slides in from the right over
 * the one under it, which moves a little the same way (never dimmed), and a swipe from the left
 * edge drags both back, popping past half the width or on a flick, with a haptic as it commits.
 * Pages under the top stay mounted, hidden and out of reach, so each keeps its scroll; past eight,
 * the deepest are drawn again when popped back to, at the scroll they had. `useStack()` gives a
 * page `push`, `pop`, `popTo`, `replace`, `reset` and `canGoBack`. In a `TabBar`, pressing the open
 * tab again pops to its first page, then scrolls that page to its top. Only on touch, where nothing
 * stands beside the work: on a computer pages are a `FramedPage`'s columns and the window's tabs.
 */
export function StackNavigator({
  routes: held,
  initialRoutes,
  onChange,
  label,
  className,
}: StackNavigatorProps) {
  const [routes, setRoutes] = useControllable<readonly StackRoute[]>(
    held,
    initialRoutes ?? [],
    onChange,
  );
  const [leaving, setLeaving] = React.useState<readonly StackRoute[]>([]);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const elements = React.useRef(new Map<string, HTMLDivElement>());
  const movers = React.useRef(new Map<string, Mover>());
  const busy = React.useRef(new Set<string>());
  const scrolls = React.useRef(new Map<string, number>());
  const memories = React.useRef(new Map<string, PageMemory>());
  const memoryFor = (key: string) => {
    let memory = memories.current.get(key);
    if (!memory) {
      memory = { key, scrolls: scrolls.current };
      memories.current.set(key, memory);
    }
    return memory;
  };
  const before = React.useRef(routes);
  const skip = React.useRef(false);
  const pending = React.useRef<{ gone: string; under?: string } | null>(null);
  const drag = React.useRef<{
    top: string;
    under: string;
    width: number;
  } | null>(null);

  const top = routes[routes.length - 1]?.key;

  const moverFor = React.useCallback((key: string, initial?: { x: number }) => {
    const element = elements.current.get(key);
    if (!element) return null;
    let mover = movers.current.get(key);
    if (!mover) {
      mover = createMover(element, initial);
      movers.current.set(key, mover);
    } else if (initial) mover.set(initial);
    return mover;
  }, []);

  const sync = React.useCallback(() => {
    const last = leaving[leaving.length - 1]?.key;
    for (const [key, element] of elements.current) {
      const shown = key === top || busy.current.has(key) || key === last;
      element.style.visibility = shown ? "" : "hidden";
    }
  }, [leaving, top]);

  React.useLayoutEffect(() => {
    sync();
    for (const key of [...movers.current.keys()]) {
      if (!elements.current.has(key)) movers.current.delete(key);
    }
  });

  React.useLayoutEffect(() => {
    const previous = before.current;
    before.current = routes;
    if (skip.current) {
      skip.current = false;
      return;
    }
    const width = rootRef.current?.offsetWidth ?? 0;
    const prefix = (short: readonly StackRoute[], long: readonly StackRoute[]) =>
      short.every((route, index) => long[index]?.key === route.key);
    if (routes.length > previous.length && prefix(previous, routes)) {
      const incoming = routes[routes.length - 1].key;
      const under = previous[previous.length - 1]?.key;
      const moving = [incoming, under].filter((key): key is string => Boolean(key));
      for (const key of moving) busy.current.add(key);
      const tracks = [
        moverFor(incoming, { x: width })?.animate({ x: 0 }, { spring: "gentle" }),
        under
          ? moverFor(under)?.animate({ x: -width * parallax }, { spring: "gentle" })
          : undefined,
      ];
      void Promise.all(tracks).then(() => {
        for (const key of moving) busy.current.delete(key);
        sync();
      });
      return;
    }
    if (routes.length < previous.length && prefix(routes, previous)) {
      const gone = previous.slice(routes.length);
      pending.current = {
        gone: gone[gone.length - 1].key,
        under: routes[routes.length - 1]?.key,
      };
      setLeaving(gone);
    }
  }, [routes, moverFor, sync]);

  React.useLayoutEffect(() => {
    const pop = pending.current;
    if (!pop || leaving.length === 0) return;
    pending.current = null;
    const width = rootRef.current?.offsetWidth ?? 0;
    busy.current.add(pop.gone);
    if (pop.under) busy.current.add(pop.under);
    sync();
    const tracks = [
      moverFor(pop.gone)?.animate({ x: width }, { spring: "gentle" }),
      pop.under
        ? moverFor(pop.under, { x: -width * parallax })?.animate({ x: 0 }, { spring: "gentle" })
        : undefined,
    ];
    void Promise.all(tracks).then(() => {
      busy.current.delete(pop.gone);
      if (pop.under) busy.current.delete(pop.under);
      setLeaving([]);
    });
  }, [leaving, moverFor, sync]);

  const api = React.useMemo<StackApi>(
    () => ({
      routes,
      canGoBack: routes.length > 1,
      push: (route) => setRoutes([...routes.filter((one) => one.key !== route.key), route]),
      pop: () => {
        if (routes.length > 1) setRoutes(routes.slice(0, -1));
      },
      popTo: (key) => {
        const index = routes.findIndex((route) => route.key === key);
        if (index >= 0 && index < routes.length - 1) setRoutes(routes.slice(0, index + 1));
      },
      replace: (route) => setRoutes([...routes.slice(0, -1), route]),
      reset: (next) => setRoutes(next),
    }),
    [routes, setRoutes],
  );

  useTabReselect(() => {
    if (routes.length > 1) {
      setRoutes(routes.slice(0, 1));
      return;
    }
    const page = top ? elements.current.get(top) : undefined;
    page?.querySelector<HTMLElement>("[data-slot=stack-page]")?.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  });

  useEdgePan(rootRef, {
    enabled: routes.length > 1,
    onStart: () => {
      const width = rootRef.current?.offsetWidth ?? 0;
      const upper = routes[routes.length - 1].key;
      const under = routes[routes.length - 2].key;
      drag.current = { top: upper, under, width };
      busy.current.add(upper);
      busy.current.add(under);
      moverFor(upper)?.stop();
      moverFor(under, { x: -width * parallax });
      sync();
    },
    onMove: ({ dx }) => {
      const current = drag.current;
      if (!current) return;
      const x = Math.min(current.width, Math.max(0, dx));
      moverFor(current.top)?.set({ x });
      moverFor(current.under)?.set({
        x: -current.width * parallax + x * parallax,
      });
    },
    onEnd: ({ dx, vx, cancelled }) => {
      const current = drag.current;
      drag.current = null;
      if (!current) return;
      const commit = !cancelled && (dx > current.width / 2 || vx > 500);
      const velocity = { x: prefersReducedMotion() ? 0 : vx };
      const finish = () => {
        busy.current.delete(current.top);
        busy.current.delete(current.under);
        sync();
      };
      if (commit) {
        void Promise.all([
          moverFor(current.top)?.animate({ x: current.width }, { spring: "gentle", velocity }),
          moverFor(current.under)?.animate({ x: 0 }, { spring: "gentle", velocity }),
        ]).then(() => {
          skip.current = true;
          finish();
          setRoutes(routes.slice(0, -1));
        });
        return;
      }
      void Promise.all([
        moverFor(current.top)?.animate({ x: 0 }, { spring: "gentle", velocity }),
        moverFor(current.under)?.animate({ x: -current.width * parallax }, { spring: "gentle" }),
      ]).then(finish);
    },
  });

  const shown = [...routes.slice(-mountedPages), ...leaving];
  const ref = (key: string) => (element: HTMLDivElement | null) => {
    if (element) elements.current.set(key, element);
    else elements.current.delete(key);
  };

  return (
    <StackContext.Provider value={api}>
      <div
        ref={rootRef}
        role="region"
        aria-label={label}
        data-slot="stack-navigator"
        className={cn("relative h-full w-full overflow-hidden", className)}
      >
        {shown.map((route) => {
          const isTop = route.key === top && !leaving.some((one) => one.key === route.key);
          return (
            <div
              key={route.key}
              ref={ref(route.key)}
              data-slot="stack-layer"
              data-top={isTop ? "" : undefined}
              aria-hidden={isTop ? undefined : true}
              inert={!isTop}
              className="absolute inset-0 bg-charcoal-bg"
            >
              <StackPageMemory.Provider value={memoryFor(route.key)}>
                {route.render()}
              </StackPageMemory.Provider>
            </div>
          );
        })}
      </div>
    </StackContext.Provider>
  );
}

/** The stack a page is in, to push, pop or go back; null outside a `StackNavigator`. */
export function useStack(): StackApi | null {
  return React.useContext(StackContext);
}

/**
 * One page of a `StackNavigator`: it fills the stack on the page's color and scrolls up and down,
 * keeping where it was scrolled to while pages are pushed over it (and when it is drawn again after
 * a deep stack let it go). A `LargeTitleHeader` first inside it follows its scroll.
 */
export function StackPage({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const memory = React.useContext(StackPageMemory);
  React.useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !memory) return;
    const saved = memory.scrolls.get(memory.key);
    if (saved) element.scrollTop = saved;
    const keep = () => memory.scrolls.set(memory.key, element.scrollTop);
    element.addEventListener("scroll", keep, { passive: true });
    return () => element.removeEventListener("scroll", keep);
  }, [memory]);
  return (
    <div
      ref={scrollRef}
      data-slot="stack-page"
      className={cn(
        "h-full touch-pan-y touch-pinch-zoom overflow-y-auto overscroll-contain pb-(--inset-bottom)",
        className,
      )}
    >
      <StackPageScroller.Provider value={scrollRef}>{children}</StackPageScroller.Provider>
    </div>
  );
}

/** The scroller of the `StackPage` around, for a header that follows it. */
export function useStackPageScroller(): React.RefObject<HTMLDivElement | null> | null {
  return React.useContext(StackPageScroller);
}
