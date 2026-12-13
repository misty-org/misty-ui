# Porting openpresent's editor into `@misty/ui/slides`

The rules every ported file follows. The plan is `misty/docs/plans/native-editors/slides.md`.

Source: openpresent at commit `e61277d` (Apache-2.0), `webapp/`. A checkout is at
`/private/tmp/claude-501/s/347565359778/scratchpad/upstream/openpresent` (`webapp/*.js`, `webapp/editor.html`,
`webapp/presenter.html`).

The goal: the editor looks and behaves exactly like openpresent's, with nothing lost, in TypeScript, React and Zustand.
It goes in two stages.

## Stage 1: TypeScript, markup in JSX, behaviour unchanged

### Files

- `webapp/<name>.js` becomes `slides/src/<name>.ts`: the same base name, one file for one file, so every upstream
  module can be traced to its port. `editor.js` is only a one-line re-export of `editor.core.js` and folds into
  `src/main.ts` / `src/editor.core.ts`.
- `webapp/editor.html`'s `<body>` goes into `slides/ui/markup/` (one component per top-level region, `EditorMarkup`
  renders them in order). The markup keeps every id, class and attribute, so the code finds what it always found.
  `presenter.html` / `presenter.js` / `presenter.css` move into Presenter View's own component/window wiring driven by
  `editor.show.ts`.
- `webapp/editor.css`, `ribbon.tokens.css` and `ribbon.css` (plus `presenter.css`) go in `slides/styles/`, scoped to
  the editor root (below).
- The engine goes in `slides/pkg/` (`casual_slide_wasm.js`, its `.d.ts` and `casual_slide_wasm_bg.wasm`), built from
  `crates/casual-slide-wasm` at the same commit (`wasm-pack build crates/casual-slide-wasm --target web`). The engine
  runs inside `render.worker.ts`, not on the main thread.
- `webapp/fonts/cjk/` (CJK font slices fetched on demand by `render.worker.ts`) and `webapp/icons.fluent.svg` are
  copied beside `src/`, so `new URL("../icons.fluent.svg", import.meta.url)` and `fonts/cjk/` fetches still resolve.

### Left out (the features Misty doesn't carry)

The marketing site (`index.html`, `docs.html`, `deploy.html`, `download.html`, `site.js`, `style.css`), standalone
`?room=` share links (`editor.presence.ts` and `collab.ts` stay only for what Misty's sealed-room host replaces), and
the standalone browser IndexedDB recent/draft persistence where Misty owns the artifact and its versions. Where a kept
module imports something left out, drop the import and the code that only exists to drive it, so the feature is simply
absent; keep everything else in that module and say what you dropped in your report.

### The page is the editor's, not the window's

The editor renders inside the app's page, and two presentations may be open at once, so nothing reaches for the whole
document. `src/dom_root.ts` gives the editor's own stand-ins: `.op-html` for `<html>`, `.op-root` for `<body>`.

| Upstream | Ported |
| --- | --- |
| `document.getElementById(id)` / `byId(id)` | `byId(id)` from `dom_root.ts` (typed: `byId<HTMLInputElement>(id)`) |
| `document.querySelector(s)` / `querySelectorAll(s)` | `query(s)` / `queryAll(s)` (an array) |
| `document.body` | `bodyEl()` |
| `document.documentElement` | `htmlEl()` |
| a listener on `window`, `document`, `visualViewport` or `matchMedia` | the same, with `signal: editorSignal()` in its options |

`document.createElement`, `document.activeElement`, `document.getSelection()`, `document.fonts`,
`document.fullscreenElement` and the like stay as they are: they don't depend on where the editor is.
These helpers work only while an editor is mounted, so never call them at import time.

### No work at import time

A module may define constants and functions at its top level and nothing else: no lookups, no listeners, no timers,
no worker spawns, no engine calls. Upstream `editor.core.js` spawns `render.worker.js` at top level and calls `boot()`
when the module loads — move both into an exported boot/mount function (and terminate the worker on unmount via
`editorSignal()`), and have `main.ts` call it during boot in the same order upstream ran it.

### TypeScript

- `strict`. No `any`, no `@ts-ignore`, no `@ts-nocheck`. Use `unknown` and narrow where a value really is unknown.
- The engine's types come from `pkg/casual_slide_wasm.d.ts`; import from `"../pkg/casual_slide_wasm"` inside
  `render.worker.ts` and type the worker request/response messages explicitly.
- Imports drop their extension: `"./editor.slides.js"` becomes `"./editor.slides"`.
- Where a function takes a context or options object, the module declares the shape it uses as an exported interface
  next to the function. Don't invent a global context type.
- Elements are typed by what they are (`HTMLImageElement`, `HTMLButtonElement`, `HTMLInputElement`, `SVGSVGElement`…).
- `render.worker.js` becomes `render.worker.ts`, started with
  `new Worker(new URL("./render.worker.ts", import.meta.url), { type: "module" })`.

### Behaviour

Unchanged. Every function, branch, constant, string, `LABELS` entry, `data-op-*` attribute, command id, timing and
order stays. Keep upstream's comments as they are (they are its design notes); add none of your own. Include the SPDX
and copyright header (`// SPDX-License-Identifier: Apache-2.0` / `// Copyright 2026 CasualOffice`).

### What the stylesheet expects

`styles/editor.css`, `styles/ribbon.tokens.css` and `styles/ribbon.css` are rewritten so every rule sits under
`.op-html`: `html` becomes `.op-html`, `body` becomes `.op-root`, `:root` becomes `.op-html`. Classes and attributes
upstream sets on `document.documentElement` or `document.body` (`op-chrome-ribbon`, `op-backstage-open`, `op-has-deck`,
`op-reading`, `op-view-sorter`, `data-theme`, `editor-body`) go on `htmlEl()` and `bodyEl()` instead, which the
`htmlEl`/`bodyEl` replacements above already do.

## Stage 2: React and Zustand

Once stage 1 runs, each module's wiring moves into React: the region's component renders from state, its handlers are
props, and the editor's shared state is one Zustand store per open presentation (`createStore` from `zustand/vanilla`,
handed down by context, read with selectors). Module-level state in `editor.core.ts` and the topic modules becomes
slices of that store, so two open presentations share nothing. Drawing and overlay code (the rendered slide image
stage, SVG caret and selection overlays, shape resize/rotate/adjust/crop handles, smart snap guides, slide show
transitions) stays imperative, run from effects on refs. The port is done when no module looks elements up by id or
builds the chrome by hand.
