# Porting opencalc's editor into `@misty/ui/sheets`

The rules every ported file follows. The plan is `misty/docs/plans/native-editors/sheets.md`.

Source: opencalc at commit `c6e2c05` (Apache-2.0), `webapp/`. A checkout is at
`/private/tmp/claude-501/s/347565359778/scratchpad/upstream/opencalc` (`webapp/*.js`, `webapp/editor.html`).

The goal: the editor looks and behaves exactly like opencalc's, with nothing lost, in TypeScript, React and Zustand.
It goes in two stages.

## Stage 1: TypeScript, markup in JSX, behaviour unchanged

### Files

- `webapp/<name>.js` becomes `sheets/src/<name>.ts`: the same base name, one file for one file, so every upstream
  module can be traced to its port. `editor.js` is only a cache-buster wrapper around `editor.core.js` and folds into
  `src/main.ts` / `src/editor.core.ts`.
- `webapp/editor.html`'s `<body>` goes into `sheets/ui/markup/` (one component per top-level region, `EditorMarkup`
  renders them in order). The markup keeps every id, class and attribute, so the code finds what it always found.
- `webapp/editor.css`, `ribbon.tokens.css` and `ribbon.css` go in `sheets/styles/`, scoped to the editor root (below).
- The engine goes in `sheets/pkg/` (`casual_calc_wasm.js`, its `.d.ts` and `casual_calc_wasm_bg.wasm`), built from
  `crates/casual-calc-wasm` at the same commit (`wasm-pack build crates/casual-calc-wasm --target web`).
- `webapp/fonts/` (the bundled metric-compatible faces) and `webapp/icons.fluent.svg` are copied beside `src/`, so
  `new URL("../icons.fluent.svg", import.meta.url)` and font loads still resolve.

### Left out (the features Misty doesn't carry)

The marketing site and standalone demo (`index.html`, `docs.html`, `deploy.html`, `download.html`, `app.js`, `site.js`,
`style.css`, `serve.py`), the third-party embed wrapper (`embed.html`, `embed.js`, `embed.d.ts` — Misty hosts the
editor in its own page), and `?brand=` white-labelling. If macro/VBA/custom-function sandboxes (`macro.*.js`,
`editor.macros*.js`, `editor.vba-viewer.js`, `custom-functions*.js`, `editor.network.js`) are deferred in Stage 1 per
the plan, drop their imports and the code that only exists to drive them; keep everything else in that module and say
what you dropped in your report.

### The page is the editor's, not the window's

The editor renders inside the app's page, and two workbooks may be open at once, so nothing reaches for the whole
document. `src/dom_root.ts` gives the editor's own stand-ins: `.oc-html` for `<html>` (replacing `ocThemeHost` /
`document.documentElement`), `.oc-root` for `<body>` (replacing `ocOverlayHost` / `document.body`).

| Upstream | Ported |
| --- | --- |
| `document.getElementById(id)` / `byId(id)` | `byId(id)` from `dom_root.ts` (typed: `byId<HTMLInputElement>(id)`) |
| `document.querySelector(s)` / `querySelectorAll(s)` / `ocRoot.querySelector*` | `query(s)` / `queryAll(s)` (an array) |
| `document.body` / `ocOverlayHost` | `bodyEl()` |
| `document.documentElement` / `ocThemeHost` | `htmlEl()` |
| a listener on `window`, `document`, `visualViewport` or `matchMedia` | the same, with `signal: editorSignal()` in its options |

`document.createElement`, `document.activeElement`, `document.getSelection()`, `document.fonts`,
`document.execCommand` and the like stay as they are: they don't depend on where the editor is.
These helpers work only while an editor is mounted, so never call them at import time.

### No work at import time

A module may define constants and functions at its top level and nothing else: no lookups, no listeners, no timers,
no worker spawns, no engine calls. Upstream `editor.core.js` runs URL parsing, DOM lookups, `ocThemeHost`/`ocOverlayHost`
defaults, and an auto-boot `if (byId("grid")) main()` at module load — move all of that into exported boot functions,
and have `main.ts` call them during mount in the same order upstream ran them. Drop `?b=${BUILD}` cache-busting query
strings on module and worker imports.

### TypeScript

- `strict`. No `any`, no `@ts-ignore`, no `@ts-nocheck`. Use `unknown` and narrow where a value really is unknown.
- The engine's types come from `pkg/casual_calc_wasm.d.ts`; import from `"../pkg/casual_calc_wasm"`.
- Imports drop their extension: `"./editor.paint.js"` becomes `"./editor.paint"`.
- Where a function takes a context or options object, the module declares the shape it uses as an exported interface
  next to the function. Don't invent a global context type.
- Elements are typed by what they are (`HTMLCanvasElement`, `HTMLButtonElement`, `HTMLInputElement`, `HTMLDialogElement`…).
- Workers (`file.worker.js`, and if kept `macro.worker.js`, `custom-functions.worker.js`) become `*.worker.ts`, started
  with `new Worker(new URL("./file.worker.ts", import.meta.url), { type: "module" })`.

### Behaviour

Unchanged. Every function, branch, constant, string, `t()` key (`editor.i18n.ts`), `data-oc-*` attribute, command id,
timing and order stays. Keep upstream's comments as they are (they are its design notes); add none of your own. Include
the SPDX and copyright header (`// SPDX-License-Identifier: Apache-2.0` / `// Copyright 2026 CasualOffice`).

### What the stylesheet expects

`styles/editor.css`, `styles/ribbon.tokens.css` and `styles/ribbon.css` are rewritten so every rule sits under
`.oc-html`: `html` becomes `.oc-html`, `body` becomes `.oc-root`, `:root` becomes `.oc-html`. Classes and attributes
upstream sets on `document.documentElement` or `document.body` (`oc-chrome-ribbon`, `oc-chrome-native`, `oc-hide-*`,
`data-theme`, `editor-body`) go on `htmlEl()` and `bodyEl()` instead, which the `htmlEl`/`bodyEl` replacements above
already do.

## Stage 2: React and Zustand

Once stage 1 runs, each module's wiring moves into React: the region's component renders from state, its handlers are
props, and the editor's shared state is one Zustand store per open workbook (`createStore` from `zustand/vanilla`,
handed down by context, read with selectors). Module-level state in `editor.core.ts` and the topic modules becomes
slices of that store, so two open workbooks share nothing. Drawing code (the grid canvas, paint list, selection and
fill-handle overlays, chart anchors, column/row resize guides) stays imperative, run from effects on refs. The port is
done when no module looks elements up by id or builds the chrome by hand.
