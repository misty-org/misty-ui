import type { ReactNode, RefObject, TextareaHTMLAttributes } from "react";
import { cn } from "../../class_names";
import "./document_paper.css";

/**
 * The unseen field that takes the keyboard for a page the engine paints, inside a
 * `DocumentPaperDesk`. Keep it at the caret (its `top` and `left` in the desk's own content), so
 * typing never makes the browser scroll toward it and an input method opens beside the caret.
 */
export function DocumentPaperInput({
  inputRef,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}) {
  return (
    <textarea
      ref={inputRef}
      className={cn("doc-paper-hidden-input", className)}
      {...props}
    />
  );
}

export function DocumentToolbarPill({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="toolbar" aria-label="Document formatting" className={cn("doc-toolbar-pill", className)}>
      {children}
    </div>
  );
}

export function DocumentPaperDesk({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("doc-paper-desk", className)}>{children}</div>;
}

export function DocumentFloatingRail({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="toolbar" aria-label="Document panels" className={cn("doc-floating-rail", className)}>
      {children}
    </div>
  );
}

export const DOCS_TEXT_COLORS: ReadonlyArray<{ label: string; hex: string }> = [
  { label: "Black", hex: "#111111" },
  { label: "Dark gray", hex: "#4b5563" },
  { label: "Red", hex: "#dc2626" },
  { label: "Orange", hex: "#ea580c" },
  { label: "Amber", hex: "#d97706" },
  { label: "Green", hex: "#16a34a" },
  { label: "Blue", hex: "#2563eb" },
  { label: "Purple", hex: "#7c3aed" },
];

export const DOCS_HIGHLIGHT_COLORS: ReadonlyArray<{ label: string; name: string; hex: string }> = [
  { label: "Yellow", name: "yellow", hex: "#fef08a" },
  { label: "Green", name: "green", hex: "#bbf7d0" },
  { label: "Cyan", name: "cyan", hex: "#a5f3fc" },
  { label: "Magenta", name: "magenta", hex: "#f5d0fe" },
  { label: "None", name: "none", hex: "transparent" },
];

export function DocumentColorSwatchBar({ color }: { color: string }) {
  return <span className="doc-color-bar" style={{ backgroundColor: color }} />;
}

export type DocumentChromeMode = "compact" | "ribbon";

export function DocumentChromeToggle({
  mode,
  onChange,
}: {
  mode: DocumentChromeMode;
  onChange: (mode: DocumentChromeMode) => void;
}) {
  return (
    <div role="group" aria-label="Toolbar layout" className="doc-chrome-toggle">
      <button
        type="button"
        className="doc-chrome-toggle-btn"
        data-active={mode === "compact"}
        onClick={() => onChange("compact")}
      >
        Compact
      </button>
      <button
        type="button"
        className="doc-chrome-toggle-btn"
        data-active={mode === "ribbon"}
        onClick={() => onChange("ribbon")}
      >
        Ribbon
      </button>
    </div>
  );
}

export function DocumentRibbonTabStrip<T extends string>({
  tabs,
  active,
  onSelect,
}: {
  tabs: ReadonlyArray<{ id: T; label: string }>;
  active: T;
  onSelect: (id: T) => void;
}) {
  return (
    <div role="tablist" aria-label="Document ribbon tabs" className="doc-ribbon-tabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className="doc-ribbon-tab"
          data-active={active === tab.id}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function DocumentRibbonBand({ children }: { children: ReactNode }) {
  return (
    <div role="toolbar" aria-label="Document ribbon" className="doc-ribbon-band">
      {children}
    </div>
  );
}

export function DocumentRibbonGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="doc-ribbon-group">
      <div className="doc-ribbon-group-body">{children}</div>
      <span className="doc-ribbon-group-label">{label}</span>
    </div>
  );
}
