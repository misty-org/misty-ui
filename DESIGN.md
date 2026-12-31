# Misty design system

The one source of truth for how Misty looks and behaves, and for everything built with `@misty-ui/desktop`: Misty itself,
and its website. Two companions go with it:

- [docs/components.md](docs/components.md): every export of `@misty-ui/desktop` and what it is for, generated from the
  code. If a component isn't there, it doesn't exist.
- Misty's own repository adds `docs/design/rules.md`: the automated UI rules its tests hold Misty's code to,
  each with what to do instead.

The design docs (`npm run dev`, published in Misty's docs at https://mistysys.com/docs) give every component a page:
a live example, the code that draws it, its props (`docs/props.json`, read from the source) and its rows of
"Which piece for which job" below. Examples live in `site/examples/<group>/`, one file per component; locally
each page has a "Don't like" mark for review. `npm run catalog` regenerates the catalog, the props and the
list of examples (`site/examples.json`, read from each example's `meta`); `tests/designCatalog.contract.test.ts`
fails when the catalog or the list is out of date.

## Using it

```bash
npm install @misty-ui/desktop lucide-react
```

```css
/* Your Tailwind entry */
@import "tailwindcss";
@import "@misty-ui/desktop/styles.css";
```

```tsx
import { Button, TooltipProvider } from "@misty-ui/desktop";
```

- Import everything from `@misty-ui/desktop`, never a subfolder. Never a raw `<button>`, `<input>` or `<select>`.
- Mount `TooltipProvider` once at the root, and
  `NoticeViewport` if you use `notify`.
- The theme is dark by default. `data-theme="light"` on `<html>` switches every token to light.
- What people choose for a collection (its view, its filters) is kept in localStorage. An app with its own
  settings store hands it in once at startup with `setUiStorage`.

## Before writing any UI

1. **Find the pieces.** Look the job up in the catalog and in "Which piece for which job" below. Use the
   component that does it.
2. **Read its source** the first time you use it. The props and the doc comment are the contract; don't guess a
   prop, a variant or a size.
3. **Missing a look?** Add it to `@misty-ui/desktop` first (a variant, a prop, a new component), with a doc comment
   that says what it is for, then use it, then run `npm run catalog`. Never build the look in the feature.
4. **Keep the page as it was.** The system governs the pieces, not the pages. A page's layout, hierarchy,
   sections, cards, icons and color are its own and change only when the person asks for that page to change.
   Moving a page onto shared components keeps it looking as it did.
5. **Don't invent.** No new colors, sizes, corners, shadows, fonts, spacing steps or motion. If this file and
   the catalog don't name it, it isn't part of Misty. Ask instead of improvising.
6. **Positive actions always go on the right.** Never place primary/affirmative buttons (Save, Save changes, Confirm,
   Create, Submit, Continue, Next, Done, Apply) on the left-hand side of a footer, form action bar, or dialog. Only
   fallback, dismissal, navigation-back, or secondary/destructive actions (Cancel, Close, Quit, Back, Previous, Delete)
   belong on the left-hand side.

A feature never picks its own colors, borders, corners, sizes or spacing, and never adds a stylesheet. In
Misty, `src/tests/architecture/ui_rules.ts` enforces this. Its baseline only shrinks: a rule that reaches zero is locked
there for good with no exceptions, and a new rule starts locked, so debt can't be recorded, only paid.
`tests/RowHeights.contract.test.tsx` renders the shared rows and checks every control in a row has the row's height.

## Tokens

All defined in `desktop/styles/theme.css`. Features reach them through shared components (`Text`, `Surface`,
`Pressable`), never as raw classes or hex.

### Color

Misty is neutral: a near-black graphite on dark, a near-white on light, one coherent palette. The window (its sidebar, title bar and the margin around the work) holds the work on one
inset panel with a hairline edge and rounded corners, as Linear's and Arc's windows do. The window and
the panel are one color, `#0f0f11` on dark and `#fbfbfc` on light, so the app, the website and the native window
behind them all wear the same color and nothing flashes as the window opens or resizes; the panel is set apart by
its hairline alone, and cards sit one step off it (lighter on dark, darker on light).

| Role | Token | Use |
| --- | --- | --- |
| Window | `--misty-theme-workspace` (`window-chrome`, `Surface tone="chrome"`) | The window itself: Misty's sidebar, the title bar and the margin around the inset panel |
| Page | `--misty-theme-bg` (`pane`) | The inset panel every page sits on |
| Frame | `--misty-theme-sidebar` | A page's own frame inside the panel (its bars, rail and side columns); the same as the page, so the panel reads as one sheet parted by hairlines |
| Card | `--misty-theme-card` | Cards and raised surfaces (`Surface tone="card"`) |
| Edge | `--misty-theme-border` | The page's frame: under toolbar rows, column seams, a field's edge |
| Field edge | `--misty-theme-border-strong` | Fields people type into or pick from |
| Text | `--misty-theme-text` / `-bright` / `-muted` | `Text tone="default" \| "bright" \| "muted"` |
| Danger | `--misty-theme-danger` | Only what deletes or has failed |
| Control wash | `--color-control-hover` / `-active` | A control's hover and press |
| Row wash | `--color-row-hover` / `-active` | A row's hover and the selected row; lighter, so lists stay quiet |
| Scrim | `--color-scrim` | Behind a dialog, sheet or workspace overlay only |

Color that carries meaning comes from the tones, never a new hex:

- **State** (`--tone-*`, `bg-state-*`): idle, working (blue), waiting on the person (amber), failed (red),
  done (green). An agent's state, a run, a Git change.
- **Kind of file** (`--tone-code`, `-style`, `-data`, `-doc`, `-image`) through `item_tones.ts`.
- **Kind of made thing** (`--tint-*`): audio, video, report, cards… through `Surface`/`Text` `tint`.
- **Art** (`--color-art-*`): only for full-color art drawn over any theme (pets, the desktop overlay).
- **Avatars** (`--color-avatar-*`): soft pastels assigned per person, behind dark ink.
- **Tab groups** (`--tone-group-grey`, `-blue`, `-red`, `-yellow`, `-green`, `-pink`, `-purple`, `-cyan`,
  `-orange`, Chrome's nine, with `--tone-group-ink` for a chip's name): only through `TabStrip`'s groups,
  `TabGroupDot` and the parts of a `ContextUsage`.
- **Finder tags** (`--tone-tag-gray`, `-green`, `-purple`, `-blue`, `-yellow`, `-red`, `-orange`, Finder's 1 to 7):
  only through `TagDot` and `TagDots`.

Everything else in the interface is neutral. No pastel washes, highlighter strokes or colored chips to make a
page "less monochrome". Selection is the neutral row wash.

### Type

One font everywhere: Inter (bundled), system font only as fallback. Sizes come from roles, never `text-[Npx]`
and never Tailwind's `text-xs`…`text-3xl`:

| Role | Desktop (px) | Base and touch (px) | For |
| --- | --- | --- | --- |
| `micro` | 11 | 12 | Rare: tiny counts |
| `caption` | 13 | 13 | Badges, shortcut text |
| `meta` | 13 | 14 | Times, counts, the path line, descriptions under a label |
| `control` | 14 | 15 | Every button, field, menu row, tab and list row |
| `body` | 15 | 16 | Messages, notes, prose |
| `page` | 16 | 17 | Page text, reading |
| `title` | 18 | 20 | Titles |
| `display` | 24 | 26 | Empty-state and hero titles |

The root font size is always 100% (16px), in every app, window and site: never set `html { font-size }` to a
percentage, and never scale the page to make the UI bigger or smaller. A size in rem is the size it says, and
the person's own page zoom is the only thing that scales Misty. To make the whole interface bigger or smaller,
change the type roles and spacing step (`--spacing`) in `desktop/styles/desktop.css` for desktop or `desktop/styles/theme.css` for the base scale.

Use `<Text size=… tone=… weight=…>` (`bare` keeps the element's own layout). Weights: regular, medium,
semibold. Sentence case everywhere, except the heading of a sidebar's group of rows (`NavGroupHeading`, or a
frame column's `SectionHeading strong`: a category's name, "Text Channels", "Quick Access"), which is title case; otherwise
capitals only for real acronyms. Monospace only inside code itself (code
blocks, the editor, diffs, the terminal), never for URLs, paths, IDs, model names or shortcuts.

### Size and spacing

Import `@misty-ui/desktop/desktop.css` after `@misty-ui/desktop/styles.css` for desktop. Use the same pair in isolated previews and tests. These dimensions assume the default 16px root. Preserve the reader’s root size, zoom and touch preferences.

- **Desktop spacing** keeps the 4.4px layout step. Single-line controls, menu rows and tabs use `--ui-control-size` (30px). The 6px `--ui-control-inset` also sets the status row gaps and the insets of the bottom bars. A header row has the wider `--ui-header-inset`. Both bars reserve 42px including the top frame seam.
- **Shared icons** are one size everywhere on desktop, the rail's: every action icon draws at `--ui-icon` (16px), in every button, bar, row and section header; `--ui-icon-compact` equals it. Every button is one 30px frame with one inset. A button inside another control (a tab's close, a row's actions, a search field's buttons, a button in a button or menu item) takes the nested 24px frame: the same 16px glyph with half the inset, never a smaller glyph. Only non-action details (menu chevrons, state marks) use `--ui-icon-detail` (14px). Window controls, tabs, rail and status actions share a 1.75 stroke. Use `glyphSize` for image and mark props.
- **Window title bar** uses 30px square controls with a 4.4px gap. Keep the first tab next to Search as the drawer resizes. Tab close has a 24px face inset by 3px on the three exposed sides. Navigation, tab icons, Tab close and New tab all use the same 16px icons as the rail. New tab keeps the full 30px face. Terminal can tighten gaps at high zoom.
- **Identity and content** retain their own roles. Desktop bot rows have a 24px face. The rail is 52px wide. Keep document artwork, charts, status dots, avatars and illustrations independent of action glyph sizing.
- **Touch and standalone hosts** retain the base spacing scale and their larger interaction targets.

- **Desktop controls** use `--ui-control-radius` (6px). Keep icons and labels still on hover, focus and menu transitions. Reserve room for trailing actions. Keep avatars and dots circular, joined edges square and both outer rail-side corners rounded. Use the shared radius scale for larger surfaces: cards use `--radius-xl` (15px), popups `--ui-group-radius` (10.4px), a menu that is a card `--ui-card-radius` (16.4px) and dialogs `--radius-2xl` (17px).
- **Edges:** `var(--hairline)`, never `0.5px`. Never use colored outlines or borders on surfaces, banners, badges, pills, or fields—always use the faint neutral outline (`border-edge-faint` / `--color-edge-faint`). Popups use `popup-edge`, never ring, border or shadow.
- The containing control sets the icon size and stroke. Leave `size`, `strokeWidth` and one-off size classes off Lucide icons. Use `PlaceholderIcon` for thumbnails, drop zones and empty states.
- **Real marks over default icons:** Never use a generic default Lucide icon (such as `Bot`) when the subject's real face, sprite or mark is already known (`BotIcon`, `AgentFace`, `Mark`). Pass it via `mark` on `EmptyState` or `ChannelWelcome`, and reserve generic Lucide icons strictly as fallbacks when no identity or mark exists.
- **Depth** comes from fills and hairlines: the window's own color around one inset panel (`PaneFrame`,
  6px under the title bar, 11px from the window's side, a 13px radius, a hairline edge, joined to the
  sidebar beside it and running flush into the window's bottom) that holds the work. Inside the panel a page's bars,
  rail and side columns share the panel's color and are parted from the work by hairlines, so each page
  reads as one calm sheet. **No shadows anywhere.** The one exception is an agent at work: `AgentPulse`'s glow
  around the page it works in and the wash on its tab, in the agent's own color, so a person sees from anywhere
  which tab an agent is busy in. A `LevelSlider`'s thumb also lights what is around it, only inside the open popup it is in.
- **Layers:** z-order uses named layer tokens (`layers.css`, `--stack-*`), never a number.
- **Motion:** keyframes live in `desktop/styles/animations.css`, named for the motion. Popups keep the shared
  open/close motion.

## Which piece for which job

The everyday components, several of which have no doc comment in the catalog yet:

| Job | Use | Not |
| --- | --- | --- |
| Any button with a label | `Button` `variant` primary / secondary (default) / quiet / danger, `size` sm / md / lg, `icon`, `iconEnd` | A styled `<button>`, size or padding classes |
| The buttons that act for a page, a card or a form | `ButtonStack`: in the middle, sharing one width; `row` puts them side by side | `w-full` or `flex-1` buttons, a grid of buttons |
| An icon-only button | `IconButton` with `label` (its tooltip and accessible name), icon as children, size md (sm only for an inline closer) | `Button` with only an icon, `title=` |
| Going back a page or a step | `BackButton`: a bare left chevron, named Back in its tooltip | A "Back" label, an arrow, a button of a feature's own |
| A clickable surface (a card, a tile) | `Pressable` / `Surface` with `wash` | Hover classes on a div |
| Text | `Text` (`size`, `tone`, `weight`, `wrap`) | Color or size classes |
| A background or edge | `Surface` (`tone`, `edge`, `radius`) | `bg-*` / `border-*` classes |
| Long single-line text | `OverflowFadeText` (built into `Text`, `ListRow`, `Button`) | `truncate`, an ellipsis |
| A field | `Input`, `Textarea`, `SearchField`, `SecretField`, `ShortcutField`, `DateTimeField` (a moment, in milliseconds, such as when a file was modified), inside `Field` with `Label` | Raw `<input>`, an `Input` typed as a date |
| A day to set (a task's start or due date, a date field) | `DatePickerMenu` in a `Popover kind="flush"`: typed words read as a day (`parseDateQuery`), Today, Tomorrow, This weekend, Next week, Pick a date opening a `MonthGrid`, and Clear | `DateTimeField` (a moment, not a day), an `Input` typed as a date, a hand-made calendar |
| Formatting text picked in a rich text editor | `FormatBar` of `FormatButton`s, groups apart by `FormatBarGap`, placed by the editor over the selection | A toolbar of a feature's own, an ActionBar floating over text |
| One choice of a few, always answered | `ChoiceGroup` (segmented) | Hand-built tabs or chips |
| A short fixed choice in a form | `OptionSelect` / `Select` | A dropdown of buttons |
| A long, searchable choice | `SearchablePicker` | A custom popover list |
| On/off | `Switch` (settings that turn a feature or behavior on/off), `Checkbox` (lists, multi-select), `IconButton` with `Eye` / `EyeOff` (showing or hiding an always-available item in a list or navbar) | A Switch for mere show/hide visibility, or a toggle button for settings |
| Reordering a list | `GripVertical` drag handle with `usePointerReorder` (plus `⌥⇧↑` / `⌥⇧↓` keyboard reorder) | Inline Move up / Move down arrow buttons |
| A permission overridden for one channel, by role or person | `PermissionChoice` (deny, from roles, allow) at a `SettingsRow`'s end | A Switch that can't say "leave it to the roles", three buttons of a feature's own |
| Groups of a list (categories, kinds, scopes) | groups under a `SectionHeading`, one under another, each with See all where it's cut | A row of chips or buttons to switch between them, in any form |
| Sections of one page (Settings' Startup, Notifications) | Headed groups one under another on the page, which scrolls; the rail keeps one row for the page | Rows for them under the page's row in the rail, a row of chips or tabs across the page's top |
| A collection's controls (sort, filter, view) | `CollectionSortMenu`, `CollectionFilterMenu`, `CollectionViewToggle` in the page's bar | Hand-made menus |
| Questions or notes that open under their heading (an FAQ, release notes, a docs sidebar group) | `Disclosure` (`kind` section or row), one under another | An accordion of styled buttons |
| A tab strip | `TabStrip`: with many tabs they shrink to their icons (the open tab keeps its name), then scroll with a faded edge, and Search tabs lists them all. A tab slides as it opens and closes (`TabMotion`), and the row slides along | Buttons styled as tabs, a cap on how many tabs open, a second row of tabs |
| A tab's icon | The icon its subject's sidebar row wears, in the tab's shared glyph slot: a person's face (`Avatar size="xs"`, a group's one picture) or an agent's (`AgentFace size="xs"`), with no presence dot, an app's `AppLogoImage size="tab"`, and a site's favicon trimmed to its art fill the box; a place's glyph (`spaceIcons`), a channel's # and a voice channel's speaker use the standard glyph size in its middle; a page with no subject of its own goes without | A stand-in glyph (a grid, a house) for a page it can't name, a presence dot, a spinner on anything but a web page that is loading |
| The person's web tabs beside a chat | Tabs of the toolkit's own `TabStrip`, with their `groups`, between its other panes; under them `BrowserAddress` in the tools bar, then `BrowserFavoritesBar` (favorites as icons, pinned extensions at its end) only while it has something to show | a second row of tabs, one Browser tab with tabs inside it |
| The Browser page | `BrowserSidebarFrame` in the page's sidebar column: `BrowserSidebarAddress`, `BrowserSidebarFavorites`, then `BrowserSidebarTabs` with their groups; pinned extensions at its foot. The page itself fills its pane | A second address bar over the page, a strip of web tabs on the Browser page |
| An agent working in a tab, seen from the strip | `TabStrip` tab `working` (each `TabStripWorker`: `face` at the glyph size, `tone`, `doing`): the tab's fill pulses in their colors and their faces sit at its end, three at most | A dot or spinner on the tab's icon, an underline that fights a group's line |
| Groups of tabs, as Chrome's | `TabStrip` `groups` (`TabStripGroup`: `label`, `color`, `collapsed`, `menu`) with each tab's `group`; a group's color in a menu is `TabGroupDot`, named by `tabGroupColorName` | Colored tabs, a heading row over the tabs |
| A toolbar | `ActionBar` (gives way: labels → icons → fade → ⋯), groups set a step apart by each item's `group` (a `ToolbarDivider`'s step, which draws no line, and a separator in its ⋯) | A flex row that wraps or scrolls |
| Related rows that belong together (a settings section, a Space's join requests, a store item's facts) | `RowGroupSection` (a `RowGroupLabel` over one `RowGroup`), sections one under another in a `RowGroupStack`; facts as `PropertyList layout="grouped"` | A bordered card, a hairline between rows, a heading a row's height above its rows |
| A setting | `SettingsSection` of `SettingsRow`s (`label`, a `description` only where it explains, the control as children, `sub`, `disabled`) | Hand-built rows, bright medium labels, a card per section |
| Rows that belong to the row above them and each open a page of their own (a conversation under its thread) | `NavBranch` right after the parent `NavRow`, its rows `nested` (`nested="face"` under a face): indented under the parent row, on a quiet line that curves into each one | Straight divider lines, square elbows, arrows, a fold of their own, rows that only scroll to a part of the open page |
| Any row item (lists, sidebars, activity, trees, settings, people, tasks, properties) | `RowItem` (and the specialized primitives built on it: `ListRow`, `NavRow`, `ActivityRow`, `TreeRow`, `SettingsRow`, `PersonRow`, `MemberRow`, `ComputerRow`, `TaskRow`, `HubEntryRow`, `InspectorRow`), sharing one thin geometry (`--ui-row-height`, `--ui-row-inset`, `--ui-row-gap`) | Hand-built rows or custom per-page `px-*` / `py-*` / `h-*` / `gap-*` row paddings |
| A list of things | `ListRow` (`label`, `description`, `badge`, `state`, `menu`, `trailing`); `TreeRow` for trees | Hand-built rows |
| Words to write down in order (a recovery key's 24) | `WordGrid` on a `Surface tone="well"`, with a `CopyButton` beside it | A numbered list, words in a code block, a textarea |
| A code to scan with a phone's camera (an authenticator's key when two-factor is turned on) | `QrCode` (`value`, `label`): dark on its own white plate on every theme, with what it holds as text and a `CopyButton` beside it | A QR code drawn in the theme's colors, an image from a QR service, a code with no text beside it |
| A task's status, priority, or nobody on it | `TaskStatusMark` (backlog's dashed ring to done's check and canceled's cross, in the state tones), `PriorityMark` (urgent's "!" square, three bars, or dashes, neutral only), `UnassignedFace` (a dashed ring at a face's size); `bare` in a menu row or beside their words; `taskStatuses`, `taskPriorities` and their `…Name`s for menus | Colored chips, a colored priority, a status word in the row |
| Tasks in a list (a team's, a project's, the person's own) | `TaskRow`s (priority, key, status, title with its subtask and checklist counts, then its labels, project, fields and due date as small framed chips, the face, and the day it was made; ⋯ on hover) in a `TaskGroupCard` per status, with no header for a list that has one group | A ListRow with marks squeezed into its label, a column of statuses as words |
| Tasks as a board | `TaskBoard` of `TaskBoardColumn`s (each a faint well from 270 to 384px wide filling the board's height, the columns sharing its width, never narrower than 270px so a narrow pane scrolls the board sideways under a scrollbar along its foot, and their cards scrolling inside: `status`, `title`, `count`, `onAdd`, `footer`) holding `TaskCard`s (key and face along the top, a title of three lines at most, then the facts as small framed chips from the left in one order), moved by pointer dragging or ⌥⇧ and the arrows, each move one `onMove(cardId, toColumn, beforeCardId)`; `sortedBy` while the columns keep their own order | HTML5 `draggable`, hand-made columns or cards, colored labels as chips |
| What happened lately, beside a home's work | `ActivityItem`s in a list: a face, who and what in one line, a comment on a faint bubble, then the task and when | ListRows with a description, a timeline of a feature's own |
| A person's computers, and what runs on each | `ComputerRow` (`platform` picking its `deviceIcons` glyph, `name`, a quiet `line` such as "Main computer", the `online` StateMark at its end, `asleep` dimming it with no mark), its runs and its worktrees as `ListRow`s in its `children`, set in beside one straight hairline from under its glyph | A device list of a feature's own, a status word in the row, a colored chip for online |
| A row's own buttons | `RowTools` (`reveal` hover / cover); a row's ⋯ is `RowActions` / `ListRow menu` | Stray icons beside the row |
| A menu of actions | `DropdownMenu` + `MenuTrigger` with `MenuItem`, `MenuCheckItem`, `MenuRadioItem`, `MenuSubmenu`; right-click is `ContextMenu` with the same items | A `Popover` listing actions, raw menu items |
| The name of a place that opens its menu (a channel column's place, a docs site's section) | `MenuTrigger heading` (`value` the name, `mark` its picture): one button holding the mark, the name and the chevron under one hover wash, as a `NavRow` holds its mark, starting where the rows under it start so its wash lines up with theirs, alone in its row | A picture apart from a name button, a name button beside a separate boxed chevron, a trigger of its own |
| A popover | `Popover` kind `panel` (`PopoverHeader`, `PopoverText`, `PopoverBody`, `PopoverActions`), `list`, or `flush` (`PickerSearch`, `PickerList`, `Command`) | `className` on a popover |
| A dialog | `Dialog` (`DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter`); deletes use `ConfirmDeleteDialog` / `useConfirmDelete`; renames `RenameItemDialog` | A fixed full-screen div |
| A full-page overlay | `WorkspaceOverlay` (`size` `large` for App Settings, `compact` for a Space's and a team's preferences, their rail one flat list of single-word pages with no group headings; `full` only for a workspace that needs the room) or `Sheet` | Custom portals |
| A tooltip | `Tooltip` (IconButton has one built in) | `title=` |
| More about a row while the pointer rests on it (a thread in Build's sidebar) | `HoverCard` with a `HoverCardTitle` and a few `HoverCardRow`s, beside the sidebar | A long tooltip, a card with buttons in it, a fact the row can't be used without |
| Hover on a touch screen (a row's hidden tools, a message's bar) | Nothing: under `FormFactorProvider value="touch"` a row's hover tools go to its `SwipeRow`, its ⋯ opens on a long press, and a message's tools are its long press's action sheet. | A tap that leaves a sticky hover, tools always shown on touch, a hover handler of a feature's own |
| What the shared pieces are drawn for (a computer or a phone's touch screen) | `FormFactorProvider` once at the root (`value="touch"` for a touch screen; `scope="local"` for a touch preview), read by every shared piece through `useTouch()`; features keep writing `Dialog`, `DropdownMenu`, `FramedPage` once | A branch on the platform inside a feature, a phone component of a feature's own |
| Pages on a phone, pushed and popped with a swipe back from the left edge | `StackNavigator` of `StackPage`s (`useStack()` to push, pop and go back), each page starting with its `LargeTitleHeader` (Back, the page's controls, the large title that shrinks into the bar) | A column beside the work, a back arrow of a feature's own, a page that slides by a CSS transition |
| An app's main places along the bottom of a phone | `TabBar` of `TabBarItem`s (a full-screen page such as an editor puts it away with `useHideTabBar`): a pill of bare glyphs floating over the content, which scrolls on behind it, each tab holding its own `StackNavigator`; pressing the open tab again goes back to its first page | A row of buttons pinned to the bottom, a bar flush against the screen's edges, a bar that takes its own strip of the screen, names under the glyphs, a tab bar on a computer |
| A phone screen whose top is no shared header, kept clear of the status bar and notch | `SafeArea` | Padding by the inset in a feature, a header under the status bar |
| A sheet on a phone (details, a form, a picker) | `BottomSheet` with its `detents` (`BottomSheetHeader`, `BottomSheetTitle`); on touch a `Dialog`, an `AlertDialog`, a `Popover` and a `Select` already draw as one | A fixed panel at the bottom, a sheet dragged by a handler of a feature's own |
| A menu on a phone | `ActionSheet` of the same `MenuItem` rows; on touch a `DropdownMenu`, a `ContextMenu` (on a long press) and a row's `RowActions` already draw as one | A popover of buttons, a menu anchored to its trigger on a phone |
| A row's actions on a phone (archive, pin, delete) | `SwipeRow` with `leading` and `trailing` `SwipeAction`s, or a shared row's `swipe` prop (`ListRow`, `TaskRow`, `PersonRow`); its `RowTools` join the trailing side on their own | Buttons always shown at the row's end, a swipe handler of a feature's own |
| A notice | `notify` (bottom right, at most one action, leaves on its own) | Inline "Saved" text |
| Someone's status on their face (a member, a profile, the profile card) | `PresenceFace` (`presence` online, idle, dnd, invisible, offline; `working` and `waiting` for their agent; `face` the Avatar's size, which the dot scales with); a status alone in a menu row is `PresenceDot` | A colored chip, a status word in the row, a dot painted over the face |
| The person's own profile, opened from their face at the foot of the rail: their banner, face, status and account | `DropdownMenuContent kind="card"` holding `ProfileCardBanner` (cropped to `profileBannerSize`), `ProfileCardHeader` (an xl face, centered), `ProfileCardName` (the name, a line and `ProfileCardStatus`, centered under it), then `ProfileCardGroup`s of `MenuItem`s and `MenuSubmenu`s: Account settings, Status (opening the statuses) and Settings, then the plan, then switching accounts and signing out | A separate status button, a menu headed by an email |
| A list of people (a Space's join requests, its people in Preferences): face, name and a line about them now | `PersonRow` (`face` in a `PresenceFace`, `line`, `away` when offline; `actions` for a request's answers, `tools` on hover, `menu`; `selected` for the one whose profile is open beside the list), straight on the page under a `SectionHeading` per group (Requests, Members), each with its count, an empty one showing 0 | `ListRow` with an avatar squeezed in, a hand-made card per person |
| Who is around now, in a page's bar (a Space's people online) | `FaceStack` (`people` with their `face` at `sm`, `label` "7 online", `onSelect`) beside the bar's search | A row of separate avatars, a count on its own |
| A person's profile, opened from their face in a channel or the member list | `PersonProfile` (`banner`, `face`: an xl `Avatar` in a `PresenceFace face="xl"` centered half into it, `name`, their status as `line`, Block in its `menu`; `actions` under the name where there is something to do with them) with `PersonProfileSection`s, in a channel's `end` column; a channel's people are a `MemberList` | A hand-made card, a popup standing in for the column |
| The app's main places | `AppRail`, one flat list: the person's own places, the same in every Space (Build, Bots, Automations, Browser, Files, Calendar), then the open Space's (`group: "space"`: Tasks, Social, Library); at the bottom (`end`) the Space switcher, Hub, Settings and the person's picture; the person can pin and hide places from a right-click on the rail, and More shows only while a page is hidden or doesn't fit | A place in the wrong group, a line between the groups, a folder of the Space's places, Settings twice, a second rail for Spaces |
| Social's sidebar | A `ChoiceGroup` at its top switches Channels and Direct Messages. Channels are `NavGroupHeading`s (the category's name, title case) over `NavRow`s of two kinds, text (#) and voice (its speaker, `VoiceFaces` at the end). A DM's row is the other person's face (`Avatar size="xs"` in a `PresenceFace`), their name and its `CountMark`. Both lists belong to the open Space | Agents listed as channels, a group for each kind, DMs outside a Space |
| Picking a Space | The open Space's picture at the bottom of the rail, above Hub, opening a profile-style card (`DropdownMenuContent kind="card"`: `ProfileCardBanner` with `tone`, `ProfileCardHeader` holding the picture with its pencil, `ProfileCardName`, then `ProfileCardGroup`s: its actions, then every Space, the open one checked, ending in New Space). Tasks, Social and Library all follow it; the person's own places stay as they are. On the phone it is `@misty-ui/mobile`'s `SpaceButton`, at the start of the one top bar | A switcher on one page, a rail of Spaces, an All Spaces row |
| Who is in a voice channel, on its row in the sidebar | `VoiceFaces` at the row's end (up to three xs faces overlapping, then "+N"; `speaking` rings a face in the done tone) | People listed under the channel's row, a colored chip |
| Before joining a voice channel | `CallLobby` (`faces` a `LobbyFaces` at `xl`, `title`, `line` saying who is there, `controls` the microphone and camera `CallControl`s, `action` Join, `preview` a `CallTile` only while the camera is on): one centered column with the controls and Join in one row; on touch it fills a `BottomSheet` named for the channel, over the channel list. Devices live in the controls' own menus | A preview of yourself with the camera off, controls apart from Join, a lobby page on a phone before joining, rows of device pickers |
| A call in full (a voice channel's page, full screen); calls happen only in voice channels | `CallStage` of `CallTile`s (`picture`, else `face`; `speaking`, `muted`, `deafened`; a shared screen as `focus`, `fit="contain"`), then a `CallBar`: the microphone and camera as `CallControl`s (filled while off, a chevron for their devices), reactions as `CallReactions`, the rest IconButtons, ending in `CallLeave` (a phone on its side, white on red; `quiet` in the sidebar's call dock, red only under the pointer); a raised hand is `hand` (with `handPlace` while several are up) and a sent reaction `reaction` on the tile, a shared screen zooms with `zoom`; a weak connection is `weak` on its tile, a lost one `dimmed` on the stage; away from the call, `FloatingPip` | A grid of hand-made video boxes, a floating card of buttons |
| The call the person is in, at the sidebar's foot | `CallDockCard` (`title`, `line`, `state`, `onOpen`): the call's buttons in one row, quiet IconButtons for camera and screen share, `CallReactions quiet`, then `CallLeave quiet` last; the microphone and deafen stay only in the window's title bar, as `CallControl`s with their devices in a chevron | A dock of a feature's own, a hairline above it, a second microphone, a solid red Leave in the sidebar |
| Changing a picture on its face (the person's own, a Space's they may change) | `FaceEdit` over the face: the pencil shows only while the face itself is hovered, and opens the `PictureEditorDialog` (crop in the face's shape, zoom, quarter turns, and the outline), whose `onChoose` hands Choose picture to the host's own file picker; a Space's and the person's own are the menu card's `ProfileCardHeader`'s `onFaceEdit` | A Change button beside the face as the only way, a pencil on someone else's face, uploading a picked file without the editor, the system's file dialog where the host has a picker of its own |
| A face's outline, its avatar decoration | `Avatar` `outline` (the `#rrggbb` the person chose, a ring inside the face's edge); with none, a Space's picture wears `edge` | A border class, a ring drawn around the face from outside |
| An agent's face, wherever a person's would be (a chat's bar, its welcome, a message, a list) | `AgentFace` at the `Avatar` size a person's face takes there, looking as a person's does: its engine's own logo (`mark`, bare), or the avatar its maker chose (an emoji, a `picture`), and its initials on its own pastel (`tone`) only where its engine has no logo. Humans and agents read alike: no "agent" tag, no group of their own in a list | A stand-in glyph for a face, a square tile, a badge that sets agents apart |
| How many messages wait on a row (unread, mentions, join requests, invitations) | `CountMark` at the row's end: a quiet grey tag; on an icon or picture, `IndicatorDot` with `count` | An amber or red count, a bright bubble, plain number text |
| A state on a row or picture (an agent working, waiting on the person, holding new results) | `StateMark` at the row's end (`working` four grey dots with a light running round them, `waiting` amber, `results` green); on a picture, `IndicatorDot` with `state`. A row over several things shows the most pressing state | A number standing for a state, a count turned amber |
| Nothing here yet / failed | `EmptyState`, `ErrorState` | A custom centered block, starter or template cards |
| Anything loading: rows, cards, settings, a chat's messages, a thread, a document or file preview, a diff, an item's details, or a tool getting ready (an editor, the terminal, a webview, an app) | `PaneLoading`, one spinner in the pane's middle; `inline` for one part of a loaded page, `row` for a setting's native check; `error` and `onRetry` for its failed and stalled states | A skeleton, placeholder rows or blocks, "Loading…" or "Setting up…" text |
| Work in progress | `Spinner` or `Progress` where the work happens | A spinner in a button |
| A documentation site (guides, design system) | `DocsLayout` in three panels, as Vercel's: `DocsHeader` (Misty's mark back to the site's `home`, the docs' name, the docs switcher), the docs' `DocsNavGroup`s (sections that fold) of `NavRow tone="page"`, the article (`DocsTitle`, `DocsHeading`s), `DocsToc` ("On this page"), then `DocsPageMeta`, the `DocsPager` cards and `DocsFeedback` after the article; `DocsSearch` in the header's `search`; only for a docs site | The app's page layouts, a hand-built sidebar and rail |
| What a docs page is written with | `DocsCallout` (note, tip, warning, danger), `DocsSteps` of `DocsStep`s for work done in order, `DocsCodeTabs` for one command in a few forms and `DocsTabs`/`DocsTab` for content that differs by system (a `group` keeps the reader's pick across the site), `DocsCards` of `DocsCard`s (a verb-led title, a line, its `points`; no icon unless its subject has one), `DocsFileTree`, `DocsPropsTable`; tables in prose are `ProseTable`s | Blockquotes standing in for notes, a numbered list for steps, bold text as a heading, a raw HTML table |
| A page's frame: toolbar rows, a rail or sidebar, side panels, the work between | `FramedPage` (`toolbar` rows across the page, the work's own `header`, `start` and `end` columns in design px with an optional `header` each, `autoSaveId`, `footer`) | A page that lays out its own fills, lines and columns; percent widths; a fixed-width side column |
| One toolbar row, or the header of the work or a column | `FramedBar` (`size` main, or tools for a tool page's second row, `start`, its actions as children); every channel's, text, voice or agent, is `ChannelHeader`, built on it | A hand-made bar with its own height, padding or hairline |
| A few named levels, weakest to strongest (a model's reasoning effort) | `LevelSlider` with a `LevelName` over it, in a popup: a drop on a spring that snaps onto each level, its fill livelier the higher it goes | A plain `Slider` with dots, a menu of levels, a segmented control |
| A chat's bar, the same in every channel | `ChannelHeader` with one set of `actions`, in one order: Threads, Notifications, Pinned, Members, then Search messages at the end. A Build thread, which the sidebar already places, shows its name, a ⋯ right after it (`menu`: Open in editor, Show in folder, Rename, Archive, Delete), and Overview and Toolkit (the wrench) as icons at the end. A Bot's chat has the same bar: Rename and Delete in the ⋯, and Screen and Settings as the icons. What opens a panel is always an icon in sight, never only a row of the ⋯. Members lists who can read the channel | A bar of a channel kind's own, a different order per kind, Overview or Toolkit in a text or voice channel |
| A side view beside a channel (members, a thread, search, pinned, a profile) | One FramedPage `end` column whose `id` is the open view, so each keeps its own width, under the chat's bar (`ChannelHeader` in the page's `toolbar`, across the whole page); a closable panel with its own header is a `SidePanel` as the column's content | A fixed-width div with a border beside the chat |
| What an agent is doing, where it works and what it made (an agent chat's Overview) | `ActivityPanel`, docked as Claude Code's session panel: the chat's FramedPage `end` column of its own (`id` "activity", `narrow="cover"`), sized by its seam and remembered, opened and closed by Overview in the chat's bar beside Toolkit, with no bar of its own; one docked thing at a time with the side panel, which it puts away and which puts it away; `ActivitySection`s one under another, each a muted title (no glyph, a muted subject or one control at its end) parted from the next by a hairline at the rows' text, holding `ActivityRow`s (a muted glyph, the label in the text color, the value muted at the end, a `Switch` or IconButton as `end`, a waiting-tone `action` such as Sign in): Environment (the working folder, the folders it can reach and Add, the branch and its changes), Session (the engine's mark and model; Memory; tokens, cost, cache hits, effort, helpers working, the plan's usage with Refresh), Context (a `ContextUsage`: "24% used", the tokens over the window, the bar of its parts and one line per part, then Compaction), then the agent's Tasks while it has them, the outputs (each with its ⋯: Open, Add to artifacts, Show in folder), the changes, and Turns folded; the person can show, hide and reorder the sections; never closed by Escape or a press outside; a row that leads to a pane opens that pane in its place | A floating popup or glance card, a bar with a title over it, a `SidePanel`, a tab of the side panel, a page of its own, a profile panel, `RowGroupSection`s of `ListRow`s, a `Meter` under the context row |
| An agent chat's side panel: its panes (Changes, Browser, Files, Terminal, Simulator where this computer has one, Background tasks) | The chat's FramedPage `end` column (`narrow="cover"`, `expanded` while widened), sized by its seam and remembered, holding a `TabStrip` of the open panes (each closable, `after` a `+` `MenuTrigger` listing the panes with their glyphs and shortcuts, an open one brought forward; `end` Widen while a pane is open, then Toolkit, which puts the panel away) over the open pane, level with the chat's bar so the window has one top row; with no pane open, the `Toolkit` listing them. Opening Overview puts the panes away (they come back as they were when a pane is opened again). Memory is never one of them: it opens from Overview, as the agent's Memory `Dialog` (`size="xl"`: its notes as `ListRow`s under a label, a `Separator`, then the open note with Edit and Delete over a `page` `Surface`) | `SidePanel floating` over the chat, a second tab row, a vertical strip of tool buttons beside the chat or the panel |
| A page's top band | `PageHeader` (pages), `ViewHeader` (views of a Space) | A hand-made header |
| A browsable collection | `CollectionPage`, `PageHeader`, `CollectionSearch`, `CollectionViewToggle`, `CollectionSortMenu`, `CollectionFilterMenu`, `CollectionItems` | Custom bars |
| An item's Finder tags (a task's labels) | `TagDots` after its name (`CollectionItem` and `ColumnBrowserRow` `marks`, a task's `labels`); one tag's color in a menu is `TagDot`, named by `tagToneName` | Colored chips, a list of tag names in the row |
| What an agent changed, in its chat's Changes pane | One `DiffFileHeader` per changed file with `onToggle` (its fold chevron, path, `ToolLines`, Open in Files and its ⋯ as `actions`), its `DiffView` (`header={false}`) under it while open; Revert as a hunk action only in a folder the person gave the agent, asking first | A `DiffFileList` beside the diffs, branches, commits or merges |
| Changed files to pick one from, each file's changes | `DiffFileList` of the changed files (each path with its `ToolLines`, the open one `selected`, `renderFile` for a row of the caller's own), then a `DiffView` per file (`@pierre/diffs` themed to Misty): unified, side by side once the pane has room, from the file before and after or a patch, each hunk ending in its `hunkActions` (Revert); a short diff inside a chat's step is `CodeDiff` | A diff of a feature's own, colored chips on the files |
| A file's path whose folders open | `PathLine` with `onSelect` on each folder's segment | A row of buttons, a breadcrumb bar (only Files has one, its `PathField`) |
| The path bar of Files, and only there | `PathField` in the page's `FramedBar`, `framed` beside a framed `SearchField` (`segments` with `onSelect`; `value` and `onSubmit` let the person type a path, `editRequest` starts that from a shortcut) | A `PathField` on any other page, a hand-made breadcrumb box, a `PathLine` in a bordered div |
| Finder's column view (Files) | `ColumnBrowser` (`columns` of `rows`, `selected`, `onSelect`, `onOpen`, `menu`, `preview` as the last column), one of `CollectionViewToggle`'s `views` | Side-by-side lists, a tree squeezed into columns |
| Moving items by dragging them (files into folders) | `drag` on `CollectionItems` (items marked `dropTarget`) or `ColumnBrowser`: pointer dragging, ⌥ copies, the dragged items dim, a drag resting on a folder opens it (`onDwell`) and carries on into it, another collection or a tab (`carries`); places outside the collection that take the items (a sidebar's folders, the open folder's pane) are `useCollectionDropPlaces`; once the drag leaves the window, `onLeave` hands the items to the system's own drag, the one time the native drag loop is used | HTML5 `draggable`, the native drag loop inside the window |
| Where pictures were taken | `PhotoMap` (`points` with their coordinates, the host's `styles` for each theme, `onSelect` with the ids under the chosen pin or group), beside the same pictures in a grid | A map widget of a feature's own, colored or shadowed pins |
| Files in a list or as icons (a picker of a Project's artifacts) | `CollectionItems` with `listIcons="inline"`, its columns sized by dragging their seams (kept with `remember`); as icons, `view="grid"` `gridLayout="icons"`, sized by `zoom` 0 to 2, items under a heading by each item's `group` (in the order given, with `ordered`); details beside them are `PropertyList layout="info"` | Preview cards for files, a hand-made tile grid or details table |
| The top of a chat's history | `ChannelWelcome`, always centered: a channel's icon, or an agent's face as `mark`, its title, one line, and a few buttons as `actions` (Wave while nothing has been said) | A hand-made avatar and heading, a welcome set at the start |
| Messages that arrived below while the person reads further up | `NewMessagesLine` (`count`, `onPress`) in the `ComposerDock`, after `TypingLine`: a small centered pill at the foot, "3 new messages" as a solid secondary button with no outline, shown only while scrolled up, gone once the newest message is in view; pressing it scrolls down | A line across the chat, a count badge, an amber mark |
| A channel's messages (Space chat) | `ChannelMessage` with `ChannelMessageText`, `ChannelReply` over a reply, `ChannelReactions` of `ReactionChip`s, `ThreadRepliesButton`; days and unread with `ChannelDivider`. Every sender stands at the left; in a chat with an agent, the reader's own messages stand at the right (`side="end"`) | Hand-built message rows |
| A message in a chat with an agent | `AgentTurn`: the agent's work with no face or name over it, since the chat's header says whose it is, or a person's words on a quiet card (`variant="prompt"`, `outgoing` for the reader's own; another person's prompt keeps their face and name). At rest it shows nothing else | The agent's name or logo on its replies, a time in the header, tools or a time that show at rest, a second layout for one kind of sender |
| A message's own tools, in any chat (a person's or an agent's) | `MessageTools` in the `tools` of a `ChannelMessage` or an `AgentTurn` (a few quick buttons, then ⋯ with every tool when there are more), which put them in their `MessageBar`, seen only while the message is in use, and `MessageToolRows` in its right-click `ContextMenuContent`, in the one fixed order: React, Reply, Edit, Create thread, Pin, Copy, Ask again, a reply's own (Good, Bad, Scroll to its start), Delete last. A new kind of message is laid out in a `MessageFrame` with a `MessageBar` | A bar of a chat's own, a way to keep the bar shown, hover classes written by hand, a different set or order for agents, buttons that only show for one kind of sender, Try again in the bar when the failure already offers it |
| An agent's turn in a chat | What it wrote, in full, between its runs of steps; each run of two or more behind its own quiet `TurnFold` line saying what it did, naming the one thing of a kind and counting several ("Read 3 files, edited cart.ts, ran npm test, 1 failed"), a step on its own as a plain line with no fold or table; the run being worked on shows its latest five steps until the turn ends; it opens to its `ToolList` table, a `ToolRow` per step with a column each for its kind's glyph, what it did (muted), then exactly what it acted on (the file from the project's folder, the command, the search, the site), or a command by the description the engine gave it; a failed step as the same plain line, its verb saying so ("Failed editing cart.ts", how often it was tried at its end) with why under it; the turn's thinking is the first of those rows and shows the thought itself; each opens to its `ToolBody`, set in to its words, with the pictures its steps took as `TurnPictures` after the table; the agent's task list, whichever engine or Misty keeps it, as one `TurnTasks` card (while it runs, or after if unfinished); then, last, one `TurnStatus` line, led by the running step's own glyph, naming the running step and how long it has run (which shows no row of its own until it ends) and opening to its live output; once the turn has ended nothing in it moves, and a step it never finished shows as failed; a question or approval as a `QuestionPanel` card, the primary action first | A step that names only its kind ("Read a file", "Used a tool") when the engine said which, several steps merged into one row, a spinner or dot before the status line's words, thinking as a line of its own beside a run's fold, a finished run left open by default, a failed step in a red card or worded as if it worked ("Edited"), a running step shown both as a row and in the status line, a moving highlight on a turn that has ended, a task list squeezed into one line by the composer |
| Picking an emoji | `EmojiPicker`, handed the caller's emoji (`sections`, `search`) | A grid of styled buttons in a popover |
| An emoji shown anywhere (a reaction, a message, a status) | `Emoji` for one, `EmojiText` for text with emoji among its words: the bundled Twemoji set, the same on macOS, Windows and Linux | The emoji as plain text, left to each system's font |
| A chat's composer | `MessageComposer variant="dock"` in a `ComposerDock` after the chat's scroller (`composerScrollClass`): a card floating at the chat's foot over the messages, which scroll on under it with no band above it and nothing showing beside or under it, set in from the pane's sides and bottom, one step brighter with a hairline edge. In an agent's chat the bar holds + and the mode as an icon at its start, then one `ModelPicker` (an item with `place: "end"`), the `ContextRing` (always there with no number, and pressed it opens the usage), voice and a round send at its end; the computer, folder and branch are its `path`, one quiet line under the card, and `ComposerDock column` lines it up with the messages | The agent, effort, speed, device or branch as buttons in the bar, the agent's name in the placeholder, a foot flush across the pane under a hairline, a hand-made box, a shadow |
| A file waiting to go with a message | `ComposerAttachment` in the composer's `context` | A hand-made chip |
| Panes the person resizes inside the work (a call's stage over its chat) | `SplitPanes` of `SplitPane`s with a `SplitHandle` between; a page's own columns are FramedPage's | react-resizable-panels directly |
| Reviewing agent edits in place inside an open file | `EditorKeepUndoBar` above the code editor (`Undo all` left, `Keep all` right) paired with `@codemirror/merge` | Hand-built accept/reject strips or inline colors |
| Search, Misty's one launcher (⌘T, the tab strip's +; no ⌘K) | `CommandPalette` holding `CommandPaletteInput`, then the `CommandPaletteList`: nothing but the list while nothing is typed. Typed into, the list and a preview of the highlighted result share a `CommandPaletteSplit` (the preview a `CommandPalettePreviewHeader`, a `CommandPalettePreviewQuote` and a `PropertyList layout="info"`), and a `CommandPaletteFoot` names the keys (↵ open, ⌘↵ new tab, ⌥↵ then an arrow to split that side, ⇥ the result's actions, listed in the same list until Escape); a preview only displays, never edits, and fills the panel: the result itself in a `CommandPalettePreviewMedia` (a page's picture, an image, a PDF, a video), else its title, words and facts, with no subtext | cmdk directly, a second launcher |
| A subject's icon | `spaceIcons` (`home`, a house, is a Space's Home page's own), `appIcons`, `chatToolIcons` (an agent chat's Overview and panes), `deviceIcons` (a computer), `AppLogoImage` (an app's own icon), `Mark` (an engine or a brand), `MistyMark`, and `MistyIcon` (the app icon, only on the phone's first page) | A stand-in Lucide glyph or an emoji |

## Rules

### Layout

- The interface is quiet and mostly neutral and looks finished. The window is one sheet in its own color
  (Misty's sidebar, the title bar) around one inset panel; every page in the panel is a `FramedPage`. Its
  toolbar rows run across the top, a hairline under each; its side columns (a rail, a sidebar, a side panel,
  a preview) stand beside the content, parted from it by a hairline seam the person drags to resize, all on
  the panel's own color. Generous spacing, nothing floating over the work.
  Every bar in the frame is a `FramedBar`: `--ui-header` high (42px on desktop, 54 on the base scale, where a tool
  page's second row is 45), one gutter (`--ui-header-inset`, 13.2px on desktop, for header rows alone; what stands in one adds no side padding of its own, and only a
  sidebar's header lines up with its rows instead), its hairline drawn by the frame, so the work's header and
  a column's header meet in one line. Columns are sized in design px, kept for the device, never narrower than their least width; the work keeps at least
  `workMinWidth`, and when the window can't hold both the end column folds away before the start column. A
  start column that is the page's only navigation (Settings' sections) is `keep`: it never
  folds away, it holds its least width and the work gives way. A seam brightens under the pointer and while
  dragged; a double-click puts the column back to its width.
- Hairlines meet. A line that parts two things runs edge to edge and joins the lines it reaches, with no gap
  at either end: a list's header hairline runs to both sides of its pane, and a column's seam runs the
  header's whole height, from the bar's hairline above to the header's below, and while the list is hovered
  it carries on down through every row, unbroken, to the last. Space between a line and the
  content comes from inside the component (a list's edge gutters, a row's own inset), never from padding
  around it, so a list or table sits flush in its pane.
- Never a row of category chips or section buttons over a list or a page. A list's groups stack, one under
  another, under their headings; a page's sections are headed groups down the page, which scrolls.
- A row branches under another in a rail or sidebar only when it opens a page of its own (a subpage).
  A section of the open page is never a row of its own: one row for the page, and the page scrolls.
- Nothing wraps into ragged rows or spills past its edge. Every bar declares what gives way first: labels turn
  into icons, then the longest name shortens, then items move into a ⋯ menu. No horizontal page scrolling.
- Labels never get cut off. When tiles or buttons are too narrow for their labels, the grid drops a column
  first.
- On a wide page, panels pair up; one panel never stretches alone across the whole width. A list or grid keeps
  a readable width or shares the row with a companion panel.
- Pages have no title bar: the sidebar names the page. A page's top bar holds its controls, in the
  `FramedPage`'s toolbar rows (a tool page may have two), on the frame's color with a
  hairline under each.
- A page's create action (New, Create notebook, New task) is its primary button, filled: white in the dark
  theme, black in the light one. Never quiet or a soft fill, also when it opens a menu
  (`MenuTrigger variant="primary"`) or is only a plus in a bar of tools. It lives where the things it makes are listed, not inside one of them.
- A bar's controls stand bare, never some boxed and some not. Grid and list are two bare icons, the open one
  pressed (`CollectionViewToggle`); the order is one sort icon (`CollectionSortMenu`: what it sorts by, then which
  way it runs in plain words, A to Z, Z to A, Newest first, for every order that has a direction) and filtering one filter
  icon (`CollectionFilterMenu`), never a spelled-out "Most recent". Groups of controls sit a step apart
  (`ToolbarDivider`), never split by a line.
- Two heights make a row. What is pressed (a button, tab, field, navigation row) is `--ui-control-size` (30px), and
  so is a heading (`--ui-heading-height`). What only says something (`Badge`, `CountMark`, `Kbd`, `StateMark`) is
  `--ui-tag-size` (20px). A control inside a row takes the nested 24px. Only a mark on an icon's corner is smaller.
- Controls in one row share one height. A container decides its controls' geometry: a bar gives every control
  the same height and inner padding, and a feature never passes size, height, width or padding classes to a
  shared button. Put inline actions in `RowTools` (`reveal` "hover" or "cover"). Nested actions in tabs,
  rows and search fields use `--ui-control-inset-small` (3px) as the base padding. This gives
  them a 24px target inside a 30px control. ListRow’s `trailing` and TreeRow’s `end` apply this automatically.
  Standalone controls and actions inside menus keep the regular 6px inset.
- A site's navbar keeps one width, the site's content width, and never resizes, shrinks or animates as the
  page scrolls: its padding lines up with the page below it at every scroll position.
- The window keeps a `BottomBar` along its bottom, never floating over content.
- The window's bottom bar is a `CustomizableBar`:
  the person drags items into their order (or moves one with ⌥⇧ and an arrow), and a right-click on the bar
  shows or hides each item and resets the bar. It keeps its arrangement for the device.
- An agent's chat is a channel's chat with more: the same message list, `MessageTools`, composer, bar and
  layout, plus its Overview and its side panel; a text or voice channel has neither. **There is never a vertical strip of tool
  buttons**, at the chat's edge or anywhere else. Toolkit opens and closes the side panel. A pane is opened from the
  `Toolkit`'s list, the strip's `+`, its shortcut or a row of Overview. Overview is no popup, and only Overview
  again closes it. An agent has no profile, and its face elsewhere opens its chat. The chat
  keeps its least width; when it can't, the docked column covers it until the window widens, and Widen lets
  the side panel take the chat's place on purpose.
- When one panel opens, animates or stacks over another popup, the others are never dimmed. The scrim is only
  behind a dialog, sheet or workspace overlay.

### Rows and lists

- Rows that belong together sit on one faint fill (`RowGroup`): `--ui-group-radius` corners (10.4px on
  desktop), one spacing step in, half a step between rows, groups five steps (22px) apart under a muted label. A faint border around the group, no line between rows, and no second card around a
  section; lines are only the page's frame. A group's label starts on the same line as the page's title.
- In a group, a row's label is the text color at the control size, its line muted at the meta size. Bright
  and medium is for a name that leads its row (a person), not every label.
- Long text (names, models, paths) shortens with a fade-out edge (`OverflowFadeText`), never an
  ellipsis. In a sidebar the name glides to its end and back while its row is under the pointer.
- A row's end holds one mark. A number only ever counts messages to read (`CountMark`, a quiet grey tag,
  never amber or red); a dot only ever shows a state (`StateMark`: four small dots with a light running round them while an agent works,
  an amber dot while something waits on the person, green while results wait, never a spinner). A row over several
  things (a thread over its conversations) shows the most pressing state. Otherwise the time. Marks at rows' ends
  share one center down a list: a state's box and a one-digit count are both `--ui-tag-size`, and a longer count grows
  toward the row's start, so a column of dots and counts never wobbles.
- A row's actions are one ⋯ at its right end on hover, opening the same menu as right-click. An item's actions
  live in one place, its action bar or its ⋯ menu, never as a stray icon beside it.
- No middle dot between facts ("Sam made Harbor · just now", "3 replies · Ana"). A time or state takes its own
  place at the row's end; otherwise say it in plain words ("3 replies from Ana"), split it into a label and a
  description, or use a comma. Never another separator glyph.
- No loose status words ("Saved", "Done") in a row. Changes save themselves, and a failure shows next to what
  failed.
- A control that doesn't apply where it is isn't shown. In a toolbar, a tool that applies here but can't run
  right now (Cut with nothing picked, Redo with nothing to redo) stays in its place, disabled, so the bar never
  shifts as the selection changes. Menus and rows still leave out what doesn't apply.

### Buttons

- Four roles and three sizes: primary (at most one per surface), secondary (a soft fill, never an outlined
  box), quiet, and danger (only where something is deleted), as `sm`, `md` and `lg`, with `lg` only in dialogs and
  empty states. On desktop all three are 30px high; on the base scale they are 27, 36 and 40.5px.
- A button is as wide as its label. Where its column would stretch it, it stops at `--ui-button-max`
  (`desktop/styles/desktop.css`): three fifths of what holds it, between 40 and 52 steps (176 and 229px). A longer label
  still shows in full. On touch the limit is 420px.
  Never set a button's width in a feature. A page's or a form's buttons go in a `ButtonStack`, in the middle and
  sharing one width. `fill` lifts the limit, only for a button that stands as a row or a tile: a list's or popup
  menu's row, a launcher's tile, a value in a property list. `MenuTrigger` fills on its own.
- Every framed control (fields, search boxes, selects, filled segmented controls, sliders, progress) stops at
  `--ui-field-max`, 80 steps (352px), applied in one place, `desktop/styles/formWidths.css`. On touch the limit is 420px.
  A `Textarea` keeps the full width. `wide` on a `Field` or a `SearchField` lifts the limit, only for a title over
  its description or a search over a pane's list.
- One form, one width: a `StepPage` and `DialogContent size="form"` are a column of `--ui-form-max`, 64 steps
  (282px), that the fields, buttons and dividers all fill, so their edges line up. `StepPage wide` is for a step
  that lists things. A dialog of short fields takes `size="sm"`, which they fill; from `lg` up fields stop at their
  limit.
- Buttons keep the system's shape: no `rounded-full` or circular icon buttons, except inside the phone's `TabBar` pill and the composer's round send.
- A button that submits or commits something (Continue, Save, Create, Send, Sign in, Install, Get,
  Delete, a dialog's or a form's action) is its words alone: no `icon`, no `iconEnd` and no glyph
  among its children, before or after the label. Icons stay on buttons that move around the app or
  show something (a toolbar's tools, a status bar's items, a menu's trigger).
- Focus never draws a ring, an outline or a glow, on anything: a focused control shows its hover wash, a
  field its edge. `desktop/styles/focus.css` takes the browser's own away, and `tests/noFocusRing.contract.test.ts`
  fails on any focus ring added back.
- Getting something (Get, Install, Make agent, Update) is the filled primary look, white in the
  dark theme and black in the light one: `variant="get"` on shelf items, `variant="get-filled"` as the one action
  of an item's details. Buttons are never blue.
- A button never shows loading: while its work runs it is just disabled, and progress shows where the work
  happens (the row, item or content it changes). 
- A button whose label changes with its state (Invite, then Sent) keeps one width: `widthOf` lists every
  label it shows, so it never jumps and a column of them stays even. Keep state words short.

### Popups and menus

- A popover is 64 steps wide at sm, 72 at md (the default), 80 at lg and 96 at xl (`trigger` matches a
  combobox's field). The popup look is locked: never override it.
- A menu, list or select popup is as tall as its rows and scrolls only once it reaches the window's edge.
  It has no height cap of its own: a scrollbar is the last resort. A menu that would still scroll is too
  long; shorten it, or move its long list into a `SearchablePicker`.
- No popup is ever cut off. Each stays 8px inside the window, never wider or taller than the room it has, and
  scrolls inside. A list of suggestions over a field is a `SuggestionPopup`, which leaves the panel it is in;
  never an `absolute` list the panel can clip. Over an agent's composer it goes in `suggestions` with `composer`:
  above the whole box, as wide as it and with its fill and corners. A sentence in a popup is `PopoverText` or `Text wrap`.
- A popover is one of three kinds and takes no `className`: a `panel` (`--ui-popup-inset` on every side, one padding for all of them, with none added inside; `PopoverHeader` with its title
  and close button, `PopoverText`, `PopoverBody`, then `PopoverActions` at the bottom right, quiet buttons before
  the action), a `list` of menu-like rows, or `flush`, for a picker whose search is its top row
  (`PickerSearch`, `PickerList`, or `Command`). A list of actions is a `DropdownMenu`.
- A menu's rows sit flat on the popup, one layer: groups of rows are parted by a `MenuSeparator`'s hairline,
  never set on fills or boxes of their own. Grouped fills are the profile card's alone, where a banner and a
  face head them.
- A popup's list (a menu, a picker, a searchable list) has no subheadings or subtext over its groups ("In your
  dock", "More Spaces"): the order says which rows go together, and a `MenuSeparator` parts them where it must.
- A menu row (dropdowns and right-click) has an icon (`--ui-icon-compact`) only when the icon tells it apart. A list of like
  things (models, efforts, folders, agents, chats, columns) is text alone, never one icon repeated down the
  list; a choice of a few different things (Build and Plan, sort orders) keeps its own icons. A choice shows no
  shortcut. The selection is a radio bullet. `MenuRadioGroup` drops icons that don't differ.
- Two chevrons, never drawn by hand. Anything that opens a menu is a `MenuTrigger` (a field that picks a value is
  `Select`), ending in `MenuChevron`: down, muted, turning over while open. Anything that shows or hides what is
  under it (a heading's group, a question's answer, more of a list, a tree's folder) wears `FoldChevron`:
  right while closed, down while open. A fold's heading brightens under the pointer with no wash behind it.
  In a sidebar it stands right after the name it folds, never at the row's far end, which is kept for the row's
  tools: `NavGroupHeading collapsible` for a heading, `NavRowFold` for a row that opens something itself.
- A dialog that holds a page (a viewer, a file browser, a collection) is one sheet: `DialogContent`
  `tone="page"` (always so at `size="media"`), in the page's own color with no inset, its
  `DialogHeader` a `--ui-header` bar with a hairline under it and the close button in it, and the page flush
  under that. Never a card-colored frame padded around a darker page, and never `p-0` or a color
  passed to a dialog to fake it. A form or a question stays a `card` dialog, set in from its edges.
- Deleting always asks first in a small dialog: what goes, then Cancel (quiet) and Delete (danger).
- Tooltips are Misty's own (`Tooltip`), shown after 700ms, with the shortcut when shortcut hints are on, never the system
  title.
- Notices stack at the bottom right, carry at most one action and leave on their own. Errors in a form show
  next to the field.

### Icons and logos

- An icon is its subject's, the same one everywhere that subject shows: a row, an option, a tab, a tile and the
  sidebar all wear the icon the thing already has, never a stand-in (a house for a Space, a keyboard on every
  shortcut category, a generic fallback for a page). Look it up first: `spaceIcons` and `appIcons`
  (`desktop/src/icons/appIcons.ts`), `AppLogoImage` (`AppLogos.tsx`), `Mark`, `MistyMark`. A subject with
  no icon yet gets one added there, not chosen at the call site. When nothing tells the items apart, they go
  text alone. Never one icon repeated down a list, and never emoji in place of an icon.
- Icons, logos and engine marks stand bare, never inside a box: no fill, border, well, card or rounded tile
  behind them, anywhere (over a heading, in a row, on an empty state, beside a title). Only an avatar has a
  shape of its own, with one exception: an app's logo is its maker's own icon, already on its own tile
  (`AppLogoImage`). A container around an icon exists only where the person explicitly asked for that one;
  never add one by taste, and a component never offers one as a look. The one asked for: a side column's quiet note's icon in
  `EmptyState`'s round well.
- Every third-party logo is the brand's official artwork in its own colors: a single-color mark follows the
  theme (black on light, white on dark), and one with no artwork shows its initial. A colored logo that would
  disappear on one theme uses the brand's own variant; only when none exists does it sit on a small plate.
- Never the sparkles star, in any form: it reads as AI filler. An icon shows what the thing is.

### Copy

- Say what the thing is, plainly, in sentence case. No explanatory captions or reassurance labels the UI
  already makes obvious, and no subtext under titles, buttons or forms, except settings rows.
- Never "Loading…" or "Setting up…" text. A tool getting ready (an editor, the terminal, a webview, an app, an
  engine) shows `PaneLoading`'s spinner until it is; a tool's lazily loaded code is a `lazyTool` inside
  `ToolSuspense`, which shows the same spinner. A failed load shows an error, never the empty state, and a
  stalled one says so with Try again. Data loads the same way: see "Waiting for data" below.
- An *agent* does the work. Claude Code, Codex, Grok, Antigravity and Gemini CLI are *engines*: an agent runs
  on one. A *Bot* is an agent that lives on one computer its owner picked, with one chat that never ends and its own
  schedules. Copy never calls an engine
  an agent.

### Waiting for data

One loader for everything: `PaneLoading`, one spinner in the middle of the pane. There are no skeletons,
placeholder rows or shimmering blocks anywhere, whatever the content's shape: the sidebar's lists, settings
sections, the member list, search results, an agent's Memory, a chat's messages, a document,
a diff, an item's details, and a tool getting ready (an editor's code, a terminal's shell, a webview, an app,
a live room, a native check).

- Nothing shows for the first 300ms, so a quick load shows nothing at all. `PaneLoading` builds this in.
- One loader per pane, never a spinner beside another. A part of a loaded page that still waits takes
  `PaneLoading inline`, sized to that part; a setting whose value waits on a native check takes `row`.
- First load only. Once something has been shown, a refresh happens behind it (Misty's `useCachedResource`).
- A failed or stalled load gives way to `ErrorState` with Try again (`error`, `onRetry`); it never stays up
  forever.

### Specific surfaces

- An empty state is centered in its pane: a title and one button (`EmptyState`), never subtext under the title (its `line` stays hidden unless `explain` is set). The button is there only where the page has no other way to make the thing; there are no starter or template cards. The page's top
  bar doesn't repeat that button while it shows. A side column's quiet note (a preview with nothing picked)
  is an `icon` in a round well over one muted line, with no title.
- Section headings in a frame column (a tool page's sidebar: Spaces, Quick Access, Tags) are bright and
  semibold (`SectionHeading strong`), leading their rows; elsewhere they stay muted.
- A person's face at the head of what is about them (the profile card, a person's profile column) is
  centered over their name, never set at the start; every welcome (a channel's, an agent chat's) is centered the same way.
- The person's face stands at the foot of the rail, under Settings, and opens their profile card. Their microphone and
  sound stand in the window's title bar as two split buttons, each with its chevron opening its devices. While the
  person is in a call, a `CallDockCard` sits in a card of its own at the sidebar's foot.
- The composer floats at the chat's foot as a card, so the chat never ends in a hard box: the `dock` variant is
  set in 17.6px from the pane's sides (13.2 in a narrow window) and 12px from its bottom, on its own fill (`--color-composer`) with a
  hairline edge and `--radius-xl` corners, the same in every chat: one line of text over its bar, which never wraps, growing upward with the text.
  It sits in a `ComposerDock` after the chat's scroller (`composerScrollClass`): the messages scroll on under the
  card, with no band of the page's color above it, and the scrollbar stops above it. From the card's top edge down,
  the dock is the page's own color, so no message shows beside or under the card. What sits just above it (who is typing, an error, the context bar) goes
  in `composerDockClass`; only an agent chat's `path` line (computer, folder, branch) goes under it. The other
  folders the agent can reach are shown in its Overview. Screen capture lives in the + menu.
- Every message in a chat, a person's or an agent's, has the same tools (`MessageTools`), and they show
  only while the message is in use: hovered, reached with the keyboard, or with one of its menus open. At rest
  no message shows a tool, not even faintly. In a channel they float at its top right, with the time beside the
  name. In a chat with an agent they share one line under the message with its time, which shows with them; the
  line is always kept free, so nothing moves. A message shows its time in one place only. The tools also open
  on a right-click: people and agents read alike, and only what a tool does differs (a thread with an agent is
  a session of its own). A toggle that is on (a thumbs up given) fills its icon or checks its row,
  never a gray chip. Replies have no avatar beside them.
- A saved secret is one field the size of the empty one that says it's saved, with Replace and Remove in its ⋯
  menu.
- A shortcut is recorded in an ordinary field, one per command, cleared with its ×.
- Settings keep their sections and rows as they are, and list only what exists today.
- A Space's name is at most 64 characters and the Space switcher always shows it whole, never faded.
- The agent browser opens on a blank page and searches with the engine picked in Settings, Google at first, never
  DuckDuckGo.

### Touch

Misty's phone app is drawn with `@misty-ui/mobile`, the same components in React Native
([mobile/README.md](mobile/README.md)). `@misty-ui/desktop` also draws its own pieces for a finger, on a web page or in a
preview, under `FormFactorProvider value="touch"`. Every piece keeps its desktop drawing exactly as it was when the
form factor isn't touch.

These rules hold for both:

- Every touch surface comes from the shared touch pieces; a feature never adds its own gesture handler.
- Navigation is a stack with swipe-back; nothing on the phone is a column beside the work.
- An iPad's window that is at least 800 wide shows the tabs in a column at the start (320, or 360 from 1100) and the
  open page beside it. What the list opens takes the place of what was open; what a page opens slides over that page.
  The row of the open page keeps its fill (`active`). The first page there has no Back; a board or calendar has the
  whole window until something is opened, and that page has Close. Calls take the whole window. Narrower
  windows are the phone's.
- In the phone app, a page asks `@misty-ui/mobile`'s `usePaneWidth()` how wide it is, never the window. Reading (a conversation, a task, an issue) stays
  within `readingWidth`, 768; settings and forms within `formWidth`, 672; a sheet within 560; a notice within 480.
- The phone is where a person steers their agents, not the whole desktop again. Its tabs are Build (with the Bots), Inbox, Social, Search and Profile, in
  that order. They stand in one glass bar that floats over the page, its glyphs bare and the last one the person's own picture. Tasks, the Library, Calendar
  and Automations have no tab: a link, a notification or the search opens them.
- What a tab makes is a `+` at the end of its top bar. Social's bar starts with the `SpaceButton`; Build, the Inbox and Profile are the same in every Space.
- Menus are action sheets, dialogs are sheets, hover doesn't exist.
- A button is at most 420 wide, at every size. On an iPad, the buttons at the foot of a page or sheet stay together in the
  middle, and a step's heading and fields share their width.
- Motion is springs from the shared presets, on the compositor.
- Haptics mark detents, thresholds and confirmations only.

What each `@misty-ui/desktop` piece becomes on touch:

| On a computer | On touch |
| --- | --- |
| `Dialog`, `AlertDialog` (and so `ConfirmDeleteDialog`, `RenameItemDialog`), `Popover` | A `BottomSheet`: a `card` dialog as tall as it holds, a `page` dialog the whole screen, a `flush` popover half the screen and dragged to full; its footer's buttons stacked across its width, the action last. An alert dialog only closes by its buttons |
| `Sheet`, `WorkspaceOverlay` | A `BottomSheet` the screen's full height on the page's color, the content's own top bar heading it |
| `CommandPalette` | Fills its page or its full-height sheet; `CommandPaletteSplit` leaves out the preview and the list takes the width |
| `DropdownMenu` and its `MenuTrigger` | An `ActionSheet` of the same rows; a `MenuSubmenu` is a page inside it with a back row; shortcuts aren't shown |
| `ContextMenu`, `RowActions` | A long press lifts what was held (with a haptic) and opens the same rows as an `ActionSheet`; there is no ⋯ to see, but one stays for a screen reader and a keyboard, unseen, and the context menu key or Shift+F10 opens the sheet |
| `Tooltip` | Nothing: the control alone |
| `Select`, `OptionSelect` | A sheet of the choices, the picked one checked, as tall as they are; past eight choices it rests at 60% of the screen, dragged to full, with a `PickerSearch` on top. A list long enough to search is still better as a `SearchablePicker` |
| `notify` | The same notice across the screen's width, above the tab bar, or the keyboard while it is up |
| `RowTools` (`hover`, `cover`) | In the trailing side of the row's `SwipeRow`, or in view at its end when no SwipeRow holds the row. A SwipeRow's actions stay in reading order after the row for a screen reader and a keyboard, and focusing one slides its side open |
| `FramedPage` | Its toolbar rows and header over the work; its start column is the page before in the stack, its end column a sheet (`touch: "sheet"`, half the screen), a pushed page (`"push"`) or left out (`"hide"`); no seams |
| `FramedBar` | The start keeps room for Back and the start of a title; the actions scroll sideways when they don't fit. A search field takes a `tools` row of its own under the bar |
| `ChannelHeader` | The chat's bar on its page of the stack, led by Back while there is a page under it; its icons keep their order, which is set on a computer |
| `ComposerDock` | Rides the keyboard by a spring and keeps the newest message in view as the keyboard comes and goes |
| `Button`, `IconButton`, `Checkbox`, `Switch`, a `Select`'s field | Drawn as before, but each takes at least the touch hit size (`data-touch-hit`) |
| `ListRow`, `NavRow`, `TreeRow`, `TaskRow`, menu rows | At least the touch row's height (`data-touch-row`) |
| `TabStrip` | Not used: the stack and the `TabBar` stand in for them |
| `AppRail` | The `TabBar` |

Its tokens, in `desktop/styles/theme.css`, all whole spacing steps rather than Apple's 44pt:

| Token | Size | For |
| --- | --- | --- |
| `--touch-hit` | 45 | The least a control answers a finger over, even where it draws smaller |
| `--touch-row` | 49.5 | A row's least height |
| `--touch-bar` | 49.5 | The `TabBar`, which floats set in from the sides, clear of the home indicator |
| `--touch-header` | 45 | A `LargeTitleHeader`'s bar and a sheet's header, under the top inset |
| `--inset-top`, `-right`, `-bottom`, `-left` | the device's | The safe area, from the phone shell (or the browser's `env(safe-area-inset-*)`) |
| `--keyboard-h` | the keyboard's | How much of the page's bottom the keyboard covers; `useKeyboardInset()` reads it in code |

The springs are `springs.snappy` (a row settling, a lift), `springs.gentle` (a page sliding in) and
`springs.sheet` (a sheet on its detents), each a stiffness, damping and mass. Gestures (`usePan`, `useEdgePan`,
`useLongPress`, one arena that hands each touch to the innermost recognizer that wants it)
write only `transform` and `opacity`, once a frame, and on release `createMover` samples the spring, with the
finger's speed, into a Web Animations track the compositor plays, so it runs the same on iOS 16. The
`--ease-spring-*` and `--duration-spring-*` tokens are the same springs as CSS `linear()` easings for a stylesheet
where the browser has them; no touch piece depends on them, and `tests/touchTokens.contract.test.ts` keeps them in
step with the physics. With reduced motion (the system's, or `data-reduce-motion` on `<html>`) everything jumps
to where it goes. `haptic()` plays through the phone shell and does nothing elsewhere; a gesture that may play one
at a threshold names it as its `prepare`, which readies the phone's haptic engine as the finger lands
(`prepareHaptic()`), so it plays the moment the threshold is passed.
`tests/TouchHit.contract.test.tsx` checks the hit sizes and `tests/noLayoutAnimation.contract.test.ts` fails on
any new animation of a layout property.

### Docs sites

A docs site (`DocsLayout`) is the one place with three panels, laid out as Vercel's docs. Its rules, so a docs
page is never tuned by eye:

- Panels: the docs' sections in a column at the start, the article (768px at most, set 45px past that column
  rather than centered) and "On this page", the contents, in a column at the end; the side columns are 243 and
  216px, then 297 and 270px from 80rem. They have no divider lines
  between them; the page's only lines are the header's bottom edge, the contents column's trail (a hairline
  with the section being read marked bright) and the fields' and cards' own edges.
- The header always leads back to the site's own home: Misty's mark and name, a slash, the docs' name, a slash,
  then the docs switcher, every name in the trail at one size and weight, each taking the control wash under
  the pointer (`DocsCrumb`, `DocsSwitcher`). A docs page is never a dead end.
- All three panels start at the same height: they share one top padding, so the search field, the article's
  eyebrow and the contents heading begin on the same line, under the header.
- The sidebar's sections fold: each is a row with its name and a FoldChevron that opens to its pages, set in a
  step on a hairline. The section holding the open page is open.
- Type: the title 40px set tight, a section's heading 24px and a part's 19px, the lead and the text 16px at an
  easy line height; headings sit 45px under what comes before them and 18px over what follows.
- Three steps of text, so a page reads at a glance: the title, headings, bold terms and links bright; the running
  text a step down, between the text color and the muted one; the eyebrow, lead and captions muted.
- Under 52rem the sections move into a sheet opened from a bar under the header that names the open page; under
  62rem the contents go. Every page with sections has its contents, component pages too.
- The previous and next pages are two cards under the end of the article that scroll with it, never over
  the text; `DocsFeedback` ("Was this page helpful?") closes the page under them. A page's title is
  followed by `DocsPageMeta`: when it changed and Edit this page on GitHub.
- A page is written from the content blocks, never improvised: an aside is a `DocsCallout`, work in order is
  `DocsSteps`, a command that differs by tool or system is `DocsCodeTabs` or `DocsTabs`. Card titles start
  with a verb that says what the reader will do ("Run your own server"), and cards wear no icons.
- The page is as wide as the site around it and has its side padding (`--docs-max`, `--docs-gutter`); things
  that stay in view sit below the site's bar (`--docs-top`).
- The docs' own sizes (the title, the headings, the hero) exist only here.

### Where stylesheets are allowed

Features have no stylesheets. The only ones are for content, not interface: code views, presented media (a
video scene) and the skins of third-party widgets (`contentStylesheets` in
Misty's `src/tests/architecture/ui_rule_definitions.ts`). Feature stylesheets never restyle a shared component's parts
(`[data-slot]`), its button states or its glyph sizes.

## Recipes

### A list page

`PageHeader` (create action as the primary button) → `CollectionPage` → `CollectionSearch` and `CollectionSortMenu` → `ListRow`s
with `state` at the end and `menu` for the ⋯. No leading icon unless it tells rows apart.

### A form or settings section

A `RowGroupStack` of `SettingsSection`s, each a label over one group of `SettingsRow`s: the label, a
muted line only where it explains something, the control at the end, a dependent row as `sub`. Switches
for on/off, `OptionSelect` for short choices, `SecretField` for secrets. Changes save themselves; errors
show under the field with `FieldError`. A form in a dialog is `Field` + `Label` + control, and a choice of
several there is a `RowGroupSection` of rows.

### A dialog

`Dialog` → `DialogHeader`/`DialogTitle` → `DialogBody` → `DialogFooter` with Cancel then the one primary
(or danger) action. The footer makes its buttons one set: `md` tall on desktop and `lg` on touch, one
padding, each as wide as its own label, and everything but the action in one soft fill, so a third button the feature adds (Keep files)
matches the other two. Never size a footer's buttons yourself. The action is a verb alone (Create, Save,
Delete), since the title names the thing. What isn't an answer to the dialog (Reset, Copy, a
"Create more" switch) goes in `start`. Hairlines part the header and footer only in a dialog that scrolls.

## Changing the system

The system changes here, in `src`, `styles` and this file, never in an app or a feature. When you add or change a
component, give it a doc comment that says what it is for and when not to use it, add its example in
`site/examples/`, run `npm run catalog`, and update this file if a rule or a "which piece" entry changes.
