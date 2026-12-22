// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Diagram mode styles (DGM-14). Injected once, from the lazy diagram chunk. Tokens only
// (light and dark come from @misty/canvas/ui/tokens.css). Units: rem for UI (ADR-050).

export const DIAGRAM_CSS = `
.mcdg{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:var(--app);color:var(--fg);font-family:var(--font);font-size:.875rem;line-height:1.5;-webkit-font-smoothing:antialiased}
.mcdg *{box-sizing:border-box}
:where(.mcdg) :where(button){font:inherit;color:inherit;cursor:pointer}
.mcdg :focus-visible,.mcdg .mcbd :focus-visible{outline:.15625rem solid var(--accent);outline-offset:.125rem}
.mcdg svg.lucide{flex:none;display:block}
.mcdg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.mcdg-top{height:3rem;flex:none;display:flex;align-items:center;gap:.25rem;padding:0 .625rem;border-bottom:1px solid var(--line);background:var(--app);position:relative;z-index:3}
.mcdg-back{display:inline-flex;align-items:center;gap:.375rem;height:2rem;padding:0 .625rem 0 .5rem;border:0;border-radius:.5rem;background:none;color:var(--fg-2);font-size:.8125rem;font-weight:500;white-space:nowrap}
.mcdg-back:hover{background:var(--hover);color:var(--fg)}
.mcdg-vs{width:1px;height:1.25rem;background:var(--line-2);margin:0 .375rem;flex:none}
.mcdg-crumb{display:flex;align-items:center;gap:.375rem;min-width:0;font-size:.8125rem}
.mcdg-doc{color:var(--fg-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:16rem}
.mcdg-sl{color:var(--fg-4)}
.mcdg-name{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:20rem}
.mcdg-sp{flex:1}
.mcdg-people{display:flex;list-style:none;margin:0 .5rem 0 0;padding:0}
.mcdg-av{width:1.625rem;height:1.625rem;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:.625rem;font-weight:600;box-shadow:0 0 0 2px var(--app);margin-left:-.25rem}
.mcdg-ib{width:2rem;height:2rem;border:0;background:none;border-radius:.5rem;display:inline-grid;place-items:center;color:var(--fg-2);padding:0;flex:none}
.mcdg-ib:hover{background:var(--hover);color:var(--fg)}
.mcdg-ib:disabled{opacity:.4;pointer-events:none}
.mcdg-ib[aria-pressed="true"],.mcdg-ib[aria-expanded="true"]{background:var(--press);color:var(--fg)}
.mcdg-body{flex:1;min-height:0;display:flex}
.mcdg-mid{flex:1;min-width:0;position:relative;display:flex}
.mcdg-mid>.mcbd{position:absolute;inset:0;margin:0;border-radius:0;box-shadow:none;display:flex;flex-direction:column;background:var(--panel)}
.mcdg-mid>.mcbd .mcbd-svg{height:100%;flex:1}
.mcdg-mid>.mcbd>.mcbd-top{display:none}
.mcdg-mid>.mcbd .mcbd-menu{top:.75rem}
.mcdg-side{flex:none;background:var(--app);display:flex;flex-direction:column;min-height:0}
.mcdg-right{width:17.5rem;border-left:1px solid var(--line)}
.mcdg-panel{overflow:auto;flex:1;padding:.75rem 0}
.mcdg-ph{font-size:.8125rem;font-weight:600;margin:0;padding:0 1rem .5rem}
.mcdg-sec{padding:.5rem 1rem .75rem;border-bottom:1px solid var(--line)}
.mcdg-sec:last-child{border-bottom:0}
.mcdg-sh{font-size:.6875rem;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--fg-2);margin:0 0 .5rem}
.mcdg-fld{display:flex;flex-direction:column;gap:.25rem}
.mcdg-lbl{font-size:.75rem;color:var(--fg-2)}
.mcdg-inp{height:2rem;border:1px solid var(--line-2);border-radius:.5rem;background:var(--app);color:var(--fg);padding:0 .5rem;font:inherit;font-size:.8125rem;width:100%}
.mcdg-inp:focus{border-color:var(--accent);outline:2px solid var(--accent-ring);outline-offset:0}
.mcdg-hint{font-size:.75rem;color:var(--fg-2);margin:.375rem 0 0}
.mcdg-sw{display:flex;align-items:center;justify-content:space-between;gap:.75rem;width:100%;min-height:2.25rem;border:0;background:none;padding:.25rem 0;text-align:left;font-size:.8125rem;color:var(--fg)}
.mcdg-swt{display:flex;flex-direction:column}
.mcdg-swt .mcdg-hint{margin:0}
.mcdg-tgl{width:1.875rem;height:1.125rem;border-radius:1rem;background:var(--line-2);position:relative;flex:none;transition:background .15s}
.mcdg-tgl::after{content:"";position:absolute;left:2px;top:2px;width:.875rem;height:.875rem;border-radius:50%;background:var(--app);box-shadow:0 1px 2px rgba(0,0,0,.2);transition:transform .15s}
.mcdg-sw[aria-checked="true"] .mcdg-tgl{background:var(--accent)}
.mcdg-sw[aria-checked="true"] .mcdg-tgl::after{transform:translateX(.75rem)}
.mcdg-row{display:flex;align-items:center;justify-content:space-between;min-height:2.25rem;font-size:.8125rem}
.mcdg-row .mcdg-lbl{font-size:.8125rem;color:var(--fg)}
.mcdg-unit{display:inline-flex;align-items:center;gap:.375rem;color:var(--fg-2);font-size:.75rem}
.mcdg-num{width:4rem;height:1.75rem}
.mcdg-seg{display:flex;padding:2px;border-radius:.5rem;background:var(--sunk);gap:2px}
.mcdg-seg button{flex:1;height:1.75rem;border:0;border-radius:.375rem;background:none;font-size:.75rem;color:var(--fg-2);white-space:nowrap;padding:0 .375rem}
.mcdg-seg button[aria-checked="true"]{background:var(--app);color:var(--fg);box-shadow:var(--sh-1)}
.mcdg-rulers{position:absolute;inset:0;pointer-events:none;z-index:1}
.mcdg-rul{position:absolute;background:var(--app);color:var(--fg-2);font-size:.625rem;font-variant-numeric:tabular-nums;overflow:hidden}
.mcdg-rul.h{left:1.25rem;right:0;top:0;height:1.25rem;border-bottom:1px solid var(--line)}
.mcdg-rul.v{top:1.25rem;bottom:0;left:0;width:1.25rem;border-right:1px solid var(--line)}
.mcdg-rul svg{display:block;width:100%;height:100%}
.mcdg-rul text{fill:var(--fg-2);font-family:var(--font)}
.mcdg-rc{position:absolute;left:0;top:0;width:1.25rem;height:1.25rem;background:var(--app);border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
.mcdg-left{width:16rem;border-right:1px solid var(--line)}
.mcdg-lp{display:flex;flex-direction:column;min-height:0;flex:1}
.mcdg-search{display:flex;align-items:center;gap:.375rem;margin:.75rem .75rem .5rem;height:2rem;padding:0 .5rem;border:1px solid var(--line-2);border-radius:.5rem;color:var(--fg-2);background:var(--app)}
.mcdg-search:focus-within{border-color:var(--accent);outline:2px solid var(--accent-ring)}
.mcdg-search input{flex:1;min-width:0;align-self:stretch;height:auto;padding:0;border:0;background:none;outline:none;font:inherit;font-size:.8125rem;color:var(--fg)}
.mcdg-search input::-webkit-search-cancel-button{display:none}
.mcdg .mcdg-search input:focus-visible{outline:none}
.mcdg-search kbd{font-family:var(--font);font-size:.6875rem;color:var(--fg-2);border:1px solid var(--line-2);border-radius:.25rem;padding:0 .3125rem;line-height:1.1rem}
.mcdg-lscroll{overflow:auto;flex:1;padding:0 .5rem .75rem}
.mcdg-lib{margin-top:.25rem}
.mcdg-lh{margin:0;font-size:.75rem;font-weight:600;color:var(--fg-2);padding:.375rem .25rem .25rem}
.mcdg-lh button{display:flex;align-items:center;gap:.375rem;width:100%;height:1.875rem;border:0;background:none;border-radius:.375rem;padding:0 .25rem;font-size:.8125rem;font-weight:600;color:var(--fg)}
.mcdg-lh button:hover{background:var(--hover)}
.mcdg-chev{color:var(--fg-2);transition:transform .15s}
.mcdg-lh button[aria-expanded="true"] .mcdg-chev{transform:rotate(90deg)}
.mcdg-cnt{margin-left:auto;font-weight:500;font-size:.75rem;color:var(--fg-2);font-variant-numeric:tabular-nums}
.mcdg-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:.125rem;padding:.125rem .125rem .25rem}
.mcdg-tile{display:flex;flex-direction:column;align-items:center;gap:.25rem;padding:.4375rem .125rem .375rem;border:0;border-radius:.5rem;background:none;min-width:0;cursor:grab}
.mcdg-tile:hover{background:var(--hover)}
.mcdg-tile.dragging{background:var(--accent-soft);box-shadow:inset 0 0 0 1.5px var(--accent)}
.mcdg-pv{display:block}
.mcdg-tl{font-size:.6875rem;line-height:1.2;color:var(--fg);text-align:center;overflow:hidden;max-width:100%;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:anywhere}
.mcdg-tl mark{background:var(--amber-bg);color:inherit;border-radius:2px}
.mcdg-tk{font-size:.625rem;color:var(--fg-2)}
.mcdg-none{padding:1.5rem .75rem;text-align:center;font-size:.8125rem}
.mcdg-none p{margin:0 0 .25rem}
.mcdg-btn{display:inline-flex;align-items:center;gap:.375rem;height:2rem;margin-top:.5rem;padding:0 .75rem;border:1px solid var(--line-2);border-radius:.5rem;background:var(--app);font-size:.8125rem}
.mcdg-btn:hover{background:var(--hover)}
.mcdg-tabs{display:flex;align-items:center;gap:.25rem;padding:.5rem .5rem 0 .75rem}
.mcdg-tabs [role="tablist"]{display:flex;gap:.25rem;flex:1}
.mcdg-tabs [role="tab"]{height:2rem;padding:0 .625rem;border:0;border-radius:.5rem;background:none;font-size:.8125rem;font-weight:500;color:var(--fg-2)}
.mcdg-tabs [role="tab"]:hover{background:var(--hover);color:var(--fg)}
.mcdg-tabs [role="tab"][aria-selected="true"]{background:var(--press);color:var(--fg)}
.mcdg-tp{display:flex;flex-direction:column;flex:1;min-height:0}
.mcdg-lh-plain{display:flex;align-items:center;gap:.375rem;padding:.5rem .5rem .25rem;font-size:.8125rem;color:var(--fg)}
.mcdg-lh{display:flex;align-items:center;gap:.25rem}
.mcdg-beta{position:relative;flex:none;font-size:.625rem;font-weight:600;text-transform:uppercase;letter-spacing:.04em;padding:.0625rem .375rem;border-radius:.25rem;background:var(--purple-bg);color:var(--purple-fg);cursor:help}
.mcdg-tip{display:none;position:absolute;right:0;top:calc(100% + .375rem);width:14rem;padding:.5rem .625rem;border-radius:.5rem;background:var(--pop);box-shadow:var(--sh-pop);color:var(--fg);font-size:.75rem;font-weight:400;text-transform:none;letter-spacing:0;line-height:1.4;z-index:5}
.mcdg-beta:hover .mcdg-tip,.mcdg-beta:focus .mcdg-tip{display:block}
.mcdg-lfoot{position:relative;padding:.375rem .5rem;border-top:1px solid var(--line)}
.mcdg-lchoose{display:flex;align-items:center;gap:.375rem;width:100%;height:2rem;padding:0 .5rem;border:0;border-radius:.5rem;background:none;font-size:.8125rem;color:var(--fg)}
.mcdg-lchoose:hover{background:var(--hover)}
.mcdg-chooser{position:absolute;left:.5rem;right:.5rem;bottom:calc(100% + .25rem);max-height:calc(100dvh - 8rem);overflow-y:auto;overscroll-behavior:contain;padding:.75rem;border-radius:.75rem;background:var(--pop);box-shadow:var(--sh-pop);z-index:6;display:flex;flex-direction:column;gap:.125rem}
.mcdg-chooser>.mcdg-btn{position:sticky;bottom:0;flex:none;box-shadow:0 .75rem 0 .75rem var(--pop)}
.mcdg-chooser .mcdg-hint{margin:0 0 .375rem}
.mcdg-chk{display:flex;align-items:center;gap:.5rem;min-height:2rem;padding:0 .25rem;border-radius:.375rem;font-size:.8125rem;cursor:pointer}
.mcdg-chk:hover{background:var(--hover)}
.mcdg-chk input{margin:0;accent-color:var(--accent)}
.mcdg-beta-s{margin-left:auto}
.mcdg-pad{padding:.5rem .75rem}
.mcdg-left.mcdg-rail{width:3rem;align-items:center;gap:.125rem;padding:.5rem 0;position:relative;overflow:visible}
.mcdg-rsep{width:1.5rem;height:1px;background:var(--line);margin:.25rem 0}
.mcdg-fly{position:absolute;left:calc(100% + .375rem);top:.5rem;width:16rem;max-height:calc(100% - 1rem);display:flex;flex-direction:column;background:var(--pop);border-radius:.75rem;box-shadow:var(--sh-pop);z-index:6;overflow:hidden}
.mcdg-flyh{margin:0;padding:.75rem .75rem 0;font-size:.8125rem;font-weight:600}
.mcdg-btn.pri{background:var(--accent);border-color:var(--accent);color:var(--accent-fg)}
.mcdg-btn.pri:hover{filter:brightness(1.06);background:var(--accent)}
.mcdg-btn:disabled{opacity:.5;cursor:default}
.mcdg-ig{margin:0 0 .125rem .5rem}
.mcdg-igh{margin:0}
.mcdg-igh button{display:flex;align-items:center;gap:.375rem;width:100%;height:1.625rem;border:0;background:none;border-radius:.375rem;padding:0 .25rem;font-size:.75rem;font-weight:500;color:var(--fg-2)}
.mcdg-igh button:hover{background:var(--hover);color:var(--fg)}
.mcdg-igh button[aria-expanded="true"] .mcdg-chev{transform:rotate(90deg)}
.mcdg-ihint{margin:.375rem .25rem 0;font-size:.75rem;line-height:1.45;color:var(--fg-2)}
.mcdg-link{border:0;background:none;padding:0;color:var(--accent);font-size:inherit;text-decoration:underline;text-underline-offset:2px}
.mcdg-link:disabled{color:var(--fg-2);text-decoration:none;cursor:default}
.mcdg-noicon{display:flex;flex-direction:column;align-items:center}
.mcdg-noicon .mcdg-tiles{width:100%;margin-top:.25rem}
.mcdg-ei{color:var(--fg-2);margin-bottom:.375rem}
.mcdg-or{margin-top:.875rem}
.mcdg-dpv{width:2rem;height:1.5rem;display:grid;place-items:center}
.mcdg-dpv img{max-width:1.5rem;max-height:1.5rem;object-fit:contain}
.mcdg-dmng{margin-left:auto;width:1.75rem;height:1.75rem}
.mcdg-addic{margin:.25rem .5rem .5rem}
.mcdg-all{padding:0 .25rem}
.mcdg-allcat{margin:.25rem 0 .375rem;height:1.875rem}
.mcdg-allg{height:20rem;overflow:auto;border:1px solid var(--line);border-radius:.5rem;overscroll-behavior:contain}
.mcdg-allg .mcdg-tiles{row-gap:0;padding:0 .25rem}
.mcdg-tile:disabled{cursor:default}
@media (max-width:60em){.mcdg-left{width:13.5rem}.mcdg-right{width:15rem}}
@media (max-width:45em){.mcdg-side{display:none}}
/* BRD-17: the header folds by the diagram window's width (headerFold.ts); the title keeps 8 rem. */
.mcdg-top[data-fold] .mcdg-crumb{flex:1 1 auto;min-width:8rem;overflow:hidden}
.mcdg-top[data-fold] .mcdg-name{max-width:none;min-width:0}
.mcdg:not(.mcdg-phone) .mcdg-top:is([data-fold="narrow"],[data-fold="tiny"]) .mcdg-back{padding:0;width:2rem;justify-content:center}
.mcdg-av.more{background:var(--sunk);color:var(--fg-2)}
.mcdg-lb[hidden]{display:none}
@media (prefers-reduced-motion:reduce){.mcdg *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;

let injected = false;
export function ensureDiagramStyles() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  if (document.querySelector("style[data-mcdg]")) return;
  const s = document.createElement("style");
  s.setAttribute("data-mcdg", "");
  s.textContent = DIAGRAM_CSS;
  document.head.appendChild(s);
}
