// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The insert menu's catalogue (INS-01, docs/prototypes/insert-menu-approved): built-in blocks in
// four categories, the six that carry variants, and every block's and variant's names (aliases),
// intent phrases and "why" line. Data only: no editor, no DOM. What each entry inserts is `run.ts`.

export type CatId = "content" | "data" | "visual" | "layout";

export interface Cat {
  id: CatId;
  icon: string;
  title: string;
  tone: "blue" | "green" | "purple" | "amber" | "gray";
  desc: string;
}

export const CATS: Cat[] = [
  { id: "content", icon: "pilcrow", title: "Content", tone: "blue", desc: "Text, headings, lists" },
  { id: "data", icon: "kanban", title: "Data & planning", tone: "green", desc: "Databases, dates" },
  { id: "visual", icon: "shapes", title: "Visual & diagrams", tone: "purple", desc: "Diagrams, images" },
  { id: "layout", icon: "columns-2", title: "Layout", tone: "amber", desc: "Columns, toggles" },
];

export interface Variant {
  id: string;
  /** Full name: "Heading 2", "Checklist", "Board view". */
  label: string;
  /** Short name for a step row and its cards: "Board", "UML". */
  short?: string;
  /** Segment text for text segments ("H2"); icon segments use `icon`. */
  seg?: string;
  icon: string;
  md?: string;
  /** Callout tone swatch. */
  tone?: string;
  names: string[];
  intents: string[];
  why: string;
}

export interface BlockDef {
  key: string;
  icon: string;
  title: string;
  desc: string;
  cat: CatId;
  /** `seg`: inline segmented choice (desktop); `step`: a second step with previews. */
  mode?: "seg" | "step";
  /** What Tab changes, for the key hint and screen readers ("level", "type", "style", "layout", "view"). */
  segLabel?: string;
  def?: string;
  variants?: Variant[];
  md?: string;
  names: string[];
  intents: string[];
  why: string;
  /** Import: an action, not a block (no tile, not counted). */
  action?: "import";
}

const v = (id: string, label: string, icon: string, names: string[], intents: string[], why: string, more: Partial<Variant> = {}): Variant => ({
  id, label, icon, names, intents, why, ...more,
});

