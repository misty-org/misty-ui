import React from "react";
import { LogOut } from "lucide-react";
import {
  ChoiceGroup,
  MenuItem,
  OptionSelect,
  RowGroupStack,
  SettingsRow,
  SettingsSection,
  Switch,
  Text,
} from "../../../desktop/src";

export const meta = {
  name: "SettingsSection · SettingsRow",
  file: "patterns/SettingsRow.tsx",
  about: "A settings page's sections: a label over one group of 45px rows.",
  wide: false,
  order: 41,
};

export default function Example() {
  const [reopen, setReopen] = React.useState(false);
  const [open, setOpen] = React.useState("projects");
  const [theme, setTheme] = React.useState("dark");
  return (
    <RowGroupStack className="max-w-2xl">
      <SettingsSection title="Startup">
        <SettingsRow label="Launch on login">
          <Switch aria-label="Launch on login" defaultChecked />
        </SettingsRow>
        <SettingsRow label="Reopen last session">
          <Switch aria-label="Reopen last session" checked={reopen} onCheckedChange={setReopen} />
        </SettingsRow>
        <SettingsRow label="Otherwise open" sub disabled={reopen}>
          <OptionSelect
            aria-label="Otherwise open"
            value={open}
            onValueChange={setOpen}
            disabled={reopen}
            options={[
              { value: "projects", label: "Projects" },
              { value: "artifacts", label: "Artifacts" },
            ]}
          />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title="Window">
        <SettingsRow label="Theme">
          <ChoiceGroup
            label="Theme"
            value={theme}
            onChange={setTheme}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
        </SettingsRow>
        <SettingsRow
          label="Keep running when closed"
          description="Agents keep working while Misty is in the menu bar."
        >
          <Switch aria-label="Keep running when closed" defaultChecked />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title="Sessions">
        <SettingsRow label="Studio Mac" description="macOS app 0.4.2">
          <Text size="meta" tone="muted">
            This device
          </Text>
        </SettingsRow>
        <SettingsRow
          label="MacBook Air"
          description="macOS app 0.4.1"
          menu={<MenuItem icon={LogOut} label="Sign out" onSelect={() => undefined} />}
        >
          <Text size="meta" tone="muted">
            Active 3 hours ago
          </Text>
        </SettingsRow>
      </SettingsSection>
    </RowGroupStack>
  );
}
