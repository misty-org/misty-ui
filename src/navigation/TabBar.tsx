import * as React from "react";

import { cn } from "../class_names";
import { Pressable } from "../controls/Pressable";
import { IndicatorDot } from "../display/IndicatorDot";
import { renderIcon, type IconSource } from "../layout/ActionBar";
import { useControllable } from "../lib/controllable";
import { useKeyboardInset } from "../touch/device_frame";
import { TabBarHideContext } from "./tab_bar_hide";
import { TabReselectContext } from "./tab_reselect";

export type TabBarItemProps = {
  /** Which tab it is, as the bar's `value` names it. */
  value: string;
  /** Top destinations stay available when a detail page hides the floating bar. */
  placement?: "top" | "bottom";
  /** Its name, which a screen reader says. */
  label: string;
  /** Its subject's glyph. */
  icon: IconSource;
  /** How many messages wait behind it, on its glyph as the grey count tag. */
  count?: number;
  /** A state waiting behind it, as a dot on its glyph, when there is no count. */
  state?: "waiting" | "working" | "results";
  /** What the tab shows, usually a `StackNavigator`; it stays mounted while another tab is open. */
  children?: React.ReactNode;
};

/**
 * One tab of a `TabBar`: its glyph and name in the bar, and what it shows above the bar. It draws
 * nothing on its own; the TabBar lays it out.
 */
export function TabBarItem(_props: TabBarItemProps): null {
  return null;
}

function Pane({
  shown,
  bare,
  onRegister,
  onHiding,
  children,
}: {
  shown: boolean;
  bare: boolean;
  onRegister: (run: () => void) => void;
  onHiding: (change: number) => void;
  children?: React.ReactNode;
}) {
  const hide = React.useCallback(() => {
    onHiding(1);
    return () => onHiding(-1);
  }, [onHiding]);
  const handlers = React.useRef(new Set<() => void>());
  const reselect = React.useMemo(
    () => ({
      register: (handler: () => void) => {
        handlers.current.add(handler);
        return () => {
          handlers.current.delete(handler);
        };
      },
    }),
    [],
  );
  React.useEffect(() => {
    onRegister(() => {
      for (const handler of handlers.current) handler();
    });
  }, [onRegister]);
  return (
    <div
      role="tabpanel"
      data-slot="tab-bar-pane"
      hidden={!shown}
      className={cn(
        "absolute inset-0",
        bare && "[--inset-bottom:var(--tab-bar-h)]",
      )}
    >
      <TabBarHideContext.Provider value={hide}>
        <TabReselectContext.Provider value={reselect}>
          {children}
        </TabReselectContext.Provider>
      </TabBarHideContext.Provider>
    </div>
  );
}

export type TabBarProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Its accessible name. */
  label?: string;
  topLabel?: string;
  /** Non-interactive content centered between the two top destinations. */
  topCenter?: React.ReactNode;
  /** The tabs, as `TabBarItem`s. */
  children: React.ReactNode;
  className?: string;
};

/**
 * A phone's pill of tabs floating over the bottom of the screen, set in from its sides and clear
 * of the home indicator: each tab's glyph alone (its name is for a screen reader), the open one
 * bright on a faint pill, a count or a state's dot on a glyph where something waits there. Each
 * tab's content (usually a `StackNavigator`) runs the whole height, behind the bar, and stays
 * mounted while another is open, so every tab keeps its place; inside it `--inset-bottom` is the
 * bar's room, which a `StackPage`, a composer and a framed page's footer already clear. Pressing
 * the open tab again pops its stack to its first page, and once there scrolls it to the top. The
 * bar steps aside on a page that calls `useHideTabBar` and while the keyboard is up, and notices rise above it. Only on touch: a
 * computer's window has its sidebar and tabs instead.
 */
