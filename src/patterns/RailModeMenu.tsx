import { useRef, useState } from "react";
import { PanelsTopLeft, SquareTerminal, Users } from "lucide-react";
import { IconButton } from "../controls/IconButton";
import { MistyMark } from "../icons/MistyMark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem } from "../overlays/MenuItem";

const icons = {
  workbench: PanelsTopLeft,
  terminal: SquareTerminal,
  humans: Users,
};
type Mode = keyof typeof icons;
type Interaction = "ready" | "hint" | "menu" | "dismissed";
const modes = Object.keys(icons) as Mode[];

export type RailModeMenuProps = {
  mode: Mode;
  side: "left" | "right";
  onModeChange: (next: Mode) => void;
  labels?: Record<Mode, string>;
};

/** The mark is a momentary menu trigger. Selection belongs only to the radio
 * items, and returning focus from a menu is not a new tooltip request. */
export function RailModeMenu({
  mode,
  side,
  onModeChange,
  labels = { workbench: "Studio", terminal: "Shell", humans: "Chat" },
}: RailModeMenuProps) {
  const [lastMode, setLastMode] = useState(mode);
  const [phase, setPhase] = useState<Interaction>("ready");
  const keyboard = useRef(false);
  if (lastMode !== mode) {
    setLastMode(mode);
    setPhase("dismissed");
  }
  const inward = side === "left" ? "right" : "left";
  const rearm = () => {
    if (phase === "dismissed") setPhase("ready");
  };
  return (
    <DropdownMenu
      open={phase === "menu"}
      onOpenChange={(open) => setPhase(open ? "menu" : "dismissed")}
    >
      <DropdownMenuTrigger asChild>
        <IconButton
          label="Switch mode"
          aria-label={`Switch mode, currently ${labels[mode]}`}
          tooltipSide={inward}
          tooltipControl={{
            open: phase === "hint",
            onOpenChange: (open) =>
              setPhase((previous) =>
                previous === "menu" || previous === "dismissed"
                  ? previous
                  : open
                    ? "hint"
                    : "ready",
              ),
          }}
          data-mode-dismissed={phase === "dismissed" ? "" : undefined}
          // A mode shortcut can fire while the pointer is still on the mark.
          // Wait for a new hover before a tiny movement can reopen its hint.
          onPointerEnter={rearm}
          onBlur={(event) => {
            if (!event.currentTarget.matches(":hover")) rearm();
          }}
          onPointerDown={() => {
            keyboard.current = false;
          }}
          onKeyDown={() => {
            keyboard.current = true;
          }}
        >
          <MistyMark viewBox="50 50 412 412" className="size-5" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        aria-label="Switch mode"
        side={inward}
        align="start"
        onKeyDownCapture={() => {
          keyboard.current = true;
        }}
        onPointerDownCapture={() => {
          keyboard.current = false;
        }}
        onPointerDownOutside={() => {
          keyboard.current = false;
        }}
        onEscapeKeyDown={() => {
          keyboard.current = true;
        }}
        onCloseAutoFocus={(event) => {
          // A pointer selection or click-away must not take focus away from
          // the destination, or keep an auto-hidden rail awake.
          if (!keyboard.current) event.preventDefault();
        }}
      >
        <MenuRadioGroup
          value={mode}
          onValueChange={(value) => {
            const next = modes.find((item) => item === value);
            if (next) {
              setPhase("dismissed");
              onModeChange(next);
            }
          }}
        >
          {modes.map((key) => (
            <MenuRadioItem
              key={key}
              value={key}
              label={labels[key]}
              icon={icons[key]}
            />
          ))}
        </MenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
