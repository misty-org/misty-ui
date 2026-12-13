# Porting opendoc's editor into `@misty/ui/docs`

The rules every ported file follows. The plan is `misty/docs/plans/native-editors/docs-port.md`.

Source: opendoc at commit `106345b` (Apache-2.0), `webapp/`. A checkout is at
`/private/tmp/claude-501/s/347565359778/scratchpad/upstream/opendoc` (`webapp/src`, `webapp/editor.html`).

The goal: the editor looks and behaves exactly like opendoc's, with nothing lost, in TypeScript, React and Zustand.
It goes in two stages.

## Stage 1: TypeScript, markup in JSX, behaviour unchanged

### Files

- `webapp/src/<name>.mjs` or `.js` becomes `docs/src/<name>.ts`: the same base name, one file for one file, so
  every upstream module can be traced to its port. `main.js` becomes `src/main.ts`; `chrome_wiring.mjs` folds into it.
- `webapp/editor.html`'s `<body>` is already in `docs/ui/markup/` (generated: one component per top-level region,
  `EditorMarkup` renders them in order). The markup keeps every id, class and attribute, so the code finds what it
  always found.
- `webapp/src/style.css`, `fonts.css` and `font_advanced.css` are in `docs/styles/`, already scoped (below).
- The engine is in `docs/pkg/` (`casual_doc_wasm.js`, its `.d.ts` and the `.wasm`), built from the same commit.
- `assets/`, `locales/`, `dict/` and `packs/` are copied as they were, beside `src/`, so `new URL("../locales",
  import.meta.url)` and the like still resolve.

### Left out (the features Misty doesn't carry)

`ai_*` (the assistant), `ocr_*` (it downloads models), `plugin_*` (the add-in platform), `share_chrome`,
`share_flow`, `embed_element`, `brand*` (the watermarks), `analytics`, `site_*` and `marketing.css`. Their markup
is already out of `ui/markup`. Where a kept module imports one of them, drop the import and the code that only exists
to drive it, so the feature is simply absent; keep everything else in that module. Say what you dropped in your
report.

### The page is the editor's, not the window's

The editor renders inside the app's page, and two documents may be open at once, so nothing reaches for the whole
document. `src/dom_root.ts` gives the editor's own stand-ins: `.od-html` for `<html>`, `.od-root` for `<body>`.

| Upstream | Ported |
| --- | --- |
| `document.getElementById(id)` | `byId(id)` (typed: `byId<HTMLInputElement>(id)`) |
| `document.querySelector(s)` / `querySelectorAll(s)` | `query(s)` / `queryAll(s)` (an array) |
| `document.body` | `bodyEl()` |
| `document.documentElement` | `htmlEl()` |
| a listener on `window`, `document`, `visualViewport` or `matchMedia` | the same, with `signal: editorSignal()` in its options |

`document.createElement`, `document.activeElement`, `document.getSelection()`, `document.fonts`,
`document.execCommand` and the like stay as they are: they don't depend on where the editor is.
These helpers work only while an editor is mounted, so never call them at import time.

### No work at import time

A module may define constants and functions at its top level and nothing else: no lookups, no listeners, no timers,
no engine calls. Anything upstream runs when the module loads moves into an exported function (named for what it
does, e.g. `installPopoverManager()`), and `main.ts` calls it during boot, in the same order upstream ran it.

### TypeScript

- `strict`. No `any`, no `@ts-ignore`, no `@ts-nocheck`. Use `unknown` and narrow where a value really is unknown.
- The engine's types come from `pkg/casual_doc_wasm.d.ts`; import from `"../pkg/casual_doc_wasm"`.
- Imports drop their extension: `"./find_panel.mjs"` becomes `"./find_panel"`.
- Where a function takes a context object (`ed`, `deps`, `opts`), the module declares the shape it uses as an exported
  interface (`export interface FindPanelDeps { ... }`) next to the function. Don't invent a global context type.
