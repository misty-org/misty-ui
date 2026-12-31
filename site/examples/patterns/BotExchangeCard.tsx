import { BotExchangeCard } from "../../../desktop/src";

export const meta = {
  name: "BotExchangeCard",
  file: "patterns/BotExchangeCard.tsx",
  about: "Shared Bot-to-Bot exchange card rendered identically in both Bots' chats, with expandable taint, device, duration, and cost details.",
  wide: false,
  order: 78,
};

export default function Example() {
  return (
    <div className="max-w-xl">
      <BotExchangeCard
        sender={{ name: "Planner Bot" }}
        receiver={{ name: "Research Bot" }}
        kind="asked"
        prompt="Summarize the breaking changes in the latest database driver release."
        response="Connection pool defaults changed from 10 to 20, and TLS verification is now strict by default."
        status="completed"
        taints={["private", "from_outside"]}
        device="Studio Mac"
        duration="14s"
        cost="$0.03"
        timestamp="09:14"
        defaultDetailsOpen
      />
    </div>
  );
}
