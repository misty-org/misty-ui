import { Ban } from "lucide-react";
import {
  Avatar,
  PropertyList,
  AvatarFallback,
  MenuItem,
  PersonProfile,
  PersonProfileSection,
  PresenceFace,
  Text,
} from "../../../src";

export const meta = {
  name: "PersonProfile · PersonProfileSection",
  file: "patterns/channel/PersonProfile.tsx",
  about: "",
  order: 15,
};

export default function Example() {
  return (
    <div className="h-96 w-72 overflow-hidden rounded-lg border border-charcoal-border">
      <PersonProfile
        label="Profile"
        face={
          <PresenceFace presence="online" face="xl">
            <Avatar size="xl" tone="blue">
              <AvatarFallback>J</AvatarFallback>
            </Avatar>
          </PresenceFace>
        }
        name="justnatureusa"
        line="Shipping the drive tonight"
        menu={<MenuItem icon={Ban} label="Block" danger />}
      >
        <PersonProfileSection>
          <PropertyList
            layout="grouped"
            label="About justnatureusa"
            items={[
              { label: "Member since", value: "November 2, 2026" },
              { label: "Role", value: "Moderator" },
            ]}
          />
        </PersonProfileSection>
        <PersonProfileSection title="Spaces in common">
          <Text size="control">Harbor</Text>
        </PersonProfileSection>
      </PersonProfile>
    </div>
  );
}