- Elements are typed by what they are (`HTMLButtonElement`, `HTMLInputElement`, `HTMLDialogElement`…).
- Workers (`*_worker.js`) become `*_worker.ts`, started with `new Worker(new URL("./x_worker.ts", import.meta.url), { type: "module" })`.

### Behaviour

Unchanged. Every function, branch, constant, string, `t()` key, `data-*` attribute, timing and order stays. Keep
upstream's comments as they are (they are its design notes); add none of your own. Keep the SPDX and copyright
header (`// SPDX-License-Identifier: Apache-2.0` / `// Copyright 2026 CasualOffice`).

### What the stylesheet expects

`styles/style.css` was rewritten so every rule sits under `.od-html`: `html` became `.od-html`, `body` became
`.od-root`, `:root` became `.od-html`. Classes upstream sets on `document.body` or `document.documentElement` (the
chrome mode, `doc-loaded`, `doc-expected`, `engine-pending`, `phone-mode`, themes) go on `bodyEl()` and `htmlEl()`
instead, which the `byId`/`bodyEl`/`htmlEl` replacements above already do.

## Stage 2: React and Zustand

Stage 1 left the markup in `ui/markup/` as static JSX and the modules in `src/` wiring it by hand: they look elements up
(`byId`, `query`, `queryAll`), add listeners, set text, classes and `hidden`, and build parts of the chrome with
`createElement`. Stage 2 moves all of that into React, region by region, with nothing lost and nothing looking
different.

### The rules

- **A region is a component that renders from state.** The component in `ui/markup/` (move it to `ui/` once converted,
  same name) renders its content from props and state: text, values, `hidden`, `disabled`, `aria-*`, classes and lists
  come from JSX, never from code writing to the element afterwards. Keep every id, class, attribute and the element
  structure, so `styles/style.css` applies unchanged; drop an id only where nothing needs it any more.
- **State lives in slices.** `src/scope.ts` gives each open document a scope; a module defines its state with
  `defineSlice("name", () => ({ ... }))` at the top level, components read it with `slice.use(selector)`, and code
  holding the scope (`ed.scope`) reads and writes it with `slice.get(scope)` / `slice.set(scope, patch)`. Module-level
  `let` state becomes slice state or lives in the closure of the module's `create*` function, so two open documents
  share nothing. No module-level mutable state survives.