export const BLOCKS: BlockDef[] = [
  // ---------- Content ----------
  { key: "text", icon: "type", title: "Text", desc: "Just start writing", cat: "content", names: ["p", "paragraph", "plain text"], intents: ["write notes", "jot down", "plain writing"], why: "plain paragraphs" },
  {
    key: "heading", icon: "heading", title: "Heading", desc: "Section title", cat: "content", mode: "seg", segLabel: "level", def: "2", names: ["title", "section"], intents: ["section title", "outline", "agenda"], why: "a section title",
    variants: [
      v("1", "Heading 1", "heading-1", ["h1", "heading 1", "#"], ["page title"], "a big title", { seg: "H1", md: "#" }),
      v("2", "Heading 2", "heading-2", ["h2", "heading 2", "##", "subheading"], ["section title", "agenda"], "a section title", { seg: "H2", md: "##" }),
      v("3", "Heading 3", "heading-3", ["h3", "heading 3", "###"], ["subsection"], "a small title", { seg: "H3", md: "###" }),
    ],
  },
  {
    key: "list", icon: "list", title: "List", desc: "Bullets, steps or tasks", cat: "content", mode: "seg", segLabel: "type", def: "bulleted", names: [], intents: [], why: "a list",
    variants: [
      v("bulleted", "Bulleted list", "list", ["bul", "bullet", "bulleted", "ul", "-", "bulleted list", "unordered list"], ["write notes", "key points", "brainstorm ideas"], "quick points", { md: "-" }),
      v("numbered", "Numbered list", "list-ordered", ["num", "numbered", "ol", "steps", "1.", "numbered list", "ordered list"], ["write steps", "procedure", "how to"], "steps in order", { md: "1." }),
      v("checklist", "Checklist", "list-todo", ["todo", "to-do", "checklist", "check", "task", "checkbox", "[]"], ["track tasks", "action items", "follow up", "sprint goals", "to-do list"], "tick tasks off as you go", { md: "[]" }),
    ],
  },
  { key: "quote", icon: "text-quote", title: "Quote", desc: "Pull a quote", cat: "content", md: ">", names: ["blockquote", "cite", ">"], intents: ["quote someone", "testimonial", "write notes"], why: "someone's words, set apart" },
  {
    key: "callout", icon: "info", title: "Callout", desc: "Make it stand out", cat: "content", mode: "seg", segLabel: "style", def: "info", names: [], intents: [], why: "make it stand out",
    variants: [
      v("info", "Info", "info", ["info", "note", "callout"], ["highlight", "important note"], "an important note", { tone: "blue" }),
      v("tip", "Tip", "lightbulb", ["tip", "hint"], ["share a tip", "best practice"], "a helpful tip", { tone: "green" }),
      v("warning", "Warning", "triangle-alert", ["warning", "warn", "caution", "risk"], ["flag a risk", "warn readers"], "a risk or caution", { tone: "amber" }),
      v("decision", "Decision", "circle-check", ["decision", "decided", "outcome"], ["record decisions", "meeting decisions"], "what was decided", { tone: "purple" }),
    ],
  },
  { key: "code", icon: "code-xml", title: "Code", desc: "With syntax highlighting", cat: "content", md: "```", names: ["```", "snippet", "code block"], intents: ["share code", "script", "program"], why: "code with highlighting" },
  { key: "link", icon: "link-2", title: "Link preview", desc: "A card for a URL", cat: "content", names: ["link", "bookmark", "url"], intents: ["share a link", "reference a website"], why: "a card for a web page" },
  { key: "file", icon: "paperclip", title: "File", desc: "Attach any file", cat: "content", names: ["attachment", "attach", "upload", "pdf"], intents: ["attach a document", "share a file"], why: "any file, attached" },
  // ---------- Data & planning ----------
  {
    key: "database", icon: "database", title: "Database", desc: "Table, board, calendar, gallery, timeline or workload", cat: "data", mode: "step", segLabel: "view", def: "table", names: ["db"], intents: [], why: "records with properties",
    variants: [
      v("table", "Table view", "table", ["table view", "grid"], ["track tasks", "records", "tracker", "project tracker"], "tasks with due dates and fields", { short: "Table" }),
      v("board", "Board view", "kanban", ["board", "kanban", "board view"], ["track tasks", "plan sprint", "backlog", "status", "pipeline", "roadmap", "workflow"], "tasks by status, with owners", { short: "Board" }),
      v("calendar", "Calendar view", "calendar-days", ["calendar", "calendar view"], ["plan dates", "schedule", "events", "release plan"], "plan dates and releases", { short: "Calendar" }),
      v("gallery", "Gallery view", "layout-grid", ["gallery", "cards", "gallery view"], ["reading list", "collection", "moodboard"], "cards with a cover", { short: "Gallery" }),
      v("timeline", "Timeline view", "calendar-range", ["timeline", "gantt", "timeline view"], ["project plan", "dependencies", "milestones"], "tasks on a timeline, with dependencies", { short: "Timeline" }),
      v("workload", "Workload view", "users-round", ["workload", "capacity", "workload view"], ["who is busy", "resourcing"], "hours per person, per week", { short: "Workload" }),
    ],
  },
  { key: "spreadsheet", icon: "sheet", title: "Spreadsheet", desc: "Cells, formulas and sheets, like Excel", cat: "data", names: ["sheet", "excel", "spreadsheet", "calc", "formulas"], intents: ["budget", "calculate", "numbers"], why: "cells and formulas, like Excel" },
  { key: "chart", icon: "chart-column", title: "Chart", desc: "Bar, line, area, pie or scatter, linked to a sheet or database", cat: "data", names: ["chart", "graph", "plot", "bar chart", "pie chart", "line chart"], intents: ["visualize", "trend", "compare numbers"], why: "a live chart of a sheet range or database" },
  { key: "table", icon: "table", title: "Simple table", desc: "Rows and columns", cat: "data", names: ["table", "grid", "rows"], intents: ["compare options", "matrix", "rows and columns"], why: "rows and columns" },
  { key: "date", icon: "calendar", title: "Date", desc: "A date chip, like @today", cat: "data", names: ["today", "tomorrow", "due", "deadline"], intents: ["due date", "track tasks", "deadline", "schedule"], why: "a due date in a line of text" },
  { key: "csv", icon: "file-spreadsheet", title: "Import CSV", desc: "Turn a CSV into a database", cat: "data", names: ["csv", "spreadsheet"], intents: ["import data"], why: "a database from a CSV" },
  { key: "import", icon: "upload", title: "Import…", desc: "Markdown, HTML or CSV into this canvas", cat: "data", action: "import", names: ["import", "markdown", "html"], intents: ["import a file"], why: "bring in another document" },
  // ---------- Visual & diagrams ----------
  {
    key: "diagram", icon: "workflow", title: "Diagram", desc: "Flowchart, UML, ERD, network…", cat: "visual", mode: "step", segLabel: "type", def: "flowchart", names: ["diagram"], intents: [], why: "shapes and connectors",
    variants: [
      v("flowchart", "Flowchart", "workflow", ["flow", "flowchart", "flow chart"], ["map a process", "workflow", "decision tree"], "steps and decisions", { short: "Flowchart" }),
      v("uml", "UML class", "boxes", ["uml", "class diagram"], ["draw architecture", "model classes", "system design"], "components and their relations", { short: "UML" }),
      v("erd", "Entity relationship", "table", ["erd", "entity relationship", "er diagram", "schema"], ["draw architecture", "model data", "database schema"], "tables and keys", { short: "ERD" }),
      v("network", "Network and cloud", "network", ["network", "cloud", "infra", "infrastructure"], ["draw architecture", "system design", "deployment", "services"], "services, servers and links", { short: "Network" }),
      v("mindmap", "Mind map", "split", ["mindmap", "mind map"], ["brainstorm ideas", "map ideas"], "ideas around a centre", { short: "Mind map" }),
      v("org", "Org chart", "users-round", ["org", "org chart", "organisation chart", "organization chart"], ["team structure", "who reports to whom"], "people and teams", { short: "Org chart" }),
      v("wireframe", "Wireframe", "app-window", ["wireframe", "mockup"], ["sketch a screen", "design a page"], "screens and controls", { short: "Wireframe" }),
      v("blank", "Blank diagram", "square-dashed", ["blank diagram"], ["draw a diagram"], "every shape library", { short: "Blank" }),
    ],
  },
  { key: "board", icon: "shapes", title: "Whiteboard", desc: "Sketch freely on a board", cat: "visual", names: ["whiteboard", "sketch", "draw", "canvas"], intents: ["draw architecture", "brainstorm ideas", "sketch", "draw freely"], why: "a rough sketch first" },
  { key: "image", icon: "image", title: "Image", desc: "Upload or paste", cat: "visual", names: ["photo", "picture", "img", "screenshot"], intents: ["add a picture", "screenshot"], why: "a picture or screenshot" },
  { key: "embed", icon: "circle-play", title: "Embed", desc: "YouTube, Figma, Loom, Maps", cat: "visual", names: ["video", "youtube", "figma", "loom", "maps", "vimeo", "iframe"], intents: ["show a video", "embed a design"], why: "a live video, design or map" },
  // ---------- Layout ----------
  {
    key: "columns", icon: "columns-2", title: "Columns", desc: "Side by side", cat: "layout", mode: "seg", segLabel: "layout", def: "2", names: ["layout", "split"], intents: [], why: "side by side",
    variants: [
      v("2", "2 columns", "columns-2", ["cols", "cols2", "2 columns", "two columns"], ["side by side", "compare options"], "two things side by side"),
      v("3", "3 columns", "columns-3", ["cols3", "3 columns", "three columns"], ["plan now next later", "plan roadmap"], "now, next, later"),
      v("4", "4 columns", "columns-4", ["cols4", "4 columns", "four columns"], ["four across"], "four across"),
      v("sidebar", "Sidebar and main", "panel-left", ["sidebar", "sidebar and main"], ["page layout"], "a narrow side and a main column"),
    ],
  },
  { key: "toggle", icon: "chevrons-down-up", title: "Toggle", desc: "Hide details inside", cat: "layout", md: ">>", names: [">>", "collapse", "details", "accordion", "faq"], intents: ["hide details", "faq"], why: "details behind a click" },
  { key: "divider", icon: "minus", title: "Divider", desc: "Separate sections", cat: "layout", md: "---", names: ["hr", "rule", "---", "separator", "line"], intents: ["separate sections"], why: "a line between sections" },
];

/** Goal chips (3a): each fills the query with its phrase. */
export const DEFAULT_CHIPS = ["Track tasks", "Draw architecture", "Write notes"];

/** Quick insert (1a). */
export const DEFAULT_QUICK = ["text", "heading", "list", "image", "table"];

/** Words a query ignores ("plan a sprint" is "plan sprint"). */
export const STOP = new Set(["a", "an", "the", "to", "for", "of", "my", "our", "and", "in", "on", "with", "some", "i", "we", "want", "need", "let", "lets", "me", "make", "add", "new", "insert", "create"]);
