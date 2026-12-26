import {
  AppWindow,
  BookOpen,
  Bot,
  Brain,
  CircleCheck,
  CircleUser,
  Compass,
  Eye,
  FileDiff,
  FileText,
  FolderOpen,
  Galaxy,
  Gauge,
  Globe,
  Globe2,
  Hash,
  House,
  Laptop,
  Layers,
  LayoutGrid,
  LibraryBig,
  ListTodo,
  MessageCircle,
  MessagesSquare,
  Search,
  Send,
  Smartphone,
  SquareKanban,
  SquarePen,
  SquareTerminal,
  Terminal,
  Trash2,
  Volume2,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { StepKind } from "../patterns/step_kinds";
import { AndroidMark, AppleMark, LinuxMark, WindowsMark } from "./PlatformMarks";

/** App identity shared by navigation, tabs, launchers, and Discover. */
export const appIcons = {
  memory: Brain,
  /** The engines agents run on (Claude Code, Codex and the rest). */
  engines: SquareTerminal,
  /** Search, Misty's one launcher: the phone's Search tab. */
  search: Search,
  /** The person's own computers, reached from the phone by remote control. */
  computers: Laptop,
  /** The person's own page: their profile, status and the settings of this device. */
  you: CircleUser,
} satisfies Record<string, LucideIcon>;

/**
 * A Space and its places, one icon each wherever they show: the sidebar's rows, the window's tabs
 * and the shortcuts for them. A tab never wears a stand-in such as a
 * house for the Space itself: the house is its Home page's own.
 */
export const spaceIcons = {
  space: Galaxy,
  /** A Space's Home: Core, its agents' threads and its people's computers. */
  home: House,
  explore: Compass,
  chat: MessagesSquare,
  /** The apps installed on this computer, opened from the Space rail's launcher. */
  apps: LayoutGrid,
  /** The agents people make in a Space, as a group: Settings' Agents page, never one agent's face. */
  agents: Bot,
  /** A text channel, and everyone's channel. */
  channel: Hash,
  /** A voice channel. */
  voice: Volume2,
  /** A Space's projects and their tasks: a board of columns, never a list, a clipboard or a folder. */
  projects: SquareKanban,
  /** A Space's Library, everything made in it (documents, images, media, data): books on a shelf, never a file or a box. */
  artifacts: LibraryBig,
  /** A document in a Space, opened in Docs: a page of text, whatever Markdown file it is. */
  docs: FileText,
  /** A Direct chat between two people in a Space, in tabs and pickers. */
  dm: MessageCircle,
} satisfies Record<string, LucideIcon>;

/** What each kind of step in an agent's turn did, one glyph a kind wherever its steps show. */
export const stepIcons = {
  command: Terminal,
  read: Eye,
  search: Search,
  edit: SquarePen,
  web: Globe,
  browser: AppWindow,
  tasks: ListTodo,
  agent: Bot,
  delete: Trash2,
  send: Send,
  question: MessageCircle,
  skill: BookOpen,
  thought: Brain,
  finish: CircleCheck,
  other: Wrench,
} satisfies Record<StepKind, LucideIcon>;

/** Operating system logos for device pickers and computer lists. */
export const deviceIcons = {
  mac: AppleMark,
  windows: WindowsMark,
  linux: LinuxMark,
  ios: AppleMark,
  android: AndroidMark,
  phone: Smartphone,
  computer: Laptop,
};

/** A platform shown by a device picker or computer row. */
export type DevicePlatform = keyof typeof deviceIcons;

/** Match the platform reported by a device, keeping unknown devices neutral. */
export function devicePlatform(platform: string): DevicePlatform {
  switch (platform.toLowerCase()) {
    case "macos":
    case "darwin":
    case "mac":
      return "mac";
    case "windows":
    case "win32":
      return "windows";
    case "linux":
      return "linux";
    case "ios":
    case "ipados":
      return "ios";
    case "android":
      return "android";
    case "phone":
      return "phone";
    default:
      return "computer";
  }
}

/**
 * An agent chat's tools, one icon each wherever they show: the side panel's list, tabs and + menu,
 * and the Activity popup's rows that open a pane.
 */
export const chatToolIcons = {
  /** The Overview popup: where the agent works, what it is connected to, made and changed. */
  activity: Gauge,
  /** What the agent changed, file by file. */
  changes: FileDiff,
  /** The agent's own browser. */
  browser: Globe2,
  /** The chat's working folder and the folders lent to the agent. */
  files: FolderOpen,
  /** A shell in the chat's working folder. */
  terminal: SquareTerminal,
  /** A quick conversation beside the chat. */
  sideChat: MessageCircle,
  /** What the agent left running: commands, helpers and subagents. */
  tasks: Layers,
  /** What the agent wrote down for this workspace. */
  memory: Brain,
} satisfies Record<string, LucideIcon>;
