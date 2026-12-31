import { ActivityItem, Avatar, AvatarFallback } from "../../../desktop/src";

export const meta = {
  name: "ActivityItem",
  file: "patterns/home/ActivityItem.tsx",
  about: "What happened lately, in a home's activity column.",
  order: 46,
};

const face = (initials: string) => (
  <Avatar size="xs">
    <AvatarFallback>{initials}</AvatarFallback>
  </Avatar>
);

export default function Example() {
  return (
    <ul className="flex w-80 flex-col gap-4">
      <ActivityItem
        face={face("DS")}
        actor="Dwight Schrute"
        action="commented"
        body="Beet research is a legitimate business expense. The receipts are in your drawer."
        subject={{ label: "SCR-5", detail: "Review the beet farm expenses", onOpen: () => undefined }}
        at="13 minutes ago"
      />
      <ActivityItem
        face={face("PB")}
        actor="Pam Beesly"
        action="changed status from Todo to In progress"
        subject={{ label: "TLM-1", detail: "Edit the heist sequence", onOpen: () => undefined }}
        at="2 hours ago"
      />
    </ul>
  );
}
