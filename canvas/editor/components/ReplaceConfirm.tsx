// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Asks before a template replaces a canvas that has content.
import { isMac } from "../lib/keys";
import { Modal, ModalHead } from "./overlay";

export function ReplaceConfirm({ onCancel, onReplace }: { onCancel(): void; onReplace(): void }) {
  return (
    <Modal onClose={onCancel} label="Replace canvas">
      <ModalHead title="Replace this canvas?" sub={`Everyone here sees the change right away. You can undo it with ${isMac ? "⌘Z" : "Ctrl+Z"}.`} icon="layout-template" tone="amber" />
      <div className="mft" style={{ paddingTop: 18 }}>
        <button className="btn ghost" data-autofocus onClick={onCancel}>
          Cancel
        </button>
        <button className="btn primary" onClick={onReplace}>
          Replace content
        </button>
      </div>
    </Modal>
  );
}
