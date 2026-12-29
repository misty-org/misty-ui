import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../class_names";
import {
  SplitHandle,
  SplitPane,
  SplitPanes,
  type SplitPanesHandle,
} from "../../layout/SplitHandle";
import { Sheet, SheetContent, SheetTitle } from "../../overlays/Sheet";
import "./hub.css";

const WIDE_HUB_MIN_PX = 780;
const DEFAULT_LIST_SIZE = 33;
const DEFAULT_INSPECTOR_SIZE = 67;
const HUB_SPLIT_STORAGE_ID = "misty-hub-split";

export interface HubRegistryLayoutProps {
  /** Compact filter row above the registry list (chips, section label, refresh). */
  subHeader?: ReactNode;
  /** Optional inline banner above the list (e.g., Space bundle recommendation, errors). */
  banner?: ReactNode;
  /** Main registry rows. */
  children: ReactNode;
  /** Right-side precision inspector content (persistent pane when wide, slide-over Sheet when narrow). */
  inspector?: ReactNode;
  /** Controls the slide-over Sheet when an item is selected in a narrow container. */
  mobileInspectorOpen?: boolean;
  mobileInspectorTitle?: string;
  onMobileInspectorOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * Shared split-pane shell for Hub views: adjustable 1/3 list and 2/3 inspector split
 * with a draggable seam when container width >= 780px (double-click resets),
 * and a slide-over Sheet on narrower panes.
 */
export function HubRegistryLayout({
  subHeader,
  banner,
  children,
  inspector,
  mobileInspectorOpen = false,
  mobileInspectorTitle = "Details",
  onMobileInspectorOpenChange,
  className,
}: HubRegistryLayoutProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef<SplitPanesHandle>(null);
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const node = shellRef.current;
    if (!node) return;
    const measure = () => {
      const width = node.getBoundingClientRect().width;
      if (width > 0) setIsNarrow(width < WIDE_HUB_MIN_PX);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const showSplit = Boolean(inspector && !isNarrow);
  const showSheet = Boolean(inspector && onMobileInspectorOpenChange && isNarrow && mobileInspectorOpen);

  const listBody = (
    <>
      {banner}
      {subHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2">{subHeader}</div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-1.5 pb-6">{children}</div>
    </>
  );

  return (
    <div ref={shellRef} className={cn("misty-hub-shell", className)}>
      {showSplit ? (
        <SplitPanes
          ref={splitRef}
          direction="horizontal"
          autoSaveId={HUB_SPLIT_STORAGE_ID}
          className="h-full min-h-0 min-w-0 flex-1"
        >
          <SplitPane
            id="hub-list"
            order={1}
            defaultSize={DEFAULT_LIST_SIZE}
            minSize={20}
            maxSize={65}
            className="misty-scrollbar-stable flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto px-(--ui-page-inset) py-3.5"
          >
            {listBody}
          </SplitPane>
          <SplitHandle
            direction="horizontal"
            seam
            label="Resize inspector"
            onDoubleClick={() =>
              splitRef.current?.setLayout([DEFAULT_LIST_SIZE, DEFAULT_INSPECTOR_SIZE])
            }
          />
          <SplitPane
            id="hub-inspector"
            order={2}
            defaultSize={DEFAULT_INSPECTOR_SIZE}
            minSize={35}
            className="flex min-h-0 min-w-0 flex-col"
          >
            <aside className="misty-hub-inspector" aria-label={mobileInspectorTitle}>
              {inspector}
            </aside>
          </SplitPane>
        </SplitPanes>
      ) : (
        <div className="misty-scrollbar-stable flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-(--ui-page-inset) py-3.5">
          {listBody}
        </div>
      )}

      {showSheet ? (
        <Sheet open={mobileInspectorOpen} onOpenChange={onMobileInspectorOpenChange}>
          <SheetContent
            side="right"
            className="w-full max-w-sm border-l border-charcoal-border bg-charcoal-card p-0"
          >
            <SheetTitle className="sr-only">{mobileInspectorTitle}</SheetTitle>
            {inspector}
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  );
}
