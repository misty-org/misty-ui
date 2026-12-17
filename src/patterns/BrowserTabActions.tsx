// Adapted from Orca tab-bar/browser-tabs/BrowserTabContextMenu.
// MIT, Copyright (c) 2026 Lovecast Inc.
import {
  Copy,
  CopyX,
  ExternalLink,
  Files,
  Pin,
  PinOff,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MenuItem, MenuSeparator } from "../overlays/MenuItem";
import type { TabStripSound } from "../navigation/TabStrip";

export interface BrowserTabActionsProps {
  pinned: boolean;
  sound?: TabStripSound;
  onTogglePin(): void;
  onDuplicate?(): void;
  onCopy?(): void;
  onOpenExternally?(): void;
  onClose?(): void;
  onCloseOthers?(): void;
}

/** The browser tab's context menu. Hosts pass only the actions available for this page. */
export function BrowserTabActions({
  pinned,
  sound,
  onTogglePin,
  onDuplicate,
  onCopy,
  onOpenExternally,
  onClose,
  onCloseOthers,
}: BrowserTabActionsProps) {
  return (
    <>
      <MenuItem
        icon={pinned ? PinOff : Pin}
        label={pinned ? "Unpin tab" : "Pin tab"}
        onSelect={onTogglePin}
      />
      {sound && (
        <MenuItem
          icon={sound.muted ? Volume2 : VolumeX}
          label={sound.muted ? "Unmute tab" : "Mute tab"}
          onSelect={sound.onToggle}
        />
      )}
      <MenuItem
        icon={Files}
        label="Duplicate tab"
        disabled={!onDuplicate}
        onSelect={onDuplicate}
      />
      {onCopy && (
        <MenuItem icon={Copy} label="Copy page address" onSelect={onCopy} />
      )}
      {onOpenExternally && (
        <MenuItem
          icon={ExternalLink}
          label="Open in default browser"
          onSelect={onOpenExternally}
        />
      )}
      <MenuSeparator />
      <MenuItem
        icon={X}
        label="Close tab"
        disabled={!onClose}
        onSelect={onClose}
      />
      <MenuItem
        icon={CopyX}
        label="Close others"
        disabled={!onCloseOthers}
        onSelect={onCloseOthers}
      />
    </>
  );
}
