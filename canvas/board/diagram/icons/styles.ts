// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Styles of the icon dialogs (DGM-17). Self-contained (they also open outside diagram mode, from
// the paste toast), tokens only so light and dark both work, rem for type and spacing (ADR-050).

const CSS = `
.mcic-scrim{position:fixed;inset:0;z-index:1100;display:grid;place-items:center;padding:1rem;background:rgba(10,10,15,.36);font-family:var(--font);font-size:.875rem;line-height:1.5;color:var(--fg)}
.mcic-scrim.mcic-top{z-index:1110}
.mcic-scrim *{box-sizing:border-box}
.mcic-scrim :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.mcic-dlg{width:min(34rem,100%);max-height:calc(100vh - 2rem);display:flex;flex-direction:column;background:var(--pop);color:var(--fg);border-radius:.875rem;box-shadow:var(--sh-pop);padding:0}
.mcic-dlg.wide{width:min(46rem,100%)}
.mcic-dlg.mcic-confirm{width:min(27rem,100%)}
.mcic-dlg .mcdg-dh{display:flex;align-items:center;gap:.5rem;padding:.875rem 1rem .5rem 1.25rem}
.mcic-dlg .mcdg-dh h2{flex:1;margin:0;font-size:1rem;font-weight:600}
.mcic-body{padding:.25rem 1.25rem .75rem;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:.75rem}
.mcic-body p{margin:0}
.mcic-dlg .mcdg-df{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;padding:.75rem 1.25rem;border-top:1px solid var(--line)}
.mcic-sp{margin-right:auto}
.mcic-dlg .mcdg-ib{width:2rem;height:2rem;border:0;background:none;border-radius:.5rem;display:inline-grid;place-items:center;color:var(--fg-2);padding:0;cursor:pointer}
.mcic-dlg .mcdg-ib:hover{background:var(--hover);color:var(--fg)}
.mcic-dlg .mcdg-pri,.mcic-dlg .mcdg-sec-b{display:inline-flex;align-items:center;gap:.375rem;height:2rem;padding:0 .875rem;border-radius:.5rem;font:inherit;font-size:.8125rem;font-weight:500;cursor:pointer;white-space:nowrap}
.mcic-dlg .mcdg-pri{border:0;background:var(--accent);color:var(--accent-fg)}
.mcic-dlg .mcdg-pri:disabled{opacity:.5;cursor:default}
.mcic-dlg .mcdg-sec-b{border:1px solid var(--line-2);background:var(--app);color:var(--fg)}
.mcic-dlg .mcdg-sec-b:hover{background:var(--hover)}
.mcic-dlg .mcic-danger{background:var(--red-fg)}
.mcic-dlg .mcdg-hint{font-size:.75rem;color:var(--fg-2)}
.mcic-dlg .mcdg-sh{margin:0;font-size:.8125rem;font-weight:600}
.mcic-dlg .mcdg-err{margin:0;color:var(--red-fg);font-size:.8125rem}
.mcic-dlg .mcdg-fld{display:flex;flex-direction:column;gap:.25rem;flex:1;min-width:0}
.mcic-dlg .mcdg-lbl{font-size:.75rem;color:var(--fg-2)}
.mcic-dlg .mcdg-inp{height:2rem;border:1px solid var(--line-2);border-radius:.5rem;background:var(--app);color:var(--fg);padding:0 .5rem;font:inherit;font-size:.8125rem;width:100%;min-width:0}
.mcic-dlg .mcdg-inp:focus{border-color:var(--accent);outline:2px solid var(--accent-ring);outline-offset:0}
.mcic-dlg .mcdg-items{list-style:none;margin:.375rem 0 0;padding:0;display:flex;flex-direction:column;gap:.25rem}
.mcic-dlg .mcdg-item{display:flex;align-items:center;gap:.5rem;font-size:.8125rem}
.mcic-dlg .mcdg-it{flex:1}
.mcic-dlg .mcdg-cnt{font-size:.75rem;color:var(--fg-2);font-variant-numeric:tabular-nums}
.mcic-drop{display:flex;flex-direction:column;align-items:center;gap:.375rem;padding:1.5rem 1rem;border:1.5px dashed var(--line-2);border-radius:.75rem;background:var(--sunk);color:var(--fg-2);text-align:center}
.mcic-drop.over{border-color:var(--accent);background:var(--accent-soft)}
.mcic-drop b{color:var(--fg)}
.mcic-or{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:center}
.mcic-or .mcdg-hint{display:inline-flex;align-items:center;gap:.25rem}
.mcic-lims{display:flex;flex-wrap:wrap;gap:.375rem;list-style:none;margin:0;padding:0}
.mcic-lims li{font-size:.75rem;color:var(--fg-2);padding:.125rem .5rem;border-radius:1rem;background:var(--sunk)}
.mcic-note{font-size:.75rem;color:var(--fg-2)}
.mcic-file{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;color:var(--fg-2)}
.mcic-fn{font-weight:600;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:14rem}
.mcic-file .mcdg-sec-b{margin-left:auto}
.mcic-pvs{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
.mcic-pvrow{display:flex;align-items:center;gap:.75rem;padding:.75rem;border-radius:.625rem;border:1px solid var(--line)}
.mcic-pvrow[data-theme-pv="light"]{background:#ffffff}
.mcic-pvrow[data-theme-pv="light"] .mcdg-hint{color:#55555e}
.mcic-pvrow[data-theme-pv="dark"]{background:#141417}
.mcic-pvrow[data-theme-pv="dark"] .mcdg-hint{color:#a9a9b4}
.mcic-pvrow .mcdg-hint{min-width:2.25rem}
.mcic-pvrow img{display:block;object-fit:contain}
.mcic-ok{display:flex;align-items:center;gap:.375rem;color:var(--green-fg);font-size:.8125rem}
.mcic-report{padding:.75rem;border-radius:.625rem;background:var(--sunk)}
.mcic-fields{display:flex;gap:.75rem;flex-wrap:wrap}
.mcic-refused{display:flex;gap:.5rem;padding:.75rem;border-radius:.625rem;background:var(--amber-bg);color:var(--amber-fg)}
.mcic-refused p{color:var(--fg)}
.mcic-reasons{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.375rem}
.mcic-reasons li{display:flex;flex-direction:column;font-size:.8125rem}
.mcic-mtop{display:flex;gap:.5rem;align-items:center}
.mcic-filter{flex:1;display:flex;align-items:center;gap:.375rem;height:2rem;padding:0 .5rem;border:1px solid var(--line-2);border-radius:.5rem;color:var(--fg-2);background:var(--app)}
.mcic-filter input{flex:1;min-width:0;border:0;background:none;outline:none;font:inherit;font-size:.8125rem;color:var(--fg)}
.mcic-rows{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.mcic-row{display:grid;grid-template-columns:2rem minmax(0,1fr) auto auto auto auto;align-items:center;gap:.75rem;padding:.5rem 0;border-bottom:1px solid var(--line);position:relative}
.mcic-th{width:2rem;height:2rem;border-radius:.5rem;object-fit:contain;background:var(--sunk);border:1px dashed var(--line-2)}
.mcic-t{display:flex;flex-direction:column;min-width:0}
.mcic-t b,.mcic-t span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcic-edit{display:flex;gap:.375rem;flex-wrap:wrap;min-width:0}
.mcic-acts{display:flex;gap:.125rem;position:relative}
.mcic-menu{position:absolute;right:0;top:calc(100% + .25rem);z-index:2;display:flex;flex-direction:column;min-width:15rem;padding:.25rem;border-radius:.625rem;background:var(--pop);box-shadow:var(--sh-pop)}
.mcic-menu button{display:flex;align-items:center;gap:.5rem;height:2rem;padding:0 .5rem;border:0;border-radius:.375rem;background:none;color:var(--fg);font:inherit;font-size:.8125rem;text-align:left;cursor:pointer}
.mcic-menu button:hover{background:var(--hover)}
.mcic-meter{height:.375rem;border-radius:1rem;background:var(--sunk);overflow:hidden}
.mcic-meter i{display:block;height:100%;background:var(--accent)}
@media (max-width:30em){
  .mcic-scrim{padding:0;align-items:end}
  .mcic-dlg,.mcic-dlg.wide{width:100%;max-height:100vh;border-radius:.875rem .875rem 0 0}
  .mcic-pvs{grid-template-columns:1fr}
  .mcic-row{grid-template-columns:2rem minmax(0,1fr) auto;row-gap:.125rem}
  .mcic-row .mcdg-hint:not(.mcic-by){grid-column:2}
  .mcic-by{display:none}
  .mcic-dlg .mcdg-pri,.mcic-dlg .mcdg-sec-b,.mcic-dlg .mcdg-ib{min-height:2.75rem}
  .mcic-dlg .mcdg-ib{width:2.75rem}
  .mcic-dlg .mcdg-df{flex-wrap:wrap}
}
`;

let injected = false;
export function ensureIconStyles() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  const s = document.createElement("style");
  s.setAttribute("data-mcic", "");
  s.textContent = CSS;
  document.head.appendChild(s);
}
