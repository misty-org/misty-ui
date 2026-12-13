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
  Users,
  Search,
  Laptop,
  CircleUser,
  House,
  Monitor,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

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
  /** Friends, opened from Profile. */
  friends: Users,
} satisfies Record<string, LucideIcon>;

/** What a computer is, on a home's list of computers (`ComputerRow`): a Mac, a Windows PC or a phone. */
export const deviceIcons = {
  /** A Mac. */
  mac: Laptop,
  /** A Windows PC. */
  windows: Monitor,
  /** A phone, which reaches computers by remote control and runs no engine. */
  phone: Smartphone,
} satisfies Record<string, LucideIcon>;

/** One of the computers `deviceIcons` draws. */
export type DevicePlatform = keyof typeof deviceIcons;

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
