// The colors of a block or of words, in a menu.
import { MenuItem, MenuSeparator } from "../src/index";
import { HUES } from "./schema";

const named = (hue: string) => hue[0].toUpperCase() + hue.slice(1);
const Chip = ({ color }: { color: string }) => (
  <span className="n-chip" data-color={color} aria-hidden>
    A
  </span>
);

export function Colors({ value, onPick }: { value: string; onPick(color: string): void }) {
  const item = (color: string, label: string) => (
    <MenuItem
      key={color}
      icon={<Chip color={color} />}
      label={label}
      shortcut={value === color ? "Now" : undefined}
      onSelect={() => onPick(color)}
    />
  );
  return (
    <>
      {item("", "Default")}
      {HUES.map((hue) => item(hue, named(hue)))}
      <MenuSeparator />
      {HUES.map((hue) => item(`${hue}_bg`, `${named(hue)} background`))}
    </>
  );
}
