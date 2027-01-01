// SPDX-License-Identifier: Apache-2.0

import {
  Calendar, Check, ChevronDown, ChevronRight, File as FileIcon, CircleCheck, CirclePause, Clock, CloudOff, Copy, Download, Ellipsis, Eye,
  FileText, Flag, Info, LayoutTemplate, Lightbulb, LoaderCircle, Lock,
  MapPin, MessageSquare, MessageSquarePlus, PenTool, RotateCcw, ShieldCheck, Sparkles, Star,
  Target, TriangleAlert, UserRound, UsersRound, WifiOff, X,
  type LucideIcon,
} from "lucide-react";
import { createStore, useStore } from "./lib/store";

export const ICONS: Record<string, LucideIcon> = {
  calendar: Calendar, file: FileIcon,   "chevron-down": ChevronDown, "chevron-right": ChevronRight, check: Check, "circle-check": CircleCheck, "circle-pause": CirclePause,
  clock: Clock, "cloud-off": CloudOff, copy: Copy, download: Download,
  ellipsis: Ellipsis, eye: Eye, "file-text": FileText, flag: Flag,
  info: Info, "layout-template": LayoutTemplate, lightbulb: Lightbulb,
  "loader-circle": LoaderCircle, lock: Lock, "map-pin": MapPin,   "message-square": MessageSquare, "message-square-plus": MessageSquarePlus,   "pen-tool": PenTool, "rotate-ccw": RotateCcw, "shield-check": ShieldCheck, sparkles: Sparkles, star: Star,
  target: Target, "triangle-alert": TriangleAlert, "user-round": UserRound, "users-round": UsersRound, "wifi-off": WifiOff, x: X,
};

export const PICKABLE = [
  "file-text", "rocket", "target", "lightbulb", "notebook-pen", "calendar", "users-round", "map", "flag",
  "star", "heart", "zap", "bookmark", "bell", "compass", "palette", "code-xml", "bug", "briefcase",
  "handshake", "list-todo", "book-open", "sparkles", "info", "triangle-alert", "clock", "shapes", "database",
];

const extra = createStore<Record<string, LucideIcon> | null>(null);
let loading: Promise<void> | null = null;

export function loadExtraIcons(): Promise<void> {
  return (loading ??= import("./icons-extra").then(
    (m) => extra.set(m.EXTRA),
    () => {
      loading = null;
    },
  ));
}

export function Ic({ name, size = 16, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const more = useStore(extra);
  let C = ICONS[name] ?? more?.[name];
  if (!C) {
    if (!more) {
      void loadExtraIcons();
      return <span className={"lucide " + (className ?? "")} style={{ width: size, height: size, display: "block", flex: "none", ...style }} aria-hidden="true" />;
    }
    C = FileText;
  }
  return <C size={size} strokeWidth={1.75} className={"lucide " + (className ?? "")} style={style} aria-hidden="true" />;
}
