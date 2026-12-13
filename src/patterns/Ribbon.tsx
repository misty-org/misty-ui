import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../class_names";
import { Pressable } from "../controls/Pressable";
import { Text } from "../display/Text";

export interface RibbonTab {
  id: string;
  label: string;
  /** Shown with a subtle accent when a contextual object (table, chart, header/footer) is active. */
  contextual?: boolean;
  /** Hidden tabs are omitted from the tab strip until relevant. */
  hidden?: boolean;
  /** The tab's toolbar groups. */
  content: ReactNode;
}

/**
 * An Office-style ribbon for Docs, Sheets and Slides: a quiet tab strip (File, Home, Insert,
 * Layout, References, Review, View, plus contextual tabs) above a single row of grouped controls.
 */
export function Ribbon(props: {
  tabs: ReadonlyArray<RibbonTab>;
  active: string;
  onActiveChange(id: string): void;
  /** Optional leading File menu trigger or action. */
  file?: ReactNode;
  /** Optional trailing controls on the tab strip (e.g. collapse toggle). */
  end?: ReactNode;
  /** Hides the control row while keeping the tab strip visible. */
  collapsed?: boolean;
  className?: string;
}) {
  const { tabs, active, onActiveChange, file, end, collapsed = false, className } = props;
  const visible = tabs.filter((tab) => !tab.hidden);
  const current = visible.find((tab) => tab.id === active) ?? visible[0] ?? null;
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? visible.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + visible.length) % visible.length;
    const target = visible[nextIndex];
    if (!target) return;
    onActiveChange(target.id);
    tabRefs.current[target.id]?.focus();
  };

  return (
    <div data-slot="ribbon" data-print-hide="" className={cn("flex shrink-0 flex-col border-b border-hairline", className)}>
      <div className="flex h-9 items-center gap-1 px-3">
        {file ? <div className="flex shrink-0 items-center pe-1">{file}</div> : null}
        <div role="tablist" aria-label="Ribbon" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto">
          {visible.map((tab, index) => {
            const selected = current?.id === tab.id;
            return (
              <Pressable
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                wash="control"
                onClick={() => onActiveChange(tab.id)}
                onKeyDown={(event) => onTabKey(event, index)}
                className={cn(
                  "relative flex h-7 shrink-0 items-center rounded-md px-2.5",
                  selected ? "bg-control-active" : undefined,
                )}
              >
                <Text size="meta" tone={selected ? "bright" : tab.contextual ? "default" : "muted"} weight={selected ? "medium" : undefined}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </div>
        {end ? <div className="flex shrink-0 items-center gap-1">{end}</div> : null}
      </div>
      {!collapsed && current ? (
        <div
          role="tabpanel"
          aria-label={current.label}
          className="flex min-h-11 items-center gap-2 overflow-x-auto border-t border-hairline px-3 py-1.5"
        >
          {current.content}
        </div>
      ) : null}
    </div>
  );
}

/** One logical group of controls inside a `Ribbon` tab panel, separated by a quiet divider. */
export function RibbonGroup(props: { label: string; children: ReactNode; className?: string }) {
  return (
    <div
      data-slot="ribbon-group"
      role="group"
      aria-label={props.label}
      className={cn("flex shrink-0 items-center gap-1 border-e border-hairline pe-2.5 last:border-e-0 last:pe-0", props.className)}
    >
      {props.children}
    </div>
  );
}
