import { Fragment, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { cn } from "../class_names";
import { Surface } from "../display/Surface";
import { BottomSheet } from "../overlays/BottomSheet";
import { StackPage, useStack } from "../navigation/StackNavigator";
import type { FramedPageColumn, FramedPageProps } from "./FramedPage";
import { Separator } from "./Separator";

type Host = {
  get: () => HTMLElement | null;
  set: (element: HTMLElement | null) => void;
  subscribe: (listener: () => void) => () => void;
};

function createHost(): Host {
  let value: HTMLElement | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (element) => {
      if (element === value) return;
      value = element;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function columnBody(column: FramedPageColumn) {
  return (
    <>
      {column.header ? (
        <>
          <div className="min-w-0 shrink-0">{column.header}</div>
          {column.headerLine === false ? null : <Separator />}
        </>
      ) : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{column.content}</div>
    </>
  );
}

function PushedColumn({ column }: { column: FramedPageColumn }) {
  const stack = useStack();
  const host = useRef<Host | null>(null);
  if (!host.current) host.current = createHost();
  const target = useSyncExternalStore(host.current.subscribe, host.current.get, host.current.get);
  const key = `framed-page-${column.id}`;
  const onClose = useRef(column.onClose);
  useEffect(() => {
    onClose.current = column.onClose;
  });
  const pushed = useRef(false);
  const seen = useRef(false);
  const latest = useRef(stack);
  const present = stack?.routes.some((route) => route.key === key) ?? false;
  useEffect(() => {
    latest.current = stack;
  });
  useEffect(() => {
    if (!stack || pushed.current) return;
    pushed.current = true;
    const view = host.current as Host;
    stack.push({
      key,
      title: column.label,
      render: () => (
        <StackPage className="flex flex-col">
          <div ref={view.set} data-slot="framed-page-pushed" className="flex min-h-0 min-w-0 flex-1 flex-col" />
        </StackPage>
      ),
    });
  }, [stack, key, column.label]);
  useEffect(() => {
    if (present) {
      seen.current = true;
      return;
    }
    if (seen.current) {
      seen.current = false;
      onClose.current?.();
    }
  }, [present]);
  useEffect(
    () => () => {
      const current = latest.current;
      if (seen.current && current?.routes[current.routes.length - 1]?.key === key) current.pop();
    },
    [key],
  );
  return target ? createPortal(columnBody(column), target) : null;
}

function SheetColumn({ column }: { column: FramedPageColumn }) {
  return (
    <BottomSheet
      open
      onOpenChange={(open) => {
        if (!open) column.onClose?.();
      }}
      detents={[0.5, 1]}
      dismissible={Boolean(column.onClose)}
      label={column.label}
      fill="page"
    >
      {columnBody(column)}
    </BottomSheet>
  );
}

/**
 * FramedPage on a touch screen: its toolbar rows and header over the work, with no columns beside
 * it. The start column is the page before in the stack, so it isn't drawn; the end column opens as a
 * sheet (`touch: "sheet"`, the default), as a page pushed onto the stack (`"push"`), or not at all
 * (`"hide"`). No seams and no widths.
 */
export function TouchFramedPage({ toolbar, toolbarLine = true, header, headerLine = true, end, footer, children, className }: FramedPageProps) {
  const rows = (Array.isArray(toolbar) ? toolbar : [toolbar]).filter(
    (row) => row !== null && row !== undefined && row !== false,
  );
  const stack = useStack();
  const mode = end?.touch ?? "sheet";
  return (
    <Surface
      tone="page"
      data-slot="framed-page"
      data-touch=""
      className={cn("flex size-full min-h-0 min-w-0 flex-col", className)}
    >
      {rows.map((row, index) => (
        <Fragment key={index}>
          <div
            data-slot="framed-page-toolbar"
            className={cn("min-w-0 shrink-0", index === 0 && "pt-(--inset-top)")}
          >
            {row}
          </div>
          {toolbarLine || index < rows.length - 1 ? <Separator /> : null}
        </Fragment>
      ))}
      <div
        data-slot="framed-page-work"
        className={cn("flex min-h-0 min-w-0 flex-1 flex-col", rows.length === 0 && !header && "pt-(--inset-top)")}
      >
        {header ? (
          <>
            <div
              data-slot="framed-page-header"
              className={cn("min-w-0 shrink-0", rows.length === 0 && "pt-(--inset-top)")}
            >
              {header}
            </div>
            {headerLine ? <Separator /> : null}
          </>
        ) : null}
        {children}
      </div>
      {footer ? (
        <div data-slot="framed-page-footer" className="min-w-0 shrink-0 pb-(--inset-bottom)">
          {footer}
        </div>
      ) : null}
      {end && mode === "push" && stack ? <PushedColumn key={end.id} column={end} /> : null}
      {end && (mode === "sheet" || (mode === "push" && !stack)) ? (
        <SheetColumn key={end.id} column={end} />
      ) : null}
    </Surface>
  );
}