export function TabBar({
  value,
  defaultValue,
  onValueChange,
  label,
  topLabel,
  topCenter,
  children,
  className,
}: TabBarProps) {
  const items = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<TabBarItemProps> =>
      React.isValidElement(child) && child.type === TabBarItem,
  );
  const [open, setOpen] = useControllable(
    value,
    defaultValue ?? items[0]?.props.value ?? "",
    onValueChange,
  );
  const reselects = React.useRef(new Map<string, () => void>());
  const keyboard = useKeyboardInset();
  const [hiding, setHiding] = React.useState<Record<string, number>>({});
  const shownBar = keyboard <= 0 && !hiding[open];

  React.useEffect(() => {
    if (!shownBar) return;
    const root = document.documentElement;
    root.style.setProperty(
      "--tab-bar-h",
      "calc(var(--touch-bar) + max(var(--inset-bottom), var(--spacing) * 2))",
    );
    return () => {
      root.style.removeProperty("--tab-bar-h");
    };
  }, [shownBar]);

  const registrars = React.useRef(new Map<string, (run: () => void) => void>());
  const registrarFor = (key: string) => {
    let registrar = registrars.current.get(key);
    if (!registrar) {
      registrar = (run: () => void) => {
        reselects.current.set(key, run);
      };
      registrars.current.set(key, registrar);
    }
    return registrar;
  };

  const hiders = React.useRef(new Map<string, (change: number) => void>());
  const hiderFor = (key: string) => {
    let hider = hiders.current.get(key);
    if (!hider) {
      hider = (change: number) =>
        setHiding((counts) => ({
          ...counts,
          [key]: (counts[key] ?? 0) + change,
        }));
      hiders.current.set(key, hider);
    }
    return hider;
  };

  const topItems = items.filter((item) => item.props.placement === "top");
  const bottomItems = items.filter((item) => item.props.placement !== "top");
  const renderTab = (item: React.ReactElement<TabBarItemProps>) => {
    const top = item.props.placement === "top";
    const selected = item.props.value === open;
    return (
      <Pressable
        key={item.props.value}
        role="tab"
        aria-selected={selected}
        data-slot="tab-bar-item"
        aria-label={item.props.label}
        data-touch-hit=""
        className={cn(
          "flex min-w-0 items-center justify-center",
          top ? "size-11 text-cream active:opacity-60" : "flex-1 rounded-full",
          !top &&
            (selected
              ? "bg-(--color-row-active) text-cream-bright"
              : "text-cream-muted"),
        )}
        onClick={() => {
          if (selected) {
            reselects.current.get(item.props.value)?.();
            return;
          }
          setOpen(item.props.value);
        }}
      >
        <span className="relative flex size-(--ui-icon) items-center justify-center">
          {renderIcon(item.props.icon, top ? "size-5" : "size-(--ui-icon)")}
          {item.props.count || item.props.state ? (
            <IndicatorDot
              count={item.props.count}
              state={item.props.count ? undefined : item.props.state}
              ring="card"
              className="-top-1 -right-2"
            />
          ) : null}
        </span>
      </Pressable>
    );
  };

  return (
    <div
      data-slot="tab-bar-layout"
      className={cn("relative flex h-full w-full flex-col", className)}
    >
      {topItems.length > 0 && (
        <div
          role="tablist"
          aria-label={topLabel}
          data-slot="top-tab-bar"
          className="relative flex shrink-0 items-center justify-between pt-(--inset-top) pr-[calc(var(--inset-right)+var(--spacing)*2)] pl-[calc(var(--inset-left)+var(--spacing)*2)]"
        >
          {topItems.map(renderTab)}
          {topCenter && (
            <span
              data-slot="top-tab-center"
              className="pointer-events-none absolute left-1/2 flex -translate-x-1/2"
            >
              {topCenter}
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          "relative min-h-0 flex-1",
          topItems.length > 0 && "[--inset-top:0px]",
        )}
      >
        {items.map((item) => (
          <Pane
            key={item.props.value}
            shown={item.props.value === open}
            bare={shownBar}
            onRegister={registrarFor(item.props.value)}
            onHiding={hiderFor(item.props.value)}
          >
            {item.props.children}
          </Pane>
        ))}
      </div>
      <div
        role="tablist"
        aria-label={label}
        data-slot="tab-bar"
        hidden={!shownBar}
        className={cn(
          "absolute layer-chrome flex items-stretch gap-1 rounded-full p-1 border-(length:--hairline) border-charcoal-border bg-charcoal-card",
          "h-(--touch-bar) right-[calc(var(--inset-right)+var(--spacing)*8)] left-[calc(var(--inset-left)+var(--spacing)*8)]",
          topItems.length > 0 && "mx-auto max-w-60",
          "bottom-[max(var(--inset-bottom),calc(var(--spacing)*2))]",
        )}
      >
        {bottomItems.map(renderTab)}
      </div>
    </div>
  );
}
