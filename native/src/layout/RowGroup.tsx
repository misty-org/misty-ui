import * as Haptics from "expo-haptics";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { MenuBullet } from "../controls/OptionRow";
import { Press } from "../controls/Press";
import { Switch } from "../controls/Switch";
import { Text } from "../display/Text";
import { Spinner } from "../feedback/Spinner";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";
import type { ThemeColor } from "../lib/theme";

/** Related rows on one faint fill, with no lines between them and no edge around them. */
export function RowGroup({ note, children }: { /** What the rows do, muted under them. */ note?: string; children: ReactNode }) {
  const rows = <View className="mx-3 gap-0.5 rounded-xl bg-row-hover p-1">{children}</View>;
  if (!note) return rows;
  return (
    <View className="gap-2">
      {rows}
      <Text size="meta" tone="muted" className="px-6">{note}</Text>
    </View>
  );
}

const frame = "min-h-10 flex-row items-center gap-3 rounded-lg px-2.5 py-1";
const wash = "rounded-lg bg-row-active";

type Named = {
  label: string;
  /** A quieter second line. */
  line?: string;
  icon?: LucideIcon;
  /** Given when the glyph's color says how it is, such as a check that failed. */
  iconColor?: ThemeColor;
  /** A face in place of a glyph. */
  face?: ReactNode;
  /** Cuts the name and its line off after this many lines each, for words of any length. */
  lines?: number;
  danger?: boolean;
};

function Name({ label, line, icon, iconColor, face, lines, danger, children }: Named & { /** What goes under the name in large text. */ children?: ReactNode }) {
  return (
    <>
      {face ?? (icon ? <Icon icon={icon} color={iconColor ?? (danger ? "danger" : "cream-muted")} /> : null)}
      <View className="min-w-0 flex-1">
        <Text numberOfLines={lines} tone={danger ? "danger" : "default"}>{label}</Text>
        {line ? <Text numberOfLines={lines} size="meta" tone="muted">{line}</Text> : null}
        {children}
      </View>
    </>
  );
}

export type GroupRowProps = Named & {
  /** What it is set to, or how it is, muted at the row's end. */
  value?: string;
  tone?: "muted" | "done" | "danger";
  /** Its own control at the end, on a row that isn't pressed itself, or a badge. */
  end?: ReactNode;
  /** What a badge at the end says, for VoiceOver. */
  spoken?: string;
  /** Opens the row's own page, which gives it a chevron. */
  onPress?: () => void;
  /** It does something here instead of opening a page, so it has no chevron. */
  acts?: boolean;
  /** What it started is still going. */
  busy?: boolean;
  disabled?: boolean;
};

/** One row of a RowGroup: a glyph, its name, and how it stands. */
export function GroupRow({ value, tone = "muted", end, spoken, onPress, acts, busy, disabled, ...name }: GroupRowProps) {
  const large = useLargeText();
  const row = cn(frame, (name.line || end || large) && "py-2", disabled && "opacity-50");
  const inside = (
    <>
      <Name {...name}>
        {large && value ? <Text size="meta" tone={tone}>{value}</Text> : null}
        {large && end ? <View className="flex-row pt-2">{end}</View> : null}
      </Name>
      {!large && value ? <Text size="meta" tone={tone} className="max-w-1/2 text-right">{value}</Text> : null}
      {large ? null : end}
      {busy ? <Spinner /> : onPress && !acts ? <Icon icon={ChevronRight} size="detail" color="cream-muted" /> : null}
    </>
  );
  if (!onPress) return <View accessible={!end} className={row}>{inside}</View>;
  return (
    <Press
      scrolls
      disabled={disabled || busy}
      accessibilityLabel={[name.label, name.line, value, spoken].filter(Boolean).join(", ")}
      accessibilityState={{ disabled: Boolean(disabled || busy), busy }}
      wash={wash}
      className={row}
      onPress={onPress}
    >
      {inside}
    </Press>
  );
}

/** A row that is on or off. The whole row is the switch. */
export function SwitchRow({ on, onChange, disabled, ...name }: Named & { on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <Press
      scrolls
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={name.label}
      accessibilityHint={name.line}
      accessibilityState={{ checked: on, disabled }}
      wash={wash}
      className={cn(frame, name.line && "py-2", disabled && "opacity-50")}
      onPress={() => {
        void Haptics.selectionAsync();
        onChange(!on);
      }}
    >
      <Name {...name} />
      <Switch on={on} />
    </Press>
  );
}

/** One of a few choices where one is always picked, each on its own row. */
export function ChoiceRow({ selected, onPress, disabled, ...name }: Named & { selected: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Press
      scrolls
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={name.line ? `${name.label}, ${name.line}` : name.label}
      accessibilityState={{ checked: selected, disabled }}
      wash={wash}
      className={cn(frame, name.line && "py-2", disabled && "opacity-50")}
      onPress={() => {
        if (selected) return;
        void Haptics.selectionAsync();
        onPress();
      }}
    >
      <Name {...name} />
      <MenuBullet selected={selected} />
    </Press>
  );
}
