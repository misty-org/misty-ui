import {
  Activity,
  Bot,
  Brain,
  FileDiff,
  FileText,
  Galaxy,
  Hash,
  Volume2,
  FolderOpen,
  Globe2,
  MessagesSquare,
  SquareTerminal,
  Compass,
  LayoutGrid,
  SquareKanban,
  LibraryBig,
  Layers,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";

/** App identity shared by navigation, tabs, launchers, and Discover. */
export const appIcons = {
  memory: Brain,
  /** The engines agents run on (Claude Code, Codex and the rest), as Explore lists them. */
  engines: SquareTerminal,
} satisfies Record<string, LucideIcon>;

/**
 * A Space and its places, one icon each wherever they show: the sidebar's rows, the window's tabs
 * and the shortcuts for them. A tab never wears a stand-in such as a
 * house for the Space itself.
 */
export const spaceIcons = {
  space: Galaxy,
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
} satisfies Record<string, LucideIcon>;

/**
 * An agent chat's toolkit and its side panel, one icon each wherever they show: the toolkit's
 * buttons, the side panel's tabs and its + menu, and the Activity popup's rows that open a pane.
 */
export const chatToolIcons = {
  /** The Activity popup: where the agent works, what it is connected to, made and changed. */
  activity: Activity,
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
} satisfies Record<string, LucideIcon>;
