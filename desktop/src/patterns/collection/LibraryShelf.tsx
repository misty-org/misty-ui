import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Film,
  Lock,
  NotebookText,
  PenTool,
  Presentation,
  Shapes,
} from "lucide-react";
import { cn } from "../../classNames";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { SectionHeading } from "../../layout/SectionHeading";

export type LibraryVisualKind =
  | "notebook"
  | "page"
  | "docs"
  | "whiteboard"
  | "sheets"
  | "slides"
  | "video"
  | "image"
  | "note"
  | "file";

export type LibraryCreateKind =
  | "page"
  | "docs"
  | "slides"
  | "sheets"
  | "notebook"
  | "whiteboard";

const ICON_MAP: Record<LibraryVisualKind, typeof File> = {
  notebook: NotebookText,
  page: Shapes,
  docs: FileText,
  whiteboard: PenTool,
  sheets: FileSpreadsheet,
  slides: Presentation,
  video: Film,
  image: FileImage,
  note: FileText,
  file: File,
};

/** What kind of thing it is, as a gray glyph: on a quiet square on a card, bare in a row or a menu. */
export function LibraryTypeIcon({ kind }: { kind: LibraryVisualKind }) {
  const Icon = ICON_MAP[kind] ?? File;
  return (
    <span
      className="lib-type-icon inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-cream/8 text-cream-muted [&_svg]:size-[14px]"
      data-kind={kind}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}

export interface LibraryCreateItem {
  kind: LibraryCreateKind;
  label: string;
  badge?: string;
  disabled?: boolean;
  onCreate: () => void;
  onPrepare?: () => void;
}

/** Compact grayscale quick-create tiles at the top of the Library, flat and still on hover. */
export function LibraryCreateShelf({
  items,
  title = "New",
}: {
  items: LibraryCreateItem[];
  title?: string;
}) {
  if (items.length === 0) return null;
  return (
    <LibrarySection title={title}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(calc(var(--spacing)*32),1fr))] gap-2">
        {items.map((item) => {
          const Icon = ICON_MAP[item.kind] ?? File;
          return (
            <Pressable
              key={item.kind}
              type="button"
              wash="control"
              press="row"
              className="group/tile flex min-h-[calc(var(--spacing)*9.5)] min-w-0 items-center gap-(--ui-row-gap) rounded-(--ui-group-radius) border border-charcoal-border bg-charcoal-card px-2.5 text-left text-cream transition-colors hover:border-charcoal-border-strong hover:text-cream-bright focus-visible:border-charcoal-border-strong focus-visible:text-cream-bright disabled:cursor-default disabled:opacity-55"
              data-kind={item.kind}
              disabled={item.disabled}
              onClick={item.onCreate}
              onPointerEnter={item.onPrepare}
              onFocus={item.onPrepare}
            >
              <span
                className="inline-flex shrink-0 items-center justify-center text-cream-muted transition-colors group-hover/tile:text-cream-bright [&_svg]:size-(--ui-icon) [&_svg]:stroke-[1.75]"
                aria-hidden="true"
              >
                <Icon />
              </span>
              <OverflowFadeText full className="min-w-0 flex-1 text-control font-medium">
                {item.label}
              </OverflowFadeText>
              {item.badge ? (
                <span className="shrink-0 rounded-full border border-charcoal-border bg-charcoal-bg px-[6px] py-[1px] text-micro font-medium text-cream-muted">
                  {item.badge}
                </span>
              ) : null}
            </Pressable>
          );
        })}
      </div>
    </LibrarySection>
  );
}

/** Said beside something only the person who made it can see, among things everyone can. */
export const OnlyYouMark = () => (
  <Lock aria-label="Only you can see this" className="size-3 shrink-0 opacity-55" />
);

/** What a notebook, a page or a file starts with everywhere it is named: its emoji, or what it is
 *  as a gray glyph. Kinds have no colors. */
export function LibraryItemIcon({
  kind,
  icon,
}: {
  kind: LibraryVisualKind;
  /** The emoji someone gave it. */
  icon?: string;
}) {
  if (icon)
    return (
      <span className="lib-item-emoji inline-flex w-5 flex-none justify-center text-[15px] leading-none" aria-hidden="true">
        {icon}
      </span>
    );
  return <LibraryTypeIcon kind={kind} />;
}

/** The front of a notebook's card: the first pages in it. */
export function LibraryNotebookPreview({
  pages,
}: {
  pages: { id: string; title: string; icon: ReactNode }[];
}) {
  const shown = pages.slice(0, pages.length > 4 ? 3 : 4);
  return (
    <div className="lib-book box-border flex size-full flex-col gap-[7px] px-4 py-[14px] text-left">
      {shown.map((page) => (
        <div key={page.id} className="flex min-w-0 items-center gap-2">
          {page.icon}
          <Text size="meta" tone="muted" className="truncate">
            {page.title}
          </Text>
        </div>
      ))}
      {pages.length > shown.length ? (
        <Text size="meta" tone="muted">
          {pages.length - shown.length} more
        </Text>
      ) : null}
      {pages.length ? null : (
        <Text size="meta" tone="muted">
          No pages yet
        </Text>
      )}
    </div>
  );
}

