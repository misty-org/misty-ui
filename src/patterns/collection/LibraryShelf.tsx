import type { ReactNode } from "react";
import {
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Film,
  PenTool,
  Presentation,
  Shapes,
} from "lucide-react";
import { Text } from "../../display/Text";
import "./library_shelf.css";

export type LibraryVisualKind =
  | "docs"
  | "canvas"
  | "whiteboard"
  | "sheets"
  | "slides"
  | "video"
  | "image"
  | "note"
  | "file";

export type LibraryCreateKind =
  "docs" | "slides" | "sheets" | "canvas" | "whiteboard";

const ICON_MAP: Record<LibraryVisualKind, typeof File> = {
  docs: FileText,
  canvas: Shapes,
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

function CreateTileMotif({ kind }: { kind: LibraryCreateKind }) {
  if (kind === "docs") {
    return (
      <svg
        className="lib-create-motif"
        viewBox="0 0 180 110"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-8 34 C 20 8, 42 78, 72 48 C 102 18, 128 90, 168 58"
          stroke="rgba(147,197,253,0.16)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="2 14"
        />
        <path
          d="M18 96 L158 96"
          stroke="rgba(147,197,253,0.11)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M108 18 L164 18"
          stroke="rgba(147,197,253,0.11)"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === "slides") {
    return (
      <svg
        className="lib-create-motif"
        viewBox="0 0 180 110"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="14"
          y="22"
          width="108"
          height="68"
          rx="8"
          transform="rotate(-7 14 22)"
          stroke="rgba(253,186,116,0.16)"
          strokeWidth="5"
        />
        <rect
          x="74"
          y="34"
          width="96"
          height="62"
          rx="8"
          transform="rotate(6 74 34)"
          stroke="rgba(253,186,116,0.12)"
          strokeWidth="4"
        />
      </svg>
    );
  }
  if (kind === "sheets") {
    return (
      <svg
        className="lib-create-motif"
        viewBox="0 0 180 110"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M0 32 H180 M0 64 H180 M0 92 H180 M46 0 V110 M102 0 V110 M150 0 V110"
          stroke="rgba(134,239,172,0.12)"
          strokeWidth="4"
          transform="rotate(-6 90 55)"
        />
      </svg>
    );
  }
  if (kind === "canvas") {
    return (
      <svg
        className="lib-create-motif"
        viewBox="0 0 180 110"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="20"
          y="16"
          width="140"
          height="78"
          rx="6"
          stroke="rgba(216,180,254,0.16)"
          strokeWidth="3"
          strokeDasharray="6 6"
        />
        <rect
          x="14"
          y="10"
          width="12"
          height="12"
          rx="2"
          fill="rgba(216,180,254,0.22)"
        />
        <rect
          x="154"
          y="10"
          width="12"
          height="12"
          rx="2"
          fill="rgba(216,180,254,0.22)"
        />
        <rect
          x="14"
          y="88"
          width="12"
          height="12"
          rx="2"
          fill="rgba(216,180,254,0.22)"
        />
        <rect
          x="154"
          y="88"
          width="12"
          height="12"
          rx="2"
          fill="rgba(216,180,254,0.22)"
        />
      </svg>
    );
  }
  if (kind === "whiteboard") {
    return (
      <svg
        className="lib-create-motif"
        viewBox="0 0 180 110"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M18 86 Q 74 72, 138 22"
          stroke="rgba(249,168,212,0.16)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M124 20 L141 20 L139 37"
          stroke="rgba(249,168,212,0.16)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="38"
          cy="36"
          r="18"
          stroke="rgba(249,168,212,0.13)"
          strokeWidth="4"
        />
      </svg>
    );
  }
  return null;
}

export interface LibraryCreateItem {
  kind: LibraryCreateKind;
  label: string;
  badge?: string;
  disabled?: boolean;
  onCreate: () => void;
  onPrepare?: () => void;
}

export function LibraryCreateShelf({
  items,
  title = "Make something new",
}: {
  items: LibraryCreateItem[];
  title?: string;
}) {
  if (items.length === 0) return null;
  return (
    <LibrarySection title={title}>
      <div className="lib-create-grid">
        {items.map((item) => {
          const Icon = ICON_MAP[item.kind] ?? File;
          return (
            <button
              key={item.kind}
              type="button"
              className="lib-create-item"
              disabled={item.disabled}
              onClick={item.onCreate}
              onPointerEnter={item.onPrepare}
              onFocus={item.onPrepare}
            >
              <span className="lib-create-tile" data-kind={item.kind}>
                <CreateTileMotif kind={item.kind} />
                {item.badge ? (
                  <span className="lib-create-badge">{item.badge}</span>
                ) : null}
                <span className="lib-create-icon" aria-hidden="true">
                  <Icon />
                </span>
              </span>
              <Text size="meta" weight="medium" className="lib-create-label">
                {item.label}
              </Text>
            </button>
          );
        })}
      </div>
    </LibrarySection>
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

  if (kind === "docs" || kind === "note") {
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

  if (kind === "canvas") {
    return (
      <div
        className={
          scaleClass ? `lib-mini-canvas ${scaleClass}` : "lib-mini-canvas"
        }
        aria-hidden="true"
      >
        <svg className="lib-mini-svg" viewBox="0 0 160 96" fill="none">
          <path
            d="M56 29 C 78 29, 78 35, 96 35"
            stroke="rgba(192,132,252,0.5)"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          <path
            d="M116 48 C 116 62, 102 68, 92 68"
            stroke="rgba(192,132,252,0.5)"
            strokeWidth="1.2"
          />
        </svg>
        <div
          className="lib-mini-node"
          style={{ left: 14, top: 14, width: 44, height: 24 }}
        >
          <span className="lib-mini-node-bar" style={{ width: "74%" }} />
          <span className="lib-mini-node-sub" style={{ width: "50%" }} />
        </div>
        <div
          className="lib-mini-node"
          style={{ right: 14, top: 20, width: 48, height: 26 }}
        >
          <span className="lib-mini-node-bar" style={{ width: "80%" }} />
          <span className="lib-mini-node-sub" style={{ width: "62%" }} />
        </div>
        <div
          className="lib-mini-node lib-mini-node-row"
          style={{ left: 44, bottom: 12, width: 56, height: 22 }}
        >
          <span className="lib-mini-node-dot" />
          <span className="lib-mini-node-bar" style={{ width: "60%" }} />
        </div>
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

export interface LibraryRecentCardItem {
  id: string;
  title: string;
  kind: LibraryVisualKind;
  updated: string;
  thumbnail?: string;
  onOpen: () => void;
  onPrepare?: () => void;
  /** Picks the card without opening it: a single click picks, a double click (or Enter) opens. */
  onSelect?: () => void;
  /** The picked card, on the selected row's fill. */
  selected?: boolean;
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

export function LibraryRecentShelf({
  items,
}: {
  items: LibraryRecentCardItem[];
}) {
  if (items.length === 0) return null;
  return (
    <LibrarySection title="Recent">
      <div className="lib-recent-grid">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="lib-recent-card"
            data-selected={item.selected || undefined}
            onClick={(event) => {
              if (item.onSelect && event.detail === 1) item.onSelect();
              else item.onOpen();
            }}
            onPointerEnter={item.onPrepare}
            onFocus={item.onPrepare}
          >
            <div className="lib-recent-preview">
              <LibraryVisualPreview
                kind={item.kind}
                size="sm"
                thumbnail={item.thumbnail}
              />
            </div>
            <div className="lib-recent-footer">
              <LibraryTypeIcon kind={item.kind} />
              <div className="lib-recent-meta">
                <Text size="meta" weight="medium">
                  {item.title}
                </Text>
                <Text size="caption" tone="muted">
                  {item.updated}
                </Text>
              </div>
            </div>
          </button>
        ))}
      </div>
    </LibrarySection>
  );
}
