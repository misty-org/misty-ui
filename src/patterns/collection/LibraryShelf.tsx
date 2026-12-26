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
} from "lucide-react";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import "./library_shelf.css";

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

const ICON_MAP: Record<LibraryVisualKind, typeof File> = {
  notebook: NotebookText,
  page: File,
  docs: FileText,
  whiteboard: PenTool,
  sheets: FileSpreadsheet,
  slides: Presentation,
  video: Film,
  image: FileImage,
  note: FileText,
  file: File,
};

export function LibraryTypeIcon({ kind }: { kind: LibraryVisualKind }) {
  const Icon = ICON_MAP[kind] ?? File;
  return (
    <span className="lib-type-icon" data-kind={kind} aria-hidden="true">
      <Icon />
    </span>
  );
}

/** Said beside something only the person who made it can see, among things everyone can. */
export const OnlyYouMark = () => (
  <Lock aria-label="Only you can see this" className="size-3 shrink-0 opacity-55" />
);

/** What a notebook, a page or a file starts with everywhere it is named: its emoji, or what it is. */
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
      <span className="lib-item-emoji" aria-hidden="true">
        {icon}
      </span>
    );
  if (kind !== "notebook" && kind !== "page")
    return <LibraryTypeIcon kind={kind} />;
  const Icon = ICON_MAP[kind];
  return (
    <Icon aria-hidden="true" strokeWidth={1.75} className="lib-item-glyph" />
  );
}

/** The front of a notebook's card: the first pages in it. */
export function LibraryNotebookPreview({
  pages,
}: {
  pages: { id: string; title: string; icon: ReactNode }[];
}) {
  const shown = pages.slice(0, pages.length > 4 ? 3 : 4);
  return (
    <div className="lib-book">
      {shown.map((page) => (
        <div key={page.id} className="lib-book-line">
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
    <div className="lib-file" onPointerEnter={onPrepare}>
      <Pressable wash="row" className="lib-file-name" onClick={onOpen}>
        <span className="flex w-5 shrink-0 items-center justify-center">{icon}</span>
        <span className="lib-file-title">{title}</span>
        {mark}
      </Pressable>
      {picture ? (
        <Pressable className="lib-file-picture" aria-label={`Open ${title}`} onClick={onOpen}>
          <img src={picture} alt="" draggable={false} />
        </Pressable>
      ) : null}
    </div>
  );
}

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
  const scaleClass = size === "sm" ? "lib-mini-sm" : undefined;

  if (kind === "docs" || kind === "note" || kind === "page") {
    return (
      <div
        className={scaleClass ? `lib-mini-doc ${scaleClass}` : "lib-mini-doc"}
        aria-hidden="true"
      >
        <div className="lib-mini-doc-title" />
        <div className="lib-mini-doc-line" style={{ width: "96%" }} />
        <div className="lib-mini-doc-line" style={{ width: "86%" }} />
        <div className="lib-mini-doc-line" style={{ width: "92%" }} />
        <div
          className="lib-mini-doc-line"
          style={{ width: "64%", marginBottom: 3 }}
        />
        <div
          className="lib-mini-doc-line lib-mini-doc-accent"
          style={{ width: "88%" }}
        />
        <div className="lib-mini-doc-line" style={{ width: "76%" }} />
        <div className="lib-mini-doc-line" style={{ width: "84%" }} />
      </div>
    );
  }

  if (kind === "whiteboard") {
    return (
      <div
        className={
          scaleClass
            ? `lib-mini-whiteboard ${scaleClass}`
            : "lib-mini-whiteboard"
        }
        aria-hidden="true"
      >
        <svg className="lib-mini-svg" viewBox="0 0 160 96" fill="none">
          <path
            d="M54 34 Q 76 18, 96 34"
            stroke="#818cf8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M91 34 L97 34 L95 28"
            stroke="#818cf8"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M40 68 C 58 60, 68 82, 86 70 C 98 62, 114 76, 130 66"
            stroke="rgba(244,114,182,0.75)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <div className="lib-mini-sticky lib-mini-sticky-amber">
          <span className="lib-mini-sticky-line" style={{ width: "100%" }} />
          <span className="lib-mini-sticky-line" style={{ width: "65%" }} />
        </div>
        <div className="lib-mini-sticky lib-mini-sticky-indigo">
          <span className="lib-mini-sticky-line" style={{ width: "80%" }} />
          <span className="lib-mini-sticky-line" style={{ width: "58%" }} />
        </div>
      </div>
    );
  }

  if (kind === "sheets") {
    const widths = [68, 52, 80, 44, 60];
    return (
      <div
        className={
          scaleClass ? `lib-mini-sheet ${scaleClass}` : "lib-mini-sheet"
        }
        aria-hidden="true"
      >
        {Array.from({ length: 16 }).map((_, idx) => {
          const isHead = idx < 4;
          const hasBar =
            idx === 5 || idx === 6 || idx === 9 || idx === 10 || idx === 13;
          return (
            <div
              key={idx}
              className={
                isHead
                  ? "lib-mini-sheet-cell lib-mini-sheet-head"
                  : "lib-mini-sheet-cell"
              }
            >
              {isHead ? (
                <span
                  className="lib-mini-sheet-bar lib-mini-sheet-bar-head"
                  style={{ width: `${widths[idx % 5]}%` }}
                />
              ) : hasBar ? (
                <span
                  className="lib-mini-sheet-bar"
                  style={{ width: `${widths[idx % 5]}%` }}
                />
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
        className={
          scaleClass ? `lib-mini-slide ${scaleClass}` : "lib-mini-slide"
        }
        aria-hidden="true"
      >
        <div className="lib-mini-slide-top">
          <div className="lib-mini-slide-bar" />
          <div className="lib-mini-slide-sub" />
        </div>
        <div className="lib-mini-slide-bottom">
          <div className="lib-mini-slide-chart">
            <span style={{ height: "38%", opacity: 0.5 }} />
            <span style={{ height: "66%", opacity: 0.75 }} />
            <span style={{ height: "48%", opacity: 0.6 }} />
            <span style={{ height: "86%", opacity: 0.9 }} />
          </div>
          <div className="lib-mini-slide-box" />
        </div>
      </div>
    );
  }

  if (kind === "video") {
    return (
      <div
        className={
          scaleClass ? `lib-mini-video ${scaleClass}` : "lib-mini-video"
        }
        aria-hidden="true"
      >
        <div className="lib-mini-video-frame">
          <span className="lib-mini-video-play">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </span>
          <span className="lib-mini-video-time">01:24</span>
        </div>
        <div className="lib-mini-video-timeline">
          <div className="lib-mini-video-track">
            <span style={{ width: "32%", opacity: 0.7 }} />
            <span style={{ width: "42%", opacity: 0.42 }} />
            <span style={{ flex: 1, opacity: 0.18 }} />
          </div>
          <div className="lib-mini-video-audio" />
          <span className="lib-mini-video-playhead" />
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
      className={className ? `lib-drop ${className}` : "lib-drop"}
    />
  );
}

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
    <section className="lib-section">
      <div className="lib-section-heading">
        <Text size="meta" weight="medium" tone="muted">
          {title}
          {typeof count === "number" ? ` · ${count}` : ""}
        </Text>
      </div>
      {children}
    </section>
  );
}