/** Something of the Library on a page that holds it: a line with its name and, for what is looked
 *  at more than read, a picture of it. Either opens it. */
export function LibraryFileBlock({
  title,
  icon,
  mark,
  picture,
  onOpen,
  onPrepare,
}: {
  title: string;
  icon: ReactNode;
  /** Beside the name, e.g. that only you see it. */
  mark?: ReactNode;
  picture?: string | null;
  onOpen(): void;
  onPrepare?(): void;
}) {
  return (
    <div onPointerEnter={onPrepare}>
      <Pressable
        wash="row"
        className="-mx-1 flex w-[calc(100%+8px)] min-w-0 items-center gap-2 rounded-[6px] px-[6px] py-[3px] text-start text-base leading-normal font-medium"
        onClick={onOpen}
      >
        <span className="flex w-5 shrink-0 items-center justify-center">{icon}</span>
        <span className="min-w-0 [overflow-wrap:anywhere] underline decoration-charcoal-border-strong underline-offset-4">
          {title}
        </span>
        {mark}
      </Pressable>
      {picture ? (
        <Pressable
          className="mt-[6px] mb-[14px] block w-full overflow-hidden rounded-[6px] [box-shadow:inset_0_0_0_1px_var(--misty-theme-border)]"
          aria-label={`Open ${title}`}
          onClick={onOpen}
        >
          <img src={picture} alt="" draggable={false} className="block max-h-[420px] w-full rounded-[5px] object-contain" />
        </Pressable>
      ) : null}
    </div>
  );
}