- **Handlers are props.** `onClick`, `onChange`, `onKeyDown` and the rest go on the JSX; they call the module's own
  functions or `ed` (components get it from `useEd()`, which is null until the editor has booted: render the control
  disabled or inert until then, as opendoc's chrome is inert until its engine boots).
- **Modules keep their API.** Other modules call `createX(...)`'s returned functions (`open()`, `reflect()`, ...); keep
  those names and meanings, implemented by setting state. A `reflect()` that wrote to the DOM now writes a slice.
- **What may stay imperative**: drawing (the page canvases, rulers, caret and selection, the review margin, charts),
  measuring layout, focus, the text input element's IME handling, clipboard, selection APIs, scrolling an element into
  view, and behaviour utilities that act on an element handed to them through a ref. Never by looking it up.
- **Strings**: no `data-i18n*` attributes in converted JSX; text and attributes come from `t()` through the toolkit's
  hook, so a language switch re-renders them.
- **Done means**: no `byId`, `query`, `queryAll`, `bodyEl()`, `htmlEl()` or chrome-building `createElement` left in the
  module, its region renders everything from state, and `scripts/port_coverage.py` still reports nothing. The stage 1
  rules (strict TypeScript, no `any`, upstream behaviour, upstream comments kept and none added) still hold.

The shared pieces every region uses (strings, modals, popovers and menus, ribbon commands) are converted first and
documented below as the toolkit; convert regions only with them.

## Stage 2 toolkit

Every region converts with these pieces and nothing else. Each keeps its stage 1 API working for modules not yet
converted, so a region converts on its own, without waiting for the modules around it.

### Where state goes

| What | Where | API (`src/scope.ts`) |
| --- | --- | --- |
| Anything a component renders (text, `hidden`, `disabled`, values, lists) | a slice | `defineSlice(key, init)`; `slice.use(selector)` in components; `slice.get(scope)` / `slice.set(scope, patch)` in modules |
| Per-document bookkeeping nothing renders (a stack, what focus returns to, installed listeners) | a local | `defineLocal(key, init)` returns `(scope) => T`, one object per scope, mutated in place |
| State only one `create*` call uses | that call's closure | `let` inside `createX`, never at the top of the module |
| An element module code must focus, measure or place | a ref | component: `ref={useElementRef(name)}`; module: `elementOf(scope, name)` (null until mounted) |

- **Which scope.** Code holding `ed` uses `ed.scope`. Code that doesn't calls `currentScope()`, the scope of the
  editor that is running (the counterpart of `htmlEl()`); it works only while an editor is mounted, never at import
  time. Components use `useScope()`.
- **Timing.** A slice change renders on React's next microtask. Upstream often writes and then measures or focuses
  in the same task (a menu filled, then measured; a dialog shown, then its first control focused). Two tools keep
  that order: the toolkit's own writers (`reflectControl`, modal and popover visibility) also put the same
  attribute on the mounted element at once, so a read in the same task sees it, and `commit(() => slice.set(...))`
  renders synchronously (React's `flushSync`) when what changed is content, not one attribute. `commit` only from an
  event handler or listener, never during a render or inside an effect (boot runs inside one).
- **One writer per name.** A class, attribute or control written through the toolkit must not also be written by
  hand somewhere else. When you convert a writer, convert every writer of that name.

### Strings: `useT()` (`src/localize.ts`)

```tsx
const { t, n } = useT();
<h2 id="wordCountTitle">{t("wordCountDialog.title")}</h2>
<button title={t("wordCountDialog.close.title")} aria-label={t("wordCountDialog.close.label")}>
```

- `useT()` returns `{ t, n, d, list, has, locale }` from `i18n.ts` and re-renders the component whenever
  `stringsSlice.revision` moves. `localizeTree()` and `applyDocumentLocale()` move it (`stringsChanged()`), so a
  language switch or a catalogue landing re-renders every converted region; anything else that changes what the
  catalogues answer calls `stringsChanged()` too.
- Converted JSX carries no `data-i18n*` and no English. Move each key the region used from `locales/en.json` into
  `src/en_strings.ts` (same key, same English; it stays in `en.json` too), so `t()` answers in English before any
  catalogue is fetched, as the markup's English did.
- A string computed in module code at a moment (a status line, "23 of 1,204 words") stays computed there with `t()`
  and goes into the slice as text; don't move it into the component, or it would re-translate on its own schedule.
- `localizeTree()` keeps relabelling every element still marked `data-i18n*`, so unconverted regions are unaffected.
  `i18n.ts` keeps its module-level locale and catalogues: they are a shared cache, like `Intl`.

### Root classes and attributes: `src/root_state.ts`

| Upstream | Now |
| --- | --- |
| `bodyEl().classList.toggle("doc-loaded", on)` (add, remove) | `setRootClass("body", "doc-loaded", on)` |
| `htmlEl().setAttribute("data-chrome", mode)` | `setRootAttribute("html", "data-chrome", mode)` (null removes) |
| `bodyEl().dataset.shapeDraw = token` / `delete …` | `setRootData("body", "shapeDraw", token)` / `setRootData("body", "shapeDraw", null)` |
| `bodyEl().style.cursor = c` | `setRootStyle("body", "cursor", c)` ("" clears) |

`rootSlice` holds `{ html, body }`, each `{ classes, attributes, styles }`. `DocsEditor` installs
`renderRootState(scope)`, which applies every change to `.od-html` / `.od-root` synchronously as the slice changes,
by toggling what the slice names (never by replacing `className`), so a class is there for a measurement right
after it is set, and writers not yet converted keep working beside it. A component that needs one reads
`rootSlice.use((s) => s.body.classes["doc-loaded"])`.

Routed already: the boot chrome classes in `main.ts`, `showing-changes`, `modal-open`, `engine-pending/failed/ready`,
`doc-expected`, `doc-loaded`, `data-fonts-ready`, `compact-mode` / `ribbon-mode` / `data-chrome`,
`is-format-painting`, `running-edit`, `file-dragging`, `data-editing-mode`, `data-shape-draw`, `data-table-draw`, the
body's cursor, and `lang` / `dir`. Still written through an element handed to a module (convert them with their
module): `phone-mode` (`phone_chrome.ts`, which `main.ts` also sets once at boot through the slice), `data-theme` and
`--accent` (`appearance.ts`), the region classes and `data-chrome-withheld` (`chrome_regions.ts`), `file-page-open`
(`ribbon_tabs_wiring.ts`).

### Modals: `src/modal.ts`

One stack per scope, the same behaviours for both kinds: focus in and back, the Tab trap and focus recovery, Escape,
backdrop press-and-release, every `.dialog-close`, the default action on Enter, the toggle chord, application chords
swallowed, a modal over a modal hiding the one under it, `modal-open` on the body, `setModalHooks`, `modalIsOpen()`.

- **Unconverted dialog**: `registerModal(element, options)`, unchanged. It writes the element's `hidden`.
- **Converted dialog**, three parts:
  - the module registers it by key, with the same options, and keeps the same controller:
    `const modal = defineModal("wordCount", { initialFocus, fallbackFocus, defaultAction, toggleChord, onOpen, escape, onClose })`;
    module code calls `modal.open()` / `modal.close(reason)` / `modal.isOpen` as before.
  - the overlay spreads `useModalOverlay(key)`: `<div id="wordCountDialog" className="dialog-overlay" role="dialog" … {...overlay}>`.
    That gives it its ref, its `hidden` from `modalSlice.shown[key]`, and the backdrop and ✕ handling.
  - the component's own buttons use `useModal(key)` → `{ isOpen, open, close }`: `onClick={() => modal.close("done")}`.
- An option that pointed at an element (`initialFocus: () => done`) points at a ref: `useElementRef("wordCountDone")`
  on the control, `initialFocus: () => elementOf(scope, "wordCountDone")` in the module.
- What the dialog shows is the module's slice, written before `modal.open()`; the overlay never reads the DOM.

### Popovers: `src/popover_manager.ts`

One manager per scope: one popover open at a time, placed under its trigger and flipped when short, outside
`pointerdown` and Escape close it, focus goes back to its invoker or trigger, `needsDocument`, `reflect()` on open
and from `reflectOpenPopovers()`.

- **Unconverted**: `registerPopover(btn, menu, reflect, { needsDocument })`, unchanged.
- **Converted**:
  - module: `const p = definePopover("lineSpacing", reflect, { needsDocument })`; `openPopover(p, { keyboard, anchor, anchorRect })`,
    `closePopover(p)`, `p.close()`, `popoverIsOpen(p)` as before. `reflect` writes the menu's slice; on open it runs
    inside `commit`, so the menu is measured with its new contents.
  - trigger: `<button id="spacingBtn" … {...usePopoverTrigger("lineSpacing")}>` (ref, `aria-expanded`, the press
    that keeps the document's selection and toggles the popover).
  - menu: `<div id="spacingMenu" className="menu" … {...usePopoverMenu("lineSpacing")}>` (ref, `hidden` from
    `popoverSlice.open[key]`, the press that keeps the selection). The manager still sets its `left` / `top` after
    measuring it.
  - a component that opens it itself: `usePopover(key)` → `{ open, show(options), hide() }`.
- `onButton(el, handler)` stays for unconverted buttons; a converted button gets the same press from
  `useCommandControl` or `usePopoverTrigger`.
- `aria-expanded` on a trigger goes through `reflectControl`, so a trigger that is a converted control and one that
  isn't are both right.

### Menus built from entry lists

The context menu and its flyouts render from `contextMenuSlice` (`src/menu_render.ts`): `levels`, innermost last,
each a `MenuLevelView` (`entries`, the keyboard's `index`, `label`, the `parentIndex` that opened it, `left`/`top`),
and `keyboardLevel`. `ui/kit/ContextMenuLayer.tsx` (in `EditorMarkup`, last) draws the root
`.context-menu.editor-context-menu` and one `.editor-submenu` per open level; `ui/kit/MenuRows.tsx` draws a level's
rows exactly as `renderMenuLevel` built them (separators, notes with their `aria-describedby`, `.menu-item` with
`data-menu-index`, `data-command-id`, roles, `aria-checked`, `aria-haspopup` / `aria-expanded`, the icon, label,
hint or caret, `.active` and the roving `tabIndex`). `editor_menu_render.ts` keeps its API (`showContextMenu`, the
keyboard, the short-menu policy, the pixel budget) and writes the slice through `commit`, measuring the rendered
level before placing it; the rows reach its hover and activate handlers through `contextMenuHooks(scope)`.
Any other menu built from an entry list (the menu bar's `renderCommandRows`, `version_panel.ts`, the language menu)
converts the same way: a slice of entries, `<MenuRows>` inside the region's own menu element, its handlers through
props or a local. `renderMenuLevel` stays for `version_panel.ts` until then.

### Ribbon and toolbar commands: `src/control_state.ts`

Two halves, so the reflect path doesn't need to know which controls are converted.

- **Reflecting** (module side): every write the reflect path makes to a control goes through
  `reflectControl(element, patch)`, where `patch` is a `ControlState`: `disabled`, `pressed` (`true`, `false`,
  `"mixed"`), `checked`, `expanded`, `title` (null removes it), `value`, `hidden`.

  | Upstream | Now |
  | --- | --- |
  | `button.disabled = !hasSel` | `reflectControl(button, { disabled: !hasSel })` |
  | `button.setAttribute("aria-pressed", state)` | `reflectControl(button, { pressed })` |
  | `button.title = reason` | `reflectControl(button, { title: reason })` |
  | `fontSizeEl.value = size` | `reflectControl(fontSizeEl, { value: size })` |

  For a converted control it writes `controlSlice.byKey[key]` (and the attribute, for same-task readers); for one not
  yet converted it writes the element as before. `reflectEnablement` (`control_reasons.ts`) and
  `reflectReviewSurface` (`ribbon_surface.ts`) already go through it; `updateToolbar` and the other sweeps switch
  line by line when their controls convert.
- **Rendering and running** (component side):

  ```tsx
  const bold = useCommandControl("bold", "format.bold", { title: t("…") });
  <button id="bold" type="button" className="tb" {...ribbonFace("#bold")} {...bold.props}>…</button>
  const size = useCommandControl<HTMLInputElement>("fontSize", "format.size");
  <input id="fontSize" {...size.fieldProps} onKeyDown={(e) => e.key === "Enter" && size.run(e.currentTarget)} />
  ```

  `props` is a button's: ref, the selection-keeping `mousedown`, `onClick` that runs the command, and `disabled`,
  `aria-pressed`, `aria-checked`, `aria-expanded`, `title`, `hidden` from the slice (`fallback.title` until the reflect
  path writes one). `fieldProps` is a field's: the same plus `value` and an `onChange` that keeps what is typed. For
  a control that only shows state, `useControl(key)` → `{ ref, state }` with `controlProps(state)`.
- **Running**: `runCommand(id, anchor)` runs the handler the implementing module bound with
  `bindCommand(id, (anchor, event) => …)` (what used to be `onButton(button, handler)`), or else the registry's row
  (`ed.editorCommands`) while it is enabled. Bind a handler wherever the registry row is implemented by clicking the
  control (`format.clear` runs `clearFormattingBtn.click()`), or the two would loop.
- **Faces**: `ribbonFace("#bold")` returns the `data-command` / `data-command-family` from `RIBBON_FACES`, so the
  table stays the one declaration; `stampRibbonFaces` writes the same value and does no harm.

### Worked example: Word count

Before (stage 1): `word_count.ts` looked up `#wordCountDialog`, `#wordCountDone`, `#stats`, `#statWords` and
`#reviewWordCountBtn`, registered the overlay with `registerModal`, wired its dismiss buttons and the status cell by
listener, filled the table with `textContent` and `hidden`, and wrote the status cell's words; `footer_wiring.ts`
wrote the cell's words, `title` and `hidden` too.

```ts
const dialog = byId("wordCountDialog");
const modal = dialog ? registerModal(dialog, { initialFocus: () => done, … }) : null;
for (const button of dialog?.querySelectorAll("[data-word-count-dismiss]") ?? []) button.addEventListener("click", () => modal?.close("done"));
tr.querySelector("[data-word-count-document]")!.textContent = n(f.document[row.key]);
statWords.textContent = t("status.words", { count: total });
statsEl.addEventListener("click", () => open());
```

After:

- `src/word_count.ts` defines `wordCountSlice` (`hasSelection`, `rows` as text, the cell's `shown`, `title` and
  `words`), registers `defineModal("wordCount", …)` with `initialFocus: () => elementOf(scope, "wordCountDone")`,
  writes the rows before `modal.open()`, writes the words cell into the slice, and binds
  `bindCommand("tools.wordCount", open)`. It exports `reflectDocumentCounts({ words, title } | null)`, which
  `footer_wiring.ts` calls in place of writing the cell. `createWordCount`'s API (`open`, `reflect`, `figures`) is
  unchanged.
- `ui/WordCountDialog.tsx` renders the overlay with `useModalOverlay("wordCount")`, every string with `t()`, the
  rows and the Selection column's `hidden` from the slice, and closes with `useModal("wordCount").close("done")`.
- `ui/WordCountStatus.tsx` renders `#stats` (`hidden`, `title`, the words cell) from the slice and runs
  `runCommand("tools.wordCount")` on click, Enter and Space. `#statChars` and `#statParas` inside it are still the
  footer's, written by `footer_wiring.ts`, until the footer converts.
- The Review band button's focus-on-capture moved to `editor_doc_tools.ts`, beside `createWordCount`, until the
  Review band converts.
- The keys moved into `en_strings.ts`. Every id, class and attribute is as it was.

```ts
const modal = defineModal("wordCount", { initialFocus: () => elementOf(scope, "wordCountDone"), … }, scope);
wordCountSlice.set(scope, { hasSelection, rows });
modal.open();
```

```tsx
const { t } = useT();
const overlay = useModalOverlay("wordCount");
const modal = useModal("wordCount");
<div id="wordCountDialog" className="dialog-overlay" role="dialog" aria-modal="true" … {...overlay}>
  …<button ref={useElementRef("wordCountDone")} id="wordCountDone" … onClick={() => modal.close("done")}>{t("wordCountDialog.closeButton")}</button>
```

### Converting a region, in order

1. Move its component from `ui/markup/` to `ui/` (same name), and update `EditorMarkup`'s import.
2. Give its state a slice in the module that owns it; turn module-level `let`s into slice state, a local, or the
   `create*` closure.
3. Replace every `byId` / `query` with JSX: text, attributes, `hidden`, lists from the slice; handlers as props;
   elements module code still needs (focus, measuring) through `useElementRef` / `elementOf`.
4. Dialogs through `defineModal` + `useModalOverlay` + `useModal`; popovers through `definePopover` + the two hooks;
   command controls through `useCommandControl` and `bindCommand`, with the reflect path on `reflectControl`.
5. Strings through `useT()`, keys into `en_strings.ts`, no `data-i18n*` left.
6. Writes to `.od-html` / `.od-root` through `root_state.ts`.
7. `python3 -I scripts/port_coverage.py <opendoc>` still reports nothing; `--stage2` shows the module gone or smaller.
