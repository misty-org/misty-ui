// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Styles for formula, relation and rollup fields (prototype frames 1-5), tokens only.

export const ADV_CSS = `
.mcdb-ferr{font-family:var(--mono);font-size:.75rem;font-weight:600;color:var(--red-fg);position:relative;border-radius:.25rem;padding:0 .125rem;cursor:help}
.mcdb-ferr:hover::after,.mcdb-ferr:focus-visible::after{content:attr(data-tip);position:absolute;left:0;top:calc(100% + .25rem);z-index:5;background:var(--pop);color:var(--fg);box-shadow:var(--sh-pop);border-radius:.5rem;padding:.375rem .5rem;font-family:var(--font);font-weight:400;font-size:.75rem;width:max-content;max-width:16rem;white-space:normal}
.mcdb-dash{color:var(--fg-4)}
.mcdb-fbool{display:inline-grid;place-items:center;width:1rem;height:1rem;border-radius:.25rem;border:1px solid var(--line-2);color:var(--accent-fg)}
.mcdb-fbool.on{background:var(--accent);border-color:var(--accent)}
.mcdb-rel{background:var(--hover);color:var(--fg)}
.mcdb-noacc,.mcdb-gone{background:var(--sunk);color:var(--fg-3)}
.mcdb-more{font-size:.75rem;color:var(--fg-3)}
.mcdb-skip{margin-left:.375rem;font-size:.6875rem;color:var(--fg-3);font-weight:400}
.mcdb-comp{display:flex;align-items:center;gap:.25rem;min-width:0;overflow:hidden;padding:0 .5rem;height:100%}
.mcdb-comp.num{justify-content:flex-end;font-variant-numeric:tabular-nums}
.mcdb-banner{display:flex;align-items:center;gap:.5rem;padding:.5rem .75rem;margin:.25rem 0 .5rem;border-radius:.5rem;background:var(--amber-bg);font-size:.8125rem}
.mcdb-banner .mcdb-btn{margin-left:auto}
.mcdb-fx{display:flex;flex-direction:column;gap:.5rem;padding:.75rem;width:min(30rem,calc(100vw - 2rem))}
.mcdb-fx-h{font-size:.8125rem;font-weight:600}
.mcdb-fx-code{position:relative;font-family:var(--mono);font-size:.8125rem;line-height:1.5}
.mcdb-fx-code pre,.mcdb-fx-code textarea{margin:0;padding:.5rem .625rem;border-radius:.5rem;white-space:pre-wrap;word-break:break-word;min-height:4.5rem;font:inherit;width:100%}
.mcdb-fx-code pre{position:absolute;inset:0;pointer-events:none;border:1px solid transparent;color:var(--fg)}
.mcdb-fx-code textarea{position:relative;display:block;resize:vertical;border:1px solid var(--line-2);background:transparent;color:transparent;caret-color:var(--fg);outline:none}
.mcdb-fx-code textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.mcdb-fx-code .t-fn{color:var(--purple-fg);font-weight:600}
.mcdb-fx-code .t-str{color:var(--accent)}
.mcdb-fx-code .t-num{color:var(--amber-fg,var(--fg))}
.mcdb-fx-code .t-op{color:var(--fg-3)}
.mcdb-fx-code mark{background:none;color:inherit;text-decoration:wavy underline var(--red-fg);text-underline-offset:.2em}
.mcdb-fx-meta{display:flex;align-items:center;gap:.5rem;font-size:.75rem;color:var(--fg-3);flex-wrap:wrap}
.mcdb-fx-type{padding:0 .375rem;border-radius:.25rem;background:var(--hover);color:var(--fg-2);font-weight:500}
.mcdb-fx-err{font-size:.75rem;color:var(--red-fg)}
.mcdb-fx-err b{font-family:var(--mono)}
.mcdb-fx-sig{font-family:var(--mono);font-size:.75rem;color:var(--fg-2);background:var(--sunk);border-radius:.375rem;padding:.25rem .5rem}
.mcdb-fx-ac{list-style:none;margin:0;padding:.25rem;border:1px solid var(--line);border-radius:.5rem;max-height:12rem;overflow:auto;background:var(--pop)}
.mcdb-fx-ac li{display:flex;gap:.5rem;align-items:baseline;padding:.25rem .5rem;border-radius:.375rem;cursor:pointer;font-size:.8125rem}
.mcdb-fx-ac li[aria-selected=true]{background:var(--accent-soft)}
.mcdb-fx-ac code{font-family:var(--mono);font-weight:600}
.mcdb-fx-ac span{color:var(--fg-3);font-size:.75rem}
.mcdb-fx-chips{display:flex;gap:.375rem;overflow-x:auto;padding-bottom:.125rem}
.mcdb-fx-chips button{flex:none;min-height:2.75rem;padding:0 .75rem;border-radius:.5rem;border:1px solid var(--line-2);background:var(--panel);font-family:var(--mono);font-size:.8125rem}
.mcdb-fx-ft{display:flex;align-items:center;gap:.5rem;justify-content:flex-end}
.mcdb-fx-ft .mcdb-hintk{margin-right:auto}
.mcdb-rp{display:flex;flex-direction:column;width:min(20rem,calc(100vw - 2rem))}
.mcdb-rp ul{list-style:none;margin:0;padding:.25rem;max-height:16rem;overflow:auto}
.mcdb-rp li button{display:flex;align-items:center;gap:.5rem;width:100%;border:0;background:none;text-align:left;padding:.375rem .5rem;border-radius:.375rem;min-height:2.25rem}
.mcdb-compact .mcdb-rp li button,.mcdb-layer.compact .mcdb-rp li button{min-height:2.75rem}
.mcdb-rp li button:hover,.mcdb-rp li button:focus-visible{background:var(--hover)}
.mcdb-rp li .ck{width:1rem;flex:none;color:var(--accent)}
.mcdb-rp li .sub{margin-left:auto;color:var(--fg-3);font-size:.75rem}
.mcdb-setup{display:flex;flex-direction:column;gap:.625rem;padding:.75rem;width:min(24rem,calc(100vw - 2rem))}
.mcdb-setup label{display:flex;flex-direction:column;gap:.25rem;font-size:.75rem;color:var(--fg-3)}
.mcdb-setup select{font:inherit;font-size:.8125rem;padding:.375rem .5rem;border-radius:.375rem;border:1px solid var(--line-2);background:var(--panel);color:var(--fg)}
.mcdb-setup .grp{font-size:.6875rem;text-transform:uppercase;letter-spacing:.04em;color:var(--fg-4);margin-top:.25rem}
.mcdb-setup .dbs{display:flex;flex-direction:column;gap:2px}
.mcdb-setup .dbs button{display:flex;align-items:center;gap:.5rem;border:1px solid transparent;background:none;border-radius:.375rem;padding:.375rem .5rem;text-align:left}
.mcdb-setup .dbs button[aria-checked=true]{border-color:var(--accent);background:var(--accent-soft)}
.mcdb-setup .dbs .sub{margin-left:auto;color:var(--fg-3);font-size:.75rem}
.mcdb-setup .seg{display:inline-flex;border:1px solid var(--line-2);border-radius:.5rem;padding:2px;align-self:flex-start}
.mcdb-setup .seg button{border:0;background:none;padding:.25rem .75rem;border-radius:.375rem;font-size:.8125rem}
.mcdb-setup .seg button[aria-checked=true]{background:var(--hover);font-weight:600}
.mcdb-setup .note{font-size:.75rem;color:var(--fg-3);margin:0}
.mcdb-setup .row3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
@media (max-width:40em){.mcdb-setup .row3{grid-template-columns:1fr}}
`;
