// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Styles for the database block. Injected once into document.head on first mount.
// Uses only design tokens from @misty/canvas/ui/tokens.css; light and dark come free.

import { ADV_CSS } from "./formula/styles";
import { LARGE_CSS } from "./large/styles";

export const CSS = `
.mcdb,.mcdb-layer{font-family:var(--font);color:var(--fg);font-size:.875rem;line-height:1.5;-webkit-font-smoothing:antialiased}
.mcdb *,.mcdb-layer *{box-sizing:border-box}
:where(.mcdb,.mcdb-layer) :where(button,input,textarea){font:inherit;color:inherit;letter-spacing:inherit}
:where(.mcdb,.mcdb-layer) :where(button){cursor:pointer;-webkit-tap-highlight-color:transparent}
.mcdb button:disabled,.mcdb-layer button:disabled{cursor:default}
.mcdb :focus-visible,.mcdb-layer :focus-visible{outline:2px solid var(--accent-ring);outline-offset:1px;border-radius:.375rem}
.mcdb svg.lucide,.mcdb-layer svg.lucide{flex:none;display:block}

.mcdb{margin:.875rem 0 1.125rem;position:relative}
.mcdb-h{display:flex;align-items:center;gap:.5rem;margin-bottom:.375rem;min-width:0}
.mcdb-hi{width:1.625rem;height:1.625rem;border-radius:.4375rem;display:grid;place-items:center;flex:none}
.mcdb-hn{font-size:1.0625rem;font-weight:620;letter-spacing:-.012em;border:0;background:none;outline:none;min-width:0;flex:0 1 auto;padding:2px .25rem;margin-left:-.25rem;border-radius:.375rem;field-sizing:content;max-width:100%}
.mcdb-hn:hover:not(:read-only){background:var(--hover)}
.mcdb-hn:focus{background:var(--hover)}
.mcdb-hc{margin-left:auto;padding-left:.75rem;font-size:.75rem;color:var(--fg-3);font-variant-numeric:tabular-nums;white-space:nowrap}

.mcdb-bar{display:flex;align-items:center;gap:2px;border-bottom:1px solid var(--line);min-height:2.5rem}
.mcdb-tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0;align-self:stretch}
.mcdb-tabs::-webkit-scrollbar{display:none}
.mcdb-tab{border:0;background:none;display:inline-flex;align-items:center;gap:.375rem;height:2.5rem;padding:0 .625rem;font-size:.8125rem;color:var(--fg-3);position:relative;white-space:nowrap;transition:color .2s var(--ease)}
.mcdb-auto{margin-left:.25rem}
.mcdb-autoc{min-width:1.125rem;height:1.125rem;padding:0 .3125rem;border-radius:62.4375rem;background:var(--purple-bg);color:var(--purple-fg);font-size:.6875rem;font-weight:600;display:inline-grid;place-items:center}
.mcdb-tab:hover{color:var(--fg)}
.mcdb-tab[aria-selected="true"]{color:var(--fg);font-weight:500}
.mcdb-tab[aria-selected="true"]::after{content:"";position:absolute;left:.5rem;right:.5rem;bottom:-1px;height:2px;border-radius:2px;background:var(--fg)}
.mcdb-tools{display:flex;align-items:center;gap:1px;flex:none}
.mcdb-ib{width:1.875rem;height:1.875rem;border:0;background:none;border-radius:.5rem;display:inline-grid;place-items:center;color:var(--fg-2);flex:none;padding:0;transition:background .2s var(--ease),color .2s var(--ease),transform .15s var(--ease)}
.mcdb-ib:hover{background:var(--hover);color:var(--fg)}
.mcdb-ib:active{transform:scale(.94);background:var(--press)}
.mcdb-ib.on{color:var(--accent)}
.mcdb-search{width:0;opacity:0;border:0;background:none;outline:none;font-size:.8125rem;transition:width .35s var(--ease),opacity .25s;padding:0;min-width:0}
.mcdb-search.show{width:9.375rem;opacity:1;padding:0 .375rem}
.mcdb-chips{display:flex;gap:.375rem;flex-wrap:wrap;padding:.5rem 0 0}
.mcdb-chip{display:inline-flex;align-items:center;gap:.375rem;height:1.625rem;padding:0 .25rem 0 .625rem;border-radius:62.4375rem;font-size:.75rem;background:var(--accent-soft);color:var(--accent);border:0;max-width:100%;white-space:nowrap}
.mcdb-chip>span{overflow:hidden;text-overflow:ellipsis}
.mcdb-chip-x{width:1.25rem;height:1.25rem;border-radius:50%;display:grid;place-items:center;border:0;background:none;color:inherit;padding:0;flex:none}
.mcdb-chip-x:hover{background:var(--accent-ring)}
.mcdb-view{position:relative}

/* table */
.mcdb-gw{overflow-x:auto;overscroll-behavior-x:contain}
.mcdb-grid{border-collapse:separate;border-spacing:0;font-size:.875rem;min-width:100%;table-layout:fixed}
.mcdb-grid th{height:2.25rem;padding:0;text-align:left;font-weight:500;color:var(--fg-3);font-size:.7813rem;border-bottom:1px solid var(--line-2);border-right:1px solid var(--line);white-space:nowrap;background:var(--app)}
.mcdb-grid th:last-child,.mcdb-grid td:last-child{border-right:0}
.mcdb-hcell{width:100%;height:2.25rem;display:flex;align-items:center;gap:.375rem;padding:0 .625rem;border:0;background:none;color:inherit;font-weight:500;font-size:.7813rem;text-align:left;overflow:hidden}
.mcdb-hcell span{overflow:hidden;text-overflow:ellipsis}
.mcdb-hcell:hover{background:var(--hover);color:var(--fg)}
.mcdb-sortic{margin-left:auto;color:var(--accent)}
.mcdb-grid td{height:2.5rem;padding:0;border-bottom:1px solid var(--line);border-right:1px solid var(--line);vertical-align:middle;position:relative;background:var(--app)}
.mcdb-grid tbody tr:hover td{background:var(--panel)}
.mcdb-cin{padding:0 .625rem;height:2.5rem;display:flex;align-items:center;gap:.375rem;min-width:0;overflow:hidden;white-space:nowrap;width:100%;border:0;background:none;text-align:left;color:inherit;font-size:.875rem}
button.mcdb-cin{cursor:pointer}
button.mcdb-cin:hover{background:var(--hover)}
button.mcdb-cin:disabled{cursor:default;background:none}
.mcdb-ct{display:flex;align-items:center;gap:.375rem;padding:0 .375rem 0 .625rem;height:2.5rem}
.mcdb-ce{flex:1;min-width:0;border:0;background:none;outline:none;padding:0;height:100%;font-size:.875rem;color:var(--fg);text-overflow:ellipsis}
.mcdb-ce::placeholder{color:var(--fg-4)}
.mcdb-ct .mcdb-ce{font-weight:500}
.mcdb-ct .mcdb-ce::placeholder{font-weight:400}
.mcdb-num{justify-content:flex-end;font-variant-numeric:tabular-nums}
.mcdb-num .mcdb-ce{text-align:right;font-variant-numeric:tabular-nums}
.mcdb-peekbtn{display:inline-flex;align-items:center;gap:.25rem;height:1.5rem;padding:0 .4375rem;border-radius:.375rem;border:0;background:var(--app);box-shadow:inset 0 0 0 1px var(--line-2),var(--sh-1);font-size:.7188rem;color:var(--fg-2);opacity:0;transition:opacity .2s var(--ease);flex:none}
.mcdb-grid tr:hover .mcdb-peekbtn,.mcdb-peekbtn:focus-visible{opacity:1}
.mcdb-addcol{text-align:center}
.mcdb-addcol button{width:1.75rem;height:1.75rem;margin:.25rem auto;border:0;border-radius:.4375rem;background:none;color:var(--fg-2);display:grid;place-items:center;transition:background .15s var(--ease),color .15s var(--ease),box-shadow .15s var(--ease)}
.mcdb-addcol button:hover{background:var(--accent-soft);color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-ring)}
.mcdb-addcol button:active{transform:scale(.94)}
.mcdb-grid tfoot td{height:2.125rem;border-bottom:0;font-size:.75rem;color:var(--fg-3);background:var(--app)}
.mcdb-grid tfoot tr:hover td{background:var(--app)}
.mcdb-grid tfoot .mcdb-cin{height:2.125rem;font-variant-numeric:tabular-nums;font-size:.75rem}
.mcdb-grid tfoot b{font-weight:500;color:var(--fg-2);margin-left:.25rem}
.mcdb-newrow{display:flex;align-items:center;gap:.5rem;height:2.375rem;padding:0 .625rem;color:var(--fg-3);font-size:.8438rem;border:0;background:none;width:100%;border-bottom:1px solid var(--line);text-align:left;position:sticky;left:0}
.mcdb-newrow:hover{background:var(--hover);color:var(--fg)}
.mcdb-nomatch{padding:1.375rem .625rem;color:var(--fg-3);font-size:.8438rem;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}

.mcdb-pill{display:inline-flex;align-items:center;gap:.375rem;height:1.375rem;padding:0 .5rem;border-radius:.375rem;font-size:.7813rem;font-weight:500;white-space:nowrap;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;flex:none}
.mcdb-pt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcdb-pill.st::before{content:"";width:.375rem;height:.375rem;border-radius:50%;background:currentColor;opacity:.85;flex:none}
.mcdb-c-gray{background:var(--gray-bg);color:var(--gray-fg)} .mcdb-c-blue{background:var(--blue-bg);color:var(--blue-fg)} .mcdb-c-amber{background:var(--amber-bg);color:var(--amber-fg)} .mcdb-c-green{background:var(--green-bg);color:var(--green-fg)}
.mcdb-c-red{background:var(--red-bg);color:var(--red-fg)} .mcdb-c-purple{background:var(--purple-bg);color:var(--purple-fg)} .mcdb-c-pink{background:var(--pink-bg);color:var(--pink-fg)}
.mcdb-person{display:inline-flex;align-items:center;gap:.4375rem;font-size:.8438rem;white-space:nowrap;min-width:0}
.mcdb-person>span:last-child{overflow:hidden;text-overflow:ellipsis}
.mcdb-person.former>span:last-child{text-decoration:line-through;color:var(--fg-2)}
.mcdb-av{width:1.25rem;height:1.25rem;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:.5313rem;font-weight:600;letter-spacing:.02em;flex:none;overflow:hidden}
.mcdb-av img{width:100%;height:100%;object-fit:cover}
.mcdb-av.xs{width:1rem;height:1rem;font-size:.4688rem}
.mcdb-av.md{width:1.5rem;height:1.5rem;font-size:.5938rem}
.mcdb-emptyc{color:var(--fg-4);font-size:.8125rem}
.mcdb-prog{display:flex;align-items:center;gap:.5rem;width:100%}
.mcdb-prog i{flex:1;height:.3125rem;border-radius:.1875rem;background:var(--hover);overflow:hidden;position:relative;display:block}
.mcdb-prog i b{position:absolute;inset:0 auto 0 0;background:var(--accent);border-radius:.1875rem;transition:width .3s var(--ease)}
.mcdb-prog span{font-variant-numeric:tabular-nums;font-size:.7813rem;color:var(--fg-2);width:2.25rem;text-align:right}
.mcdb-url{color:var(--fg-2);text-decoration:underline;text-decoration-color:var(--line-2);text-underline-offset:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcdb-url:hover{color:var(--accent)}
.mcdb-cbx{width:1.125rem;height:1.125rem;flex:none;border-radius:.3125rem;border:0;box-shadow:inset 0 0 0 1.5px var(--line-2);background:var(--app);display:grid;place-items:center;color:transparent;padding:0;transition:background .2s var(--ease),box-shadow .2s var(--ease)}
.mcdb-cbx:hover:not(:disabled){box-shadow:inset 0 0 0 1.5px var(--fg-3)}
.mcdb-cbx.on{background:var(--accent);box-shadow:none;color:var(--accent-fg)}

/* kanban */
.mcdb-kan{display:flex;gap:.75rem;overflow-x:auto;padding:.75rem 2px .375rem;scroll-snap-type:x mandatory;overscroll-behavior-x:contain}
.mcdb-kcol{flex:0 0 16.5rem;scroll-snap-align:start;display:flex;flex-direction:column;gap:.5rem;border-radius:.75rem;padding:.5rem;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);transition:background .2s}
.mcdb-kcol.over{background:var(--accent-soft)}
.mcdb-khead{display:flex;align-items:center;gap:.5rem;padding:2px 2px .25rem;font-size:.7813rem;color:var(--fg-3);min-height:1.875rem}
.mcdb-khead .kc{font-variant-numeric:tabular-nums}
.mcdb-khead .mcdb-ib{width:1.625rem;height:1.625rem;margin-left:auto}
.mcdb-kcard{background:var(--app);border-radius:.625rem;padding:.625rem .75rem;box-shadow:inset 0 0 0 1px var(--line),var(--sh-1);display:flex;flex-direction:column;gap:.5rem;cursor:pointer;transition:box-shadow .25s var(--ease),transform .25s var(--ease),opacity .2s;text-align:left;border:0;width:100%;color:inherit}
.mcdb-kcard.movable{cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.mcdb-kcard.picked{box-shadow:0 0 0 2px var(--accent),var(--sh-card);transform:translateY(-1px)}
.mcdb-kan.dragging{scroll-snap-type:none}
.mcdb-kan.dragging .mcdb-kcard{cursor:grabbing}
.mcdb-kan.dragging .mcdb-kcard:hover{transform:none}
.mcdb-kdrop{height:.1875rem;border-radius:2px;background:var(--accent);margin:-.25rem .25rem;flex:none;animation:mcdb-kdrop .15s var(--ease)}
@keyframes mcdb-kdrop{from{opacity:0;transform:scaleX(.6)}}
.mcdb-kghost{position:fixed;z-index:2000;pointer-events:none;font-family:var(--font);color:var(--fg);font-size:.875rem;line-height:1.5;-webkit-font-smoothing:antialiased;background:var(--app);border-radius:.625rem;padding:.625rem .75rem;display:flex;flex-direction:column;gap:.5rem;box-shadow:0 0 0 1px var(--line-2),var(--sh-pop);transform:rotate(1.5deg) scale(1.02);opacity:.96}
.mcdb-kghost svg.lucide{flex:none;display:block}
.mcdb-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.mcdb-kcard:hover{box-shadow:inset 0 0 0 1px var(--line-2),var(--sh-card);transform:translateY(-1px)}
.mcdb-kcard.dragging{opacity:.4}
.mcdb-kt{font-size:.875rem;font-weight:500;line-height:1.4;overflow-wrap:anywhere}
.mcdb-kt.untitled{color:var(--fg-4);font-weight:400}
.mcdb-km{display:flex;flex-wrap:wrap;gap:.375rem;align-items:center;font-size:.75rem;color:var(--fg-3)}
.mcdb-km>span{display:inline-flex;gap:.3125rem;align-items:center}
.mcdb-km:empty{display:none}
.mcdb-kadd{border:0;background:none;display:flex;align-items:center;gap:.375rem;height:2rem;padding:0 .375rem;border-radius:.5rem;color:var(--fg-3);font-size:.8125rem}
.mcdb-kadd:hover{background:var(--hover);color:var(--fg)}
.mcdb-hint{color:var(--fg-3);padding:1rem 0;font-size:.8438rem;margin:0;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}

/* calendar */
.mcdb-cal{padding-top:.625rem}
.mcdb-calh{display:flex;align-items:center;gap:.375rem;margin-bottom:.5rem}
.mcdb-calh b{font-size:.875rem;font-weight:600;margin-right:auto}
.mcdb-calg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-radius:.75rem;overflow:hidden;box-shadow:inset 0 0 0 1px var(--line);background:var(--line);gap:1px}
.mcdb-dow{background:var(--panel);font-size:.7188rem;color:var(--fg-3);padding:.375rem .5rem;text-transform:uppercase;letter-spacing:.06em}
.mcdb-day{background:var(--app);min-height:5.75rem;padding:.375rem;display:flex;flex-direction:column;gap:.25rem;min-width:0;position:relative}
.mcdb-day.out{background:var(--panel)} .mcdb-day.out .mcdb-dn{color:var(--fg-4)}
.mcdb-dn{font-size:.75rem;color:var(--fg-3);font-variant-numeric:tabular-nums;width:1.375rem;height:1.375rem;display:grid;place-items:center;border-radius:50%}
.mcdb-day.today .mcdb-dn{background:var(--accent);color:var(--accent-fg);font-weight:600}
.mcdb-dadd{position:absolute;top:.3125rem;right:.3125rem;width:1.375rem;height:1.375rem;border-radius:.375rem;border:0;background:none;color:var(--fg-3);display:grid;place-items:center;opacity:0;transition:opacity .2s var(--ease)}
.mcdb-day:hover .mcdb-dadd,.mcdb-dadd:focus-visible{opacity:1}
.mcdb-dadd:hover{background:var(--hover);color:var(--fg)}
.mcdb-cev{border:0;text-align:left;font-size:.75rem;padding:.1875rem .375rem;border-radius:.375rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500;width:100%;display:block;height:auto;transition:filter .2s}
.mcdb-cev:hover{filter:brightness(.97)}
.mcdb-agenda{display:flex;flex-direction:column;gap:.875rem;padding-top:.375rem}
.mcdb-ad{font-size:.75rem;color:var(--fg-3);margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.06em}
.mcdb-ai{display:flex;gap:.625rem;align-items:center;padding:.625rem .75rem;min-height:2.75rem;border-radius:.625rem;box-shadow:inset 0 0 0 1px var(--line);margin-bottom:.375rem;background:var(--app);border:0;width:100%;text-align:left;font-size:.875rem}
.mcdb-ai .dot{width:.5rem;height:.5rem;border-radius:50%;flex:none;background:currentColor}
.mcdb-ai .t{flex:1;font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* gallery */
.mcdb-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(12.5rem,1fr));gap:.75rem;padding-top:.75rem}
.mcdb-gcard{border-radius:.875rem;padding:.3125rem;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);border:0;text-align:left;color:inherit;transition:transform .35s var(--ease),box-shadow .35s var(--ease);min-width:0;display:flex;flex-direction:column}
.mcdb-gcard:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--line-2),var(--sh-card)}
.mcdb-gcov{height:5.75rem;border-radius:.625rem;display:grid;place-items:center}
.mcdb-gcov svg{opacity:.8}
.mcdb-gb{padding:.625rem .5rem .375rem;display:flex;flex-direction:column;gap:.375rem;min-width:0}
.mcdb-gt{font-weight:550;font-size:.875rem;overflow-wrap:anywhere}
.mcdb-gt.untitled{color:var(--fg-4);font-weight:400}
.mcdb-gnew{display:grid;place-items:center;min-height:9.375rem;color:var(--fg-3)}
.mcdb-gnew>span{display:flex;gap:.375rem;align-items:center}

/* layer: popovers, sheets, modals, side peek */
.mcdb-scrim{position:fixed;inset:0;z-index:1002;background:rgba(10,10,14,.32);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:mcdb-fade .25s var(--ease)}
.mcdb-scrim.clear{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}
.mcdb-pop{position:fixed;z-index:1003;min-width:13.75rem;max-width:min(20rem,calc(100vw - 1rem));max-height:min(26.25rem,calc(100vh - 1.5rem));overflow:auto;background:var(--pop);border-radius:.75rem;box-shadow:var(--sh-pop);padding:.3125rem;animation:mcdb-pop .22s var(--ease);overscroll-behavior:contain}
.mcdb-sheet{position:fixed;left:0;right:0;bottom:0;z-index:1003;background:var(--pop);border-radius:1.25rem 1.25rem 0 0;box-shadow:0 -12px 40px -12px rgba(0,0,0,.35);max-height:78vh;overflow:auto;padding:.375rem .625rem calc(.875rem + env(safe-area-inset-bottom,0px));animation:mcdb-up .42s var(--ease);overscroll-behavior:contain}
.mcdb-grab{width:2.375rem;height:.25rem;border-radius:2px;background:var(--line-2);margin:.375rem auto .5rem}
.mcdb-sht{font-size:.9375rem;font-weight:600;padding:2px .5rem .5rem}
.mcdb-mh{font-size:.6875rem;letter-spacing:.07em;text-transform:uppercase;color:var(--fg-3);padding:.5rem .625rem .25rem;display:flex;align-items:center;gap:.375rem}
.mcdb-mi{display:flex;align-items:center;gap:.625rem;width:100%;min-height:2.125rem;padding:.25rem .625rem;border:0;background:none;border-radius:.5rem;text-align:left;font-size:.8438rem;color:var(--fg)}
.mcdb-mi:hover,.mcdb-mi.on{background:var(--hover)}
.mcdb-mi>svg{color:var(--fg-2)}
.mcdb-mi .mk{margin-left:auto;font-size:.7188rem;color:var(--fg-3);font-family:var(--mono);white-space:nowrap}
.mcdb-mi .chk{margin-left:auto;color:var(--accent);display:grid}
.mcdb-mi .lbl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcdb-mi.danger,.mcdb-mi.danger>svg{color:var(--red-fg)}
.mcdb-msep{height:1px;background:var(--line);margin:.3125rem .25rem}
.mcdb-pad{padding:.375rem}
.mcdb-pin{width:100%;height:2.125rem;border:0;border-radius:.5rem;box-shadow:inset 0 0 0 1px var(--line-2);background:var(--app);padding:0 .625rem;font-size:.8438rem;outline:none;color:var(--fg)}
.mcdb-pin:focus{box-shadow:inset 0 0 0 1.5px var(--accent)}
.mcdb-pin:disabled{opacity:.7}
.mcdb-note{font-size:.75rem;color:var(--fg-3);padding:0 .625rem .375rem}
.mcdb-range{display:flex;gap:.625rem;align-items:center;min-width:15rem;padding:.625rem}
.mcdb-range input{flex:1;accent-color:var(--accent)}
.mcdb-range b{font-variant-numeric:tabular-nums;width:2.75rem;text-align:right;font-weight:550}
.mcdb-sheet .mcdb-mi{min-height:2.875rem;font-size:.9375rem;padding:.375rem .625rem}
.mcdb-compact .mcdb-pin,.mcdb-compact textarea,.mcdb-compact input{font-size:1rem}
.mcdb-compact .mcdb-pin{height:2.625rem}

.mcdb-btn{height:2rem;border:0;border-radius:.5rem;padding:0 .75rem;display:inline-flex;align-items:center;justify-content:center;gap:.4375rem;font-size:.8125rem;font-weight:500;background:var(--app);color:var(--fg);box-shadow:inset 0 0 0 1px var(--line-2),var(--sh-1);transition:background .2s var(--ease),transform .15s var(--ease),opacity .2s;white-space:nowrap}
.mcdb-btn:hover{background:var(--panel)}
.mcdb-btn:active{transform:scale(.98)}
.mcdb-btn.primary{background:var(--fg);color:var(--app);box-shadow:none}
.mcdb-btn.primary:hover{filter:brightness(1.15)}
.mcdb-btn.primary:disabled{opacity:.4;filter:none;transform:none}
.mcdb-btn.ghost{box-shadow:none;background:none;color:var(--fg-2)} .mcdb-btn.ghost:hover{background:var(--hover);color:var(--fg)}
.mcdb-btn.sm{height:1.75rem;padding:0 .625rem;font-size:.7813rem;border-radius:.4375rem}
.mcdb-compact .mcdb-btn{height:2.625rem;padding:0 1rem;font-size:.875rem}

.mcdb-modal{position:fixed;z-index:1003;left:50%;top:50%;transform:translate(-50%,-50%);width:min(35rem,calc(100vw - 1.5rem));max-height:calc(100vh - 2rem);overflow:auto;background:var(--pop);border-radius:1.125rem;box-shadow:var(--sh-pop);animation:mcdb-modal .4s var(--ease)}
.mcdb-modal.mcdb-compact{top:auto;bottom:0;left:0;right:0;transform:none;width:auto;border-radius:1.25rem 1.25rem 0 0;max-height:88vh;animation:mcdb-up .45s var(--ease);padding-bottom:env(safe-area-inset-bottom,0px)}
.mcdb-mhd{display:flex;align-items:flex-start;gap:.75rem;padding:1.25rem 1.25rem 0}
.mcdb-mhd h2{font-size:1.125rem;font-weight:650;letter-spacing:-.015em;margin:0}
.mcdb-mhd p{margin:.25rem 0 0;color:var(--fg-3);font-size:.8438rem}
.mcdb-mhd .mcdb-ib{margin-left:auto;width:2rem;height:2rem}
.mcdb-mbd{padding:1rem 1.25rem}
.mcdb-mft{display:flex;justify-content:flex-end;gap:.5rem;padding:0 1.25rem 1.25rem;flex-wrap:wrap}
.mcdb-drop{border-radius:.75rem;border:1.5px dashed var(--line-2);padding:1.125rem;display:flex;flex-direction:column;align-items:center;gap:.5rem;text-align:center;color:var(--fg-3);font-size:.8125rem;transition:background .2s,border-color .2s}
.mcdb-drop.over{background:var(--accent-soft);border-color:var(--accent)}
.mcdb-drop b{color:var(--fg);font-weight:550}
.mcdb-drop label{color:var(--accent);cursor:pointer;font-weight:500}
.mcdb-or{display:flex;align-items:center;gap:.5rem;margin:.875rem 0 .375rem;font-size:.7813rem;color:var(--fg-3)}
.mcdb-or .mcdb-btn{margin-left:auto}
textarea.mcdb-pin{height:7.5rem;padding:.625rem;resize:vertical;font-family:var(--mono);font-size:.7813rem;line-height:1.55;display:block}
.mcdb-compact textarea.mcdb-pin{font-size:1rem}
.mcdb-prev{margin-top:.75rem;overflow:auto;border-radius:.625rem;box-shadow:inset 0 0 0 1px var(--line);max-height:12.5rem}
.mcdb-prev table{border-collapse:collapse;font-size:.7813rem;width:100%}
.mcdb-prev th,.mcdb-prev td{padding:.375rem .625rem;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;max-width:13.75rem;overflow:hidden;text-overflow:ellipsis}
.mcdb-prev th{color:var(--fg-3);font-weight:500;background:var(--panel);position:sticky;top:0}
.mcdb-prev th small{display:flex;align-items:center;gap:.25rem;font-weight:400;color:var(--accent);font-size:.6875rem}
.mcdb-prevn{font-size:.75rem;color:var(--fg-3);margin-top:.375rem}
.mcdb-err{font-size:.7813rem;color:var(--red-fg);margin-top:.5rem;display:flex;gap:.375rem;align-items:center}

.mcdb-side{position:fixed;top:0;right:0;bottom:0;width:23.75rem;max-width:100vw;z-index:1001;border-left:1px solid var(--line);background:var(--app);display:flex;flex-direction:column;min-height:0;box-shadow:-24px 0 60px -40px rgba(0,0,0,.35);animation:mcdb-in .4s var(--ease)}
.mcdb-side.mcdb-compact{inset:0;width:auto;border-left:0;animation:mcdb-up .45s var(--ease)}
.mcdb-shd{height:3rem;display:flex;align-items:center;gap:.375rem;padding:0 .5rem 0 1rem;border-bottom:1px solid var(--line);flex:none;font-size:.8125rem;color:var(--fg-3);white-space:nowrap}
.mcdb-shd>span{overflow:hidden;text-overflow:ellipsis}
.mcdb-shd .grow{flex:1}
.mcdb-shd .mcdb-ib{width:2rem;height:2rem}
.mcdb-compact .mcdb-shd{height:3.375rem}
.mcdb-compact .mcdb-shd .mcdb-ib{width:2.5rem;height:2.5rem}
.mcdb-sbd{flex:1;overflow:auto;padding:1.125rem 1.125rem 2.5rem;overscroll-behavior:contain}
.mcdb-side .mcdb-ptitle{font-size:1.5rem;font-weight:680;letter-spacing:-.022em;line-height:1.2;outline:none;margin:0 0 1rem;border:0;background:none;width:100%;padding:0;color:var(--fg);resize:none;field-sizing:content;font-family:inherit;overflow:hidden}
.mcdb-side .mcdb-ptitle::placeholder{color:var(--fg-4)}
.mcdb-props{display:grid;grid-template-columns:7.5rem minmax(0,1fr);gap:2px .5rem;align-items:center;font-size:.8438rem}
.mcdb-pk{display:flex;align-items:center;gap:.5rem;color:var(--fg-3);height:2.25rem;min-width:0;white-space:nowrap;overflow:hidden}
.mcdb-pk span{overflow:hidden;text-overflow:ellipsis}
.mcdb-pk:has(.mcdb-pdesc){flex-wrap:wrap;height:auto;min-height:2.25rem;padding:.5rem 0 .25rem;row-gap:2px;white-space:normal}
.mcdb-pdesc{flex-basis:100%;padding-left:1.375rem;color:var(--fg-3);font-size:.75rem;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}
.mcdb-pv{min-height:2.25rem;display:flex;align-items:center;gap:.25rem;flex-wrap:wrap;border-radius:.5rem;padding:0 .5rem;min-width:0;border:0;background:none;text-align:left;width:100%;color:inherit;font-size:.8438rem}
button.mcdb-pv:hover:not(:disabled),div.mcdb-pv:hover{background:var(--hover)}
.mcdb-pv .mcdb-ce{font-size:.8438rem;height:2.25rem}
.mcdb-compact .mcdb-pk,.mcdb-compact .mcdb-pv{min-height:2.75rem}
.mcdb-compact .mcdb-pv .mcdb-ce{font-size:1rem;height:2.75rem}
.mcdb-notes{margin-top:1.25rem;border-top:1px solid var(--line);padding-top:1rem}
.mcdb-notes textarea{width:100%;min-height:7.5rem;border:0;outline:none;background:none;resize:none;font-size:.9375rem;line-height:1.7;color:var(--fg);padding:0;field-sizing:content;font-family:inherit}
.mcdb-notes textarea::placeholder{color:var(--fg-4)}
.mcdb-compact .mcdb-notes textarea{font-size:1rem}

/* compact */
.mcdb-compact .mcdb-ib{width:2.375rem;height:2.375rem}
.mcdb-compact .mcdb-tab{height:2.75rem}
.mcdb-compact .mcdb-search.show{width:6.875rem;font-size:1rem}
.mcdb-compact .mcdb-gw td:first-child,.mcdb-compact .mcdb-gw th:first-child{position:sticky;left:0;z-index:1;max-width:8.25rem;box-shadow:var(--sh-edge,6px 0 8px -6px rgba(0,0,0,.18))}
.mcdb-ttl{display:block;width:100%;min-height:2.75rem;padding:0 .625rem;border:0;background:none;color:var(--fg);font:inherit;font-size:.9375rem;font-weight:500;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.mcdb-ttl.empty{color:var(--fg-3);font-weight:400}
.mcdb-ttl:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:.25rem}
.mcdb-compact .mcdb-kcol{flex-basis:78%}
.mcdb-compact .mcdb-gal{grid-template-columns:repeat(auto-fill,minmax(8.75rem,1fr))}
.mcdb-compact .mcdb-ce{font-size:1rem}
.mcdb-compact .mcdb-peekbtn{opacity:1;height:1.875rem}
.mcdb-compact .mcdb-newrow,.mcdb-compact .mcdb-kadd{min-height:2.75rem}
.mcdb-compact .mcdb-cev{padding:.3125rem .375rem}
.mcdb-compact .mcdb-chip{height:2rem}
.mcdb-compact .mcdb-chip-x{width:1.75rem;height:1.75rem}

/* UX pass: grid selection, resize, reorder, search highlight, rules, options, empty states */
mark.mcdb-hl{background:var(--amber-bg);color:inherit;border-radius:.1875rem;box-shadow:0 0 0 1px var(--amber-bg)}
.mcdb-grid td.hit{box-shadow:inset 0 -2px 0 var(--amber-fg)}
.mcdb-grid td.sel,.mcdb-grid tbody tr:hover td.sel{background:var(--accent-soft)}
.mcdb-grid tbody td:focus-within::after{content:"";position:absolute;inset:0;border:2px solid var(--accent);border-radius:.1875rem;pointer-events:none;z-index:2}
.mcdb-grid td:focus{outline:none}
.mcdb-grid th{position:relative}
.mcdb-grid th[aria-sort] .mcdb-hcell{color:var(--fg-2)}
.mcdb-sortic{display:inline-flex;align-items:center;gap:1px}
.mcdb-sortic small{font-size:.625rem;font-variant-numeric:tabular-nums}
.mcdb-rsz{position:absolute;top:0;right:-.25rem;width:.5rem;height:100%;cursor:col-resize;z-index:2;touch-action:none;outline:none}
.mcdb-rsz::after{content:"";position:absolute;top:.5rem;bottom:.5rem;left:.1875rem;width:2px;border-radius:1px;background:transparent;transition:background .15s}
.mcdb-rsz:hover::after,.mcdb-rsz.on::after,.mcdb-rsz:focus-visible::after{background:var(--accent)}
.mcdb-grid th.drop-b{box-shadow:inset 2px 0 0 var(--accent)}
.mcdb-grid th.drop-a{box-shadow:inset -2px 0 0 var(--accent)}
.mcdb-grid tr.drop-b td{box-shadow:inset 0 2px 0 var(--accent)}
.mcdb-grid tr.drop-a td{box-shadow:inset 0 -2px 0 var(--accent)}
.mcdb-grid tr.dragging td{opacity:.45}
.mcdb-grid tr.mcdb-spacer td{border:0;padding:0;background:none}
.mcdb-grid tbody{overflow-anchor:none}
.mcdb-ct.grip{padding-left:2px}
.mcdb-grip{width:1.25rem;height:1.75rem;flex:none;border:0;background:none;border-radius:.3125rem;display:grid;place-items:center;color:var(--fg-3);cursor:grab;opacity:0;touch-action:none;padding:0;transition:opacity .15s var(--ease)}
.mcdb-grid tr:hover .mcdb-grip,.mcdb-grip:focus-visible{opacity:1}
.mcdb-grip:hover{background:var(--hover);color:var(--fg)}
.mcdb-compact .mcdb-grip{opacity:.6;width:1.625rem}
.mcdb-chip-b{display:inline-flex;align-items:center;gap:.375rem;border:0;background:none;color:inherit;padding:0;font-size:inherit;min-width:0;max-width:100%}
.mcdb-chip-b>span{overflow:hidden;text-overflow:ellipsis}
.mcdb-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:.375rem;padding:2.25rem 1rem;border:1px dashed var(--line-2);border-radius:.75rem;margin-top:.75rem;color:var(--fg-3);font-size:.8438rem}
.mcdb-empty b{color:var(--fg);font-weight:600;font-size:.9063rem}
.mcdb-empty-ic{width:2.25rem;height:2.25rem;border-radius:.625rem;display:grid;place-items:center;background:var(--sunk);color:var(--fg-2);margin-bottom:.25rem}
.mcdb-empty-acts{display:flex;gap:.5rem;margin-top:.5rem;flex-wrap:wrap;justify-content:center}
.mcdb-rule{display:flex;align-items:center;gap:.375rem;padding:.1875rem .25rem .1875rem .625rem;min-height:2.25rem;font-size:.8438rem}
.mcdb-rule .n{width:1rem;color:var(--fg-3);font-size:.7188rem;font-variant-numeric:tabular-nums}
.mcdb-rule .lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcdb-rule .mcdb-ib{width:1.625rem;height:1.625rem}
.mcdb-rule .mcdb-ib:disabled{opacity:.35}
.mcdb-pop:has(.mcdb-rule),.mcdb-pop:has(.mcdb-opts){min-width:18.75rem;max-width:min(22.5rem,calc(100vw - 1rem))}
.mcdb-fchips{display:flex;flex-wrap:wrap;gap:.25rem;padding:2px .375rem .375rem}
.mcdb-badge{min-width:1rem;height:1rem;border-radius:.5rem;background:var(--accent);color:var(--accent-fg);font-size:.6563rem;display:inline-grid;place-items:center;padding:0 .25rem;font-variant-numeric:tabular-nums}
.mcdb-mi:disabled{opacity:.4}
.mcdb-mi>.lbl{flex:1 1 auto}
.mcdb-opts ul{list-style:none;margin:0;padding:0 2px}
.mcdb-opts li{display:flex;align-items:center;gap:.25rem;flex-wrap:wrap;padding:2px .25rem}
.mcdb-opts li .mcdb-pin{flex:1;min-width:0;height:1.875rem;width:auto}
.mcdb-opts li .mcdb-ib{width:1.625rem;height:1.625rem}
.mcdb-opts li .mcdb-ib:disabled{opacity:.35}
.mcdb-tone{width:1.25rem;height:1.25rem;border-radius:.375rem;border:0;padding:0;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 1px var(--line-2)}
.mcdb-tones{display:flex;gap:.375rem;flex-basis:100%;padding:.375rem 0 .25rem 1.75rem}
.mcdb-tones .mcdb-tone{width:1.5rem;height:1.5rem}
.mcdb-tones .mcdb-tone[aria-checked="true"]{box-shadow:0 0 0 2px var(--app),0 0 0 4px var(--accent)}
.mcdb-optadd{display:flex;gap:.375rem;align-items:center}
.mcdb-optadd .mcdb-pin{flex:1}
.mcdb-pnav{display:inline-flex;align-items:center;gap:2px;margin-right:.25rem}
.mcdb-pcount{font-size:.75rem;color:var(--fg-3);font-variant-numeric:tabular-nums;margin-right:.25rem}
.mcdb-shd .mcdb-ib:disabled{opacity:.35}
.mcdb-gcov.img{overflow:hidden;background:var(--sunk)}
.mcdb-gcov.img img{width:100%;height:100%;object-fit:cover;display:block}
.mcdb-side:focus{outline:none}
.mcdb-compact .mcdb-opts li .mcdb-ib,.mcdb-compact .mcdb-rule .mcdb-ib{width:2.375rem;height:2.375rem}
.mcdb-compact .mcdb-rsz{width:1rem;right:-.5rem}

/* Adding a field: column highlight, naming popover; column overlays; field descriptions */
.mcdb-gw{position:relative}
.mcdb-colmark{position:absolute;top:0;pointer-events:none;z-index:3;border-radius:.1875rem}
.mcdb-colmark.flash{background:color-mix(in srgb,var(--accent) 9%,transparent);box-shadow:inset 0 0 0 2px var(--accent);animation:mcdb-colflash 1.2s var(--ease) forwards}
.mcdb-colmark.hover{background:var(--hover);border-radius:0}
.mcdb-colmark.edge{background:color-mix(in srgb,var(--accent) 6%,transparent);box-shadow:inset 2px 0 0 var(--accent),inset -2px 0 0 var(--accent);border-radius:0}
@keyframes mcdb-colflash{0%,55%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.mcdb-colmark.flash{animation-name:none!important}}
.mcdb-grid th.desc .mcdb-hcell{padding-right:2rem}
.mcdb-hinfo-w{position:absolute;right:.5rem;top:50%;transform:translateY(-50%);z-index:4;line-height:0}
.mcdb-hinfo{width:1.5rem;height:1.5rem;border:0;border-radius:.375rem;background:none;color:var(--fg-3);display:grid;place-items:center;padding:0}
.mcdb-hinfo:hover,.mcdb-hinfo:focus-visible{background:var(--hover);color:var(--fg)}
.mcdb-tip{display:none;position:absolute;right:-.25rem;top:calc(100% + .5rem);width:max-content;max-width:min(17.5rem,70vw);padding:.5rem .625rem;border-radius:.5rem;background:var(--fg);color:var(--app);font-size:.7813rem;font-weight:400;line-height:1.45;letter-spacing:0;text-transform:none;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;box-shadow:var(--sh-pop);z-index:6;pointer-events:auto}
.mcdb-hinfo-w:hover .mcdb-tip,.mcdb-hinfo:focus + .mcdb-tip{display:block;animation:mcdb-fade .15s var(--ease)}
.mcdb-pop:has(.mcdb-newf),.mcdb-pop:has(.mcdb-descb){min-width:18.75rem;max-width:min(21.25rem,calc(100vw - 1rem))}
.mcdb-newf-name{font-weight:550}
.mcdb-types{display:grid;grid-template-columns:1fr 1fr;gap:2px;padding:0 .25rem .25rem}
.mcdb-type{display:flex;align-items:center;gap:.5rem;height:2rem;padding:0 .5rem;border:0;border-radius:.4375rem;background:none;font-size:.8125rem;color:var(--fg);text-align:left}
.mcdb-type svg{color:var(--fg-3)}
.mcdb-type:hover{background:var(--hover)}
.mcdb-type.on{background:var(--accent-soft);color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-ring)}
.mcdb-type.on svg{color:var(--accent)}
.mcdb-newf-ft{display:flex;align-items:center;gap:.375rem;padding:.375rem .5rem .25rem;border-top:1px solid var(--line);margin-top:2px}
.mcdb-hintk{flex:1;font-size:.7188rem;color:var(--fg-3)}
.mcdb-hintk kbd{font-family:var(--font);font-size:.6563rem;padding:1px .3125rem;border-radius:.25rem;box-shadow:inset 0 0 0 1px var(--line-2);background:var(--sunk);color:var(--fg-2)}
textarea.mcdb-pin.mcdb-desc{height:auto;min-height:5.25rem;font-family:var(--font);font-size:.8438rem;line-height:1.45}
.mcdb-compact .mcdb-type{height:2.75rem;font-size:.9375rem}
.mcdb-compact .mcdb-addcol button{width:2.25rem;height:2.25rem}

/* Open items: typed filters, fields per view, calendar drag + tray */
.mcdb-chip.draft{background:none;box-shadow:inset 0 0 0 1px var(--accent-ring);border-style:dashed}
.mcdb-pop:has(.mcdb-filters),.mcdb-pop:has(.mcdb-fields){min-width:21.25rem;max-width:min(26.25rem,calc(100vw - 1rem));max-height:min(32.5rem,calc(100vh - 1.5rem))}
.mcdb-frule{padding:.25rem .25rem .375rem .5rem;border-radius:.625rem;margin:0 2px .25rem}
.mcdb-frule.draft{background:color-mix(in srgb,var(--accent-soft) 45%,transparent)}
.mcdb-frow{display:flex;align-items:center;gap:.375rem;min-height:2.125rem}
.mcdb-ffield{display:inline-flex;align-items:center;gap:.375rem;font-size:.8125rem;font-weight:550;min-width:0;max-width:34%;flex:none;color:var(--fg)}
.mcdb-ffield span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcdb-ffield svg{color:var(--fg-3)}
.mcdb-fop{height:1.875rem;border:0;border-radius:.4375rem;box-shadow:inset 0 0 0 1px var(--line-2);background:var(--app);color:var(--fg);font:inherit;font-size:.7813rem;padding:0 .375rem;flex:none;max-width:9.5em;cursor:pointer}
.mcdb-fop:focus-visible{outline:none;box-shadow:inset 0 0 0 1.5px var(--accent)}
.mcdb-fop.static{box-shadow:none;background:none;color:var(--fg-3);padding:0 2px;cursor:default;display:inline-flex;align-items:center}
.mcdb-fval1{flex:1;min-width:0;display:flex}
.mcdb-fval1 .mcdb-pin,.mcdb-fin .mcdb-pin{height:1.875rem;width:100%;min-width:0}
.mcdb-frow .mcdb-ib{width:1.625rem;height:1.625rem;margin-left:auto;flex:none}
.mcdb-fin{display:flex;align-items:center;gap:.375rem;flex:1;min-width:0;font-size:.7813rem;color:var(--fg-3)}
.mcdb-fin.two{padding:.25rem 1.875rem 0 0}
.mcdb-fin.days .mcdb-pin{max-width:4.5rem}
.mcdb-fval{display:flex;flex-wrap:wrap;gap:.25rem;padding:.375rem 0 2px}
.mcdb-fopt{display:inline-flex;align-items:center;gap:.3125rem;min-height:1.75rem;padding:2px .5rem 2px .25rem;border:0;border-radius:.5rem;background:none;box-shadow:inset 0 0 0 1px var(--line);font-size:.7813rem;color:var(--fg-2);transition:background .15s var(--ease),box-shadow .15s var(--ease)}
.mcdb-fopt:hover{background:var(--hover)}
.mcdb-fopt.on{box-shadow:inset 0 0 0 1.5px var(--accent);background:var(--accent-soft);color:var(--accent)}
.mcdb-fopt .mcdb-pill{margin:0}
.mcdb-fadd{display:flex;flex-wrap:wrap;gap:.25rem;padding:2px .375rem .375rem}
.mcdb-fadd .mcdb-btn{box-shadow:inset 0 0 0 1px var(--line)}
.mcdb-mh .grow{flex:1}
.mcdb-link{border:0;background:none;color:var(--accent);font-size:.75rem;letter-spacing:0;text-transform:none;padding:2px .25rem;border-radius:.3125rem}
.mcdb-link:hover{background:var(--accent-soft)}
.mcdb-fields ul{list-style:none;margin:0;padding:0 2px .25rem}
.mcdb-fields li{display:flex;align-items:center;gap:.375rem;min-height:2.25rem;padding:0 .25rem 0 0;border-radius:.5rem;font-size:.8438rem;position:relative}
.mcdb-fields li:hover{background:var(--hover)}
.mcdb-fields li>svg{color:var(--fg-3)}
.mcdb-fields li .lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcdb-fields li.off .lbl,.mcdb-fields li.off>svg{color:var(--fg-4)}
.mcdb-fields li .mcdb-ib{width:1.5rem;height:1.5rem;opacity:0;transition:opacity .15s var(--ease)}
.mcdb-fields li:hover .mcdb-ib,.mcdb-fields li .mcdb-ib:focus-visible,.mcdb-fields li:focus-within .mcdb-ib{opacity:1}
.mcdb-fields li .mcdb-ib:disabled{opacity:0!important}
.mcdb-fields li.drop-b::before,.mcdb-fields li.drop-a::after{content:"";position:absolute;left:.375rem;right:.375rem;height:2px;border-radius:1px;background:var(--accent)}
.mcdb-fields li.drop-b::before{top:-1px} .mcdb-fields li.drop-a::after{bottom:-1px}
.mcdb-fgrip{width:1.375rem;height:1.75rem;border:0;background:none;color:var(--fg-4);display:grid;place-items:center;border-radius:.375rem;cursor:grab;touch-action:none;padding:0}
.mcdb-fgrip:hover{color:var(--fg-2);background:var(--hover)}
.mcdb-switch{width:1.875rem;height:1.125rem;border:0;border-radius:.5625rem;padding:0;background:var(--line-2);position:relative;flex:none;transition:background .2s var(--ease)}
.mcdb-switch i{position:absolute;left:2px;top:2px;width:.875rem;height:.875rem;border-radius:50%;background:var(--app);box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .2s var(--ease)}
.mcdb-switch[aria-checked="true"]{background:var(--accent)}
.mcdb-switch[aria-checked="true"] i{transform:translateX(12px)}
.mcdb-switch:disabled{opacity:.45;cursor:not-allowed}
@media (hover:none){.mcdb-fields li .mcdb-ib{opacity:1}}
.mcdb-compact .mcdb-fields li{min-height:2.875rem}
.mcdb-compact .mcdb-fields li .mcdb-ib{width:2.25rem;height:2.25rem;opacity:1}
.mcdb-compact .mcdb-switch{width:2.5rem;height:1.5rem;border-radius:.75rem} .mcdb-compact .mcdb-switch i{width:1.25rem;height:1.25rem} .mcdb-compact .mcdb-switch[aria-checked="true"] i{transform:translateX(16px)}
.mcdb-compact .mcdb-fop,.mcdb-compact .mcdb-fval1 .mcdb-pin,.mcdb-compact .mcdb-fin .mcdb-pin{height:2.5rem;font-size:1rem}
.mcdb-calh .mcdb-btn.on{color:var(--fg);background:var(--hover)}
.mcdb-calh .mcdb-btn .mcdb-badge{background:var(--fg-3)}
.mcdb-calwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem;align-items:start}
.mcdb-calwrap.tray{grid-template-columns:minmax(0,1fr) 12.5rem}
.mcdb-tray{border-radius:.75rem;box-shadow:inset 0 0 0 1px var(--line);background:var(--panel);padding:.5rem;display:flex;flex-direction:column;gap:.25rem;max-height:35rem;overflow:auto;transition:box-shadow .15s var(--ease),background .15s var(--ease)}
.mcdb-tray.over{box-shadow:inset 0 0 0 1.5px var(--accent);background:var(--accent-soft)}
.mcdb-trayh{display:flex;align-items:center;gap:.375rem;font-size:.75rem;font-weight:550;color:var(--fg-2);padding:2px 2px .375rem}
.mcdb-trayh .mcdb-badge{background:var(--fg-3);margin-left:auto}
.mcdb-tray .mcdb-hint{padding:.375rem 2px;font-size:.7813rem}
.mcdb-day.over{background:var(--accent-soft);box-shadow:inset 0 0 0 1.5px var(--accent)}
.mcdb-cev{cursor:pointer;touch-action:manipulation;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
.mcdb-cev.dragging{opacity:.35}
.mcdb-cal.dragging,.mcdb-cal.dragging *{cursor:grabbing!important}
.mcdb-cghost{position:fixed;z-index:2000;pointer-events:none;font-family:var(--font);font-size:.75rem;font-weight:500;padding:.1875rem .5rem;border-radius:.375rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:var(--sh-pop);transform:rotate(1.5deg) scale(1.03);opacity:.96}
@media (max-width:56.25em){.mcdb-calwrap.tray{grid-template-columns:minmax(0,1fr)}.mcdb-tray{max-height:none;flex-direction:row;flex-wrap:wrap}.mcdb-tray .mcdb-cev{width:auto;max-width:100%}.mcdb-trayh{flex-basis:100%}}

@keyframes mcdb-pop{from{opacity:0;transform:translateY(4px) scale(.98)}to{opacity:1;transform:none}}
@keyframes mcdb-fade{from{opacity:0}}
@keyframes mcdb-up{from{transform:translateY(100%)}to{transform:none}}
@keyframes mcdb-in{from{transform:translateX(24px);opacity:0}}
@keyframes mcdb-modal{from{opacity:0;transform:translate(-50%,-47%) scale(.98)}}
/* SHEET-06 (8a): Open as spreadsheet, two choices. */
.mcdb-ch{display:grid;gap:.625rem;padding:0 1.25rem 1rem;border:0;margin:0}
.mcdb-ch label{display:flex;gap:.75rem;align-items:flex-start;padding:.875rem 1rem;border:1px solid var(--line-2);border-radius:.75rem;cursor:pointer;background:var(--app)}
.mcdb-ch label:has(input:checked){border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-ring)}
.mcdb-ch input{margin:.1875rem 0 0;accent-color:var(--accent)}
.mcdb-ch b{display:block;font-weight:600;color:var(--fg)}
.mcdb-ch span{display:block;color:var(--fg-2);font-size:.8125rem;line-height:1.45;margin-top:.125rem}
@media (prefers-reduced-motion:reduce){.mcdb *,.mcdb-layer,.mcdb-layer *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;

let injected = false;
export function ensureStyles() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  if (document.querySelector("style[data-mcdb]")) return;
  const s = document.createElement("style");
  s.setAttribute("data-mcdb", "");
  s.textContent = CSS + ADV_CSS + LARGE_CSS;
  document.head.appendChild(s);
}
