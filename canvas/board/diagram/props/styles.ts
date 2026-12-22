// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Properties panel styles (DGM-14 S4, S8). Tokens only; rem for UI (ADR-050).
import { PLACEHOLDER_CSS } from "../Placeholder";
import { PRESENCE_CSS } from "../Presence";
export const PROPS_CSS = `
.mcpp-h{display:flex;flex-direction:column;gap:.125rem}
.mcpp-kind{font-size:.6875rem;font-weight:500;color:var(--fg-2)}
.mcpp-title{font-size:.9375rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcpp-fld{margin-bottom:.5rem}
.mcpp-mono{font-family:var(--mono,ui-monospace,monospace)}
.mcpp-count{margin-left:.375rem;color:var(--fg-3,var(--fg-2));font-weight:500}
.mcpp-rows{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.25rem}
.mcpp-row{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem;padding:.125rem;border-radius:.375rem}
.mcpp-row:focus-within{background:var(--hover)}
.mcpp-grip{color:var(--fg-4,var(--fg-2));cursor:grab;display:inline-grid;place-items:center;width:1rem}
.mcpp-vis,.mcpp-key{height:1.75rem;min-width:2rem;border:1px solid var(--line-2);border-radius:.375rem;background:var(--app);color:var(--fg);font:inherit;font-size:.75rem;padding:0 .25rem}
.mcpp-key[data-key="pk"]{color:var(--amber,#b26b00);font-weight:600}
.mcpp-key[data-key="fk"]{color:var(--accent);font-weight:600}
.mcpp-cell{height:1.75rem;width:4.5rem;min-width:0;border:1px solid transparent;border-radius:.375rem;background:none;color:var(--fg);font:inherit;font-size:.8125rem;padding:0 .375rem}
.mcpp-cell.w{flex:1;width:auto}
.mcpp-cell:hover{border-color:var(--line-2)}
.mcpp-cell:focus{border-color:var(--accent);outline:none;background:var(--app)}
.mcpp-del{width:1.5rem;height:1.5rem;opacity:.6}
.mcpp-row:hover .mcpp-del{opacity:1}
.mcpp-sub{display:flex;flex-wrap:wrap;gap:.375rem;align-items:center;width:100%;padding-left:2.25rem}
.mcpp-sub:empty{display:none}
.mcpp-cb{display:inline-flex;align-items:center;gap:.25rem;font-size:.75rem;color:var(--fg-2)}
.mcpp-add,.mcpp-copy{display:inline-flex;align-items:center;gap:.375rem;margin-top:.375rem;height:1.75rem;padding:0 .5rem;border:0;border-radius:.375rem;background:none;color:var(--accent);font-size:.8125rem}
.mcpp-add:hover,.mcpp-copy:hover{background:var(--hover)}
.mcpp-list{list-style:none;margin:0;padding:0}
.mcpp-list li{display:flex;justify-content:space-between;gap:.5rem;padding:.25rem 0;font-size:.8125rem}
.mcpp-dim{color:var(--fg-2);font-size:.75rem}
.mcpp-ends{display:grid;grid-template-columns:auto 1fr;gap:.25rem .75rem;margin:0;font-size:.8125rem}
.mcpp-ends dt{color:var(--fg-2)}
.mcpp-ends dd{margin:0}
.mcpp .mcdg-seg{margin-bottom:.5rem}
.mcpp-xywh{display:grid;grid-template-columns:1fr 1fr;gap:0 .5rem}
.mcpp-ta{height:auto;min-height:3.25rem;padding:.375rem .5rem;line-height:1.4;resize:vertical}
.mcpp-sws{display:flex;gap:.375rem;align-items:center;flex-wrap:wrap;min-height:2rem}
.mcpp-sw{width:1.125rem;height:1.125rem;border-radius:50%;border:0;padding:0;flex:none;cursor:pointer;transition:transform .15s var(--ease,ease)}
.mcpp-sw:hover:not(:disabled){transform:scale(1.1)}
.mcpp-sw:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.mcpp-sw:disabled{cursor:default}
.mcpp-mxl{font-size:.71875rem;color:var(--fg-3,var(--fg-2));font-style:italic}
.mcpp .mcdg-sw:disabled{cursor:default;opacity:.8}
`;

let injected = false;
export function ensurePropsStyles() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  if (document.querySelector("style[data-mcpp]")) return;
  const s = document.createElement("style");
  s.setAttribute("data-mcpp", "");
  s.textContent = PROPS_CSS + PLACEHOLDER_CSS + PRESENCE_CSS;
  document.head.appendChild(s);
}
