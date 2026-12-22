// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The top bar's popovers (saving status, everyone here, the Canvas menu): loaded when
// one opens (WEB-08 budget), not with the first screen.
import { Ic } from "../icons";
import type { ExportFormat } from "../host";
import type { Peer } from "../lib/presence";
import { Avatar, Popover, useShell, type Anchor } from "./overlay";
import { isMac } from "../lib/keys";
import { HISTORY_KEY, type TopBarProps } from "./TopBar";

const EXPORTS: { fmt: ExportFormat; icon: string; label: string }[] = [
  { fmt: "md", icon: "file-text", label: "Markdown" },
  { fmt: "html", icon: "code-xml", label: "Web page" },
  { fmt: "docx", icon: "file-type", label: "Word" },
  { fmt: "pdf", icon: "printer", label: "PDF" },
  { fmt: "mistycanvas", icon: "pen-tool", label: "Canvas file" },
  { fmt: "json", icon: "file-down", label: "JSON" },
];

export default function TopMenus({ kind, anchor, close, bar, shown }: { kind: "status" | "more" | "people"; anchor: Anchor; close(): void; bar: TopBarProps; shown(p: Peer): string }) {
  const { compact } = useShell();
  return (
    <>
        {kind === "status" ? <StatusPopover anchor={anchor} hostName={bar.hostName} onClose={close} onHistory={bar.onHistory} /> : null}
        {kind === "people" ? (
          <Popover anchor={anchor} onClose={close} title="People here" alignRight>
            {bar.peers.map((p) => (
              <button key={p.id} className="mi" onClick={() => (close(), !p.me && bar.onFollow(p))}>
                <Avatar name={p.name} color={p.color} avatar={p.avatar} />
                <span className="ml">
                  <b>
                    {shown(p)}
                    {p.me ? " (you)" : ""}
                  </b>
                  <span>{p.role === "view" ? "Viewing" : p.typing ? "Typing" : p.role === "comment" ? "Commenting" : "Editing"}</span>
                </span>
              </button>
            ))}
          </Popover>
        ) : null}
        {kind === "more" ? (
          <Popover anchor={anchor} onClose={close} title="Canvas" alignRight minWidth={240}>
            {bar.onFind ? (
              <button className="mi" onClick={() => (close(), bar.onFind!())}>
                <Ic name="search" />
                Find in canvas
                {!compact ? <span className="mk">{isMac ? "⌘F" : "Ctrl+F"}</span> : null}
              </button>
            ) : null}
            <button className="mi" onClick={() => (close(), bar.onSearchAll())}>
              <Ic name="file-search" />
              Search all canvases
              {!compact ? <span className="mk">{isMac ? "⇧⌘F" : "Ctrl+Shift+F"}</span> : null}
            </button>
            <button className="mi" onClick={() => (close(), bar.onLinkedFrom())}>
              <Ic name="link" />
              Linked from
            </button>
            <button className="mi" onClick={() => (close(), bar.onGraph())}>
              <Ic name="graph" />
              Graph
            </button>
            <div className="msep" />
            <button className="mi" onClick={() => (close(), bar.onHistory())}>
              <Ic name="history" />
              Version history
              {!compact ? <span className="mk">{HISTORY_KEY}</span> : null}
            </button>
            {bar.onNameVersion ? (
              <button className="mi" onClick={() => (close(), bar.onNameVersion!())}>
                <Ic name="tag" />
                Name this version
              </button>
            ) : null}
            <div className="msep" />
            {bar.onExport ? (
              <>
                <div className="mh">Export</div>
                {EXPORTS.map((x) => (
                  <button key={x.fmt} className="mi" onClick={() => (close(), bar.onExport!(x.fmt))}>
                    <Ic name={x.icon} />
                    {x.label}
                    <span className="mk">.{x.fmt}</span>
                  </button>
                ))}
                <div className="msep" />
              </>
            ) : null}
            {bar.onImportInto ? (
              <button className="mi" onClick={() => (close(), bar.onImportInto!())}>
                <Ic name="upload" />
                Import…
              </button>
            ) : null}
            {!compact ? (
              <button className="mi" onClick={() => (close(), bar.onWide())}>
                <Ic name="move-horizontal" />
                Full width
                {bar.wide ? (
                  <span className="chk">
                    <Ic name="check" size={14} />
                  </span>
                ) : null}
              </button>
            ) : null}
            {!compact ? (
              <button className="mi" onClick={() => (close(), bar.onShortcuts())}>
                <Ic name="keyboard" />
                Keyboard shortcuts
                <span className="mk">?</span>
              </button>
            ) : null}
          </Popover>
        ) : null}
    </>
  );
}

function StatusPopover({ anchor, hostName, onClose, onHistory }: { anchor: Anchor; hostName: string; onClose(): void; onHistory(): void }) {
  return (
    <Popover anchor={anchor} onClose={onClose} title="Saving" alignRight>
      <div className="pad" style={{ maxWidth: 300 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span className="cic tone-green">
            <Ic name="circle-check" />
          </span>
          <div>
            <b style={{ fontWeight: 600, fontSize: ".8438rem" }}>Autosave is on</b>
            <p style={{ margin: "2px 0 0", fontSize: ".8125rem", color: "var(--fg-2)", lineHeight: 1.5 }}>Every change saves to {hostName} on its own. There's nothing to save by hand.</p>
          </div>
        </div>
      </div>
      <div className="msep" />
      <button className="mi" onClick={() => (onClose(), onHistory())}>
        <Ic name="history" />
        Version history
      </button>
    </Popover>
  );
}
