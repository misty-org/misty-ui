import React from "react";
import { PermissionChoice, SettingsRow, SettingsSection, type PermissionChoiceValue } from "../../../desktop/src";

export const meta = {
  name: "PermissionChoice",
  file: "controls/PermissionChoice.tsx",
  about: "",
  wide: false,
  order: 19,
};

function PermissionChoiceDemo() {
  const [see, setSee] = React.useState<PermissionChoiceValue>("allow");
  const [send, setSend] = React.useState<PermissionChoiceValue>("inherit");
  const [pin, setPin] = React.useState<PermissionChoiceValue>("deny");
  return (
    <SettingsSection title="Design">
      <SettingsRow label="See channel">
        <PermissionChoice label="See channel" value={see} onChange={setSee} />
      </SettingsRow>
      <SettingsRow label="Send messages">
        <PermissionChoice label="Send messages" value={send} onChange={setSend} />
      </SettingsRow>
      <SettingsRow label="Pin messages">
        <PermissionChoice label="Pin messages" value={pin} onChange={setPin} />
      </SettingsRow>
    </SettingsSection>
  );
}

export default function Example() {
  return <PermissionChoiceDemo />;
}