/** Grayscale miniature preview of a Library document, sheet, slide deck, whiteboard, video, or uploaded file. */
export function LibraryVisualPreview({
  kind,
  size = "md",
  thumbnail,
  fileDetails,
}: {
  kind: LibraryVisualKind;
  size?: "sm" | "md";
  thumbnail?: string;
  fileDetails?: string;
}) {
  if (thumbnail) return <img src={thumbnail} alt="" draggable={false} />;
  if (fileDetails && (kind === "file" || kind === "video")) {
    return (
      <span className="flex min-w-0 max-w-full flex-col items-center gap-2">
        <LibraryTypeIcon kind={kind} />
        <Text size="meta" tone="muted">
          {fileDetails}
        </Text>
      </span>
    );
  }
  const scaleClass = size === "sm" ? "scale-[0.86]" : undefined;

  if (kind === "docs" || kind === "note" || kind === "page") {
    return (
      <div
        className={cn(
          "flex h-[102px] w-[84px] flex-col gap-[5px] overflow-hidden rounded-(--ui-row-radius) border border-cream/16 bg-[color-mix(in_srgb,var(--misty-theme-text)_6%,var(--misty-theme-card))] px-[10px] py-3",
          scaleClass,
        )}
        aria-hidden="true"
      >
        <div className="mb-[2px] h-[5px] w-3/5 rounded-[2px] bg-cream/48" />
        <div className="h-[3px] rounded-[2px] bg-cream/18" style={{ width: "96%" }} />
        <div className="h-[3px] rounded-[2px] bg-cream/18" style={{ width: "86%" }} />
        <div className="h-[3px] rounded-[2px] bg-cream/18" style={{ width: "92%" }} />
        <div className="mb-[3px] h-[3px] rounded-[2px] bg-cream/18" style={{ width: "64%" }} />
        <div className="h-[3px] rounded-[2px] bg-cream/18" style={{ width: "88%" }} />
        <div className="h-[3px] rounded-[2px] bg-cream/18" style={{ width: "76%" }} />
        <div className="h-[3px] rounded-[2px] bg-cream/18" style={{ width: "84%" }} />
      </div>
    );
  }

  if (kind === "whiteboard") {
    return (
      <div
        className={cn(
          "relative h-[94px] w-[156px] overflow-hidden rounded-[7px] border border-cream/16 bg-cream/3 text-cream/45 [background-image:radial-gradient(color-mix(in_srgb,var(--misty-theme-text)_16%,transparent)_1px,transparent_1px)] [background-size:12px_12px]",
          scaleClass,
        )}
        aria-hidden="true"
      >
        <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 160 96" fill="none">
          <path d="M54 34 Q 76 18, 96 34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M91 34 L97 34 L95 28" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 68 C 58 60, 68 82, 86 70 C 98 62, 114 76, 130 66" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <div className="absolute top-[15px] left-[14px] flex h-[34px] w-10 -rotate-3 flex-col gap-1 rounded-[3px] border border-cream/26 bg-cream/14 px-[5px] py-[6px]">
          <span className="h-[2px] w-full rounded-[2px] bg-cream/50" />
          <span className="h-[2px] w-[65%] rounded-[2px] bg-cream/50" />
        </div>
        <div className="absolute top-[14px] right-4 flex h-[34px] w-10 rotate-2 flex-col gap-1 rounded-[3px] border border-cream/26 bg-cream/14 px-[5px] py-[6px]">
          <span className="h-[2px] w-4/5 rounded-[2px] bg-cream/50" />
          <span className="h-[2px] w-[58%] rounded-[2px] bg-cream/50" />
        </div>
      </div>
    );
  }

  if (kind === "sheets") {
    const widths = [68, 52, 80, 44, 60];
    return (
      <div
        className={cn(
          "grid h-[94px] w-[156px] grid-cols-4 grid-rows-4 overflow-hidden rounded-[7px] border border-cream/16 bg-cream/3",
          scaleClass,
        )}
        aria-hidden="true"
      >
        {Array.from({ length: 16 }).map((_, idx) => {
          const isHead = idx < 4;
          const hasBar = idx === 5 || idx === 6 || idx === 9 || idx === 10 || idx === 13;
          return (
            <div
              key={idx}
              className={cn(
                "flex items-center border-r border-b border-cream/8 px-[5px]",
                isHead && "bg-cream/12",
              )}
            >
              {isHead ? (
                <span className="h-[3px] rounded-[2px] bg-cream/55" style={{ width: `${widths[idx % 5]}%` }} />
              ) : hasBar ? (
                <span className="h-[3px] rounded-[2px] bg-cream/20" style={{ width: `${widths[idx % 5]}%` }} />
              ) : null}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === "slides") {
    return (
      <div
        className={cn(
          "flex h-[90px] w-[156px] flex-col justify-between rounded-[7px] border border-cream/16 bg-gradient-to-br from-cream/9 to-cream/3 p-3",
          scaleClass,
        )}
        aria-hidden="true"
      >
        <div className="flex flex-col gap-[5px]">
          <div className="h-[6px] w-[62%] rounded-[3px] bg-cream/62" />
          <div className="h-1 w-[42%] rounded-[2px] bg-cream/24" />
        </div>
        <div className="flex items-end gap-[7px]">
          <div className="flex h-7 flex-1 items-end gap-1 rounded-[4px] border border-cream/12 bg-cream/5 px-[6px] py-[5px]">
            <span className="w-[7px] rounded-t-[2px] bg-cream/55" style={{ height: "38%", opacity: 0.5 }} />
            <span className="w-[7px] rounded-t-[2px] bg-cream/55" style={{ height: "66%", opacity: 0.75 }} />
            <span className="w-[7px] rounded-t-[2px] bg-cream/55" style={{ height: "48%", opacity: 0.6 }} />
            <span className="w-[7px] rounded-t-[2px] bg-cream/55" style={{ height: "86%", opacity: 0.9 }} />
          </div>
          <div className="h-7 w-[38px] rounded-[4px] border border-cream/12 bg-cream/5" />
        </div>
      </div>
    );
  }

  if (kind === "video") {
    return (
      <div
        className={cn(
          "flex h-[94px] w-[156px] flex-col overflow-hidden rounded-[7px] border border-cream/16 bg-cream/3",
          scaleClass,
        )}
        aria-hidden="true"
      >
        <div className="relative flex flex-1 items-center justify-center bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--misty-theme-text)_14%,transparent),color-mix(in_srgb,var(--misty-theme-text)_4%,transparent))]">
          <span className="inline-flex size-[26px] items-center justify-center rounded-full border border-cream/30 bg-cream/16 text-cream">
            <svg viewBox="0 0 24 24" fill="currentColor" className="ml-[2px] size-[11px]">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </span>
          <span className="absolute right-[6px] bottom-1 rounded-[3px] bg-charcoal-bg px-1 py-[1px] text-micro text-cream-muted tabular-nums">
            01:24
          </span>
        </div>
        <div className="relative flex h-6 flex-col justify-center gap-[3px] border-t border-cream/10 bg-cream/4 px-[7px] py-1">
          <div className="flex gap-[3px]">
            <span className="h-[5px] rounded-[2px] bg-cream/55" style={{ width: "32%", opacity: 0.7 }} />
            <span className="h-[5px] rounded-[2px] bg-cream/55" style={{ width: "42%", opacity: 0.42 }} />
            <span className="h-[5px] flex-1 rounded-[2px] bg-cream/55" style={{ opacity: 0.18 }} />
          </div>
          <div className="h-1 w-[62%] rounded-[2px] bg-cream/20" />
          <span className="absolute inset-y-0 left-[44%] w-[2px] bg-cream" />
        </div>
      </div>
    );
  }

  return <LibraryTypeIcon kind={kind} />;
}

/** A row, or a section of rows, that things are dragged from and dropped on. */
export function LibraryDrop({
  drop,
  lifted,
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & {
  /** Where what is held would land: in this, or in front of it. */
  drop?: "into" | "before";
  lifted?: boolean;
}) {
  return (
    <div
      {...props}
      data-drop={drop}
      data-lifted={lifted || undefined}
      className={cn(
        "lib-drop relative rounded-[6px] data-[drop=into]:bg-tone-blue/14 data-[lifted]:opacity-45",
        className,
      )}
    />
  );
}

/** A titled section inside the Library collection, sharing Misty's SectionHeading geometry and spacing. */
export function LibrarySection({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="flex shrink-0 flex-col gap-2 [&+&]:mt-4">
      <SectionHeading title={title} count={count} kind="label" />
      {children}
    </section>
  );
}
