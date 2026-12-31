import { type WorkspaceCardProps } from "../workspaces/WorkspaceCard";
import { type MouseEvent, type ReactNode } from "react";

export type WorkbenchRow = {
  id: string;
  title: string;
  detail?: string;
  keywords?: string;
  icon: ReactNode;
  content?: ReactNode;
  face?: ReactNode;
  workspaceCard?: WorkspaceCardProps;
  current?: boolean;
  updatedAt?: number;
  depth?: number;
  foldable?: { open: boolean; onToggle(): void };
  statusDot?: "running" | "waiting" | "done" | "idle";
  count?: number;
  trailingBadge?: ReactNode;
  onOpen(event: MouseEvent<HTMLButtonElement>): void;
  /** The place the row opens, so it can be dragged beside what is open. */
  route?: string;
  actions?: () => ReactNode;
  projectPin?: {
    shortcut?: string;
    bind(row: HTMLButtonElement, toggle: () => void): () => void;
  };
};
export type WorkbenchSection = {
  id: string;
  title: string;
  /** The number after the title. Its rows are counted without it, and `null` shows none. */
  count?: number | null;
  rows: readonly WorkbenchRow[];
  tools?: ReactNode;
  empty?: ReactNode;
  notice?: ReactNode;
  /** Only the visible rows in this section may move. Pinned or filtered siblings stay in place. */
  onReorder?(before: readonly string[], after: readonly string[]): void;
};

export type WorkbenchListState = {
  sort: "default" | "name" | "recent";
  collapsed: string[];
  pinned: string[];
  botsHeight?: number | null;
};
