import { Ban, Phone } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Button,
  IconButton,
  MenuItem,
  PersonRow,
  PresenceFace,
} from "../../../desktop/src";

export const meta = {
  name: "PersonRow",
  file: "patterns/people/PersonRow.tsx",
  about: "",
  order: 16,
};

const face = (initial: string, presence: "online" | "idle" | "offline") => (
  <PresenceFace presence={presence}>
    <Avatar tone="blue">
      <AvatarFallback>{initial}</AvatarFallback>
    </Avatar>
  </PresenceFace>
);

export default function Example() {
  return (
    <div className="grid max-w-xl gap-0.5">
      <PersonRow
        face={face("P", "offline")}
        name="prime"
        line="Wants to join Weekend build"
        actions={
          <>
            <Button size="sm">Approve</Button>
            <Button size="sm" variant="quiet">
              Refuse
            </Button>
          </>
        }
      />
      <PersonRow
        face={face("J", "online")}
        name="justnatureusa"
        line="In Lounge in Weekend build"
        onOpen={() => {}}
        tools={
          <>
            <IconButton label="Join Lounge">
              <Phone />
            </IconButton>
          </>
        }
        menu={<MenuItem icon={Ban} label="Block" danger />}
      />
      <PersonRow face={face("A", "offline")} name="ana.r" line="Offline" away onOpen={() => {}} />
    </div>
  );
}
