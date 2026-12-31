import { Volume2 } from "lucide-react";
import { Avatar, AvatarFallback, NavList, NavRow, NavRowLabel, Surface, VoiceFaces } from "../../../desktop/src";

export const meta = {
  name: "VoiceFaces",
  file: "navigation/VoicePerson.tsx",
  about: "",
  wide: false,
  order: 15,
};

const face = (initials: string) => (
  <Avatar size="xs">
    <AvatarFallback>{initials}</AvatarFallback>
  </Avatar>
);

export default function VoiceFacesExample() {
  return (
    <Surface tone="sidebar" className="w-64 p-2">
      <NavList>
        <NavRow current>
          <Volume2 aria-hidden="true" />
          <NavRowLabel bright className="flex-1">
            General
          </NavRowLabel>
          <VoiceFaces
            people={[
              { name: "Ana", avatar: face("AN"), speaking: true },
              { name: "Ben", avatar: face("BE") },
              { name: "Cy", avatar: face("CY") },
            ]}
          />
        </NavRow>
      </NavList>
    </Surface>
  );
}
