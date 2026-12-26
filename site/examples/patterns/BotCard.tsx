import { BotCard } from "../../../src";

export const meta = {
  name: "BotCard",
  file: "patterns/BotCard.tsx",
  about: "Signed Bot approval and summary card with permission mode, device, Space, sites, limits, automations, and signature provenance.",
  wide: false,
  order: 77,
};

export default function Example() {
  return (
    <div className="max-w-lg">
      <BotCard
        name="Release Bot"
        jobSummary="Drafts weekly release notes and verifies changelogs before tagging."
        permissionMode="approved_ahead"
        defaultDevice="MacBook Pro"
        usualSpace="Engineering"
        siteScope="my_sites"
        listedSites={["github.com", "docs.mistysys.com"]}
        folders={["/Users/ana/code/misty"]}
        teams={["Website"]}
        dailyLimit={{ workingTime: "2 hours", dollars: "$15" }}
        automationsSummary="Weekdays at 09:00"
        signature={{
          version: 3,
          signerDevice: "MacBook Pro",
          signedAt: "Today 08:40",
          status: "signed",
        }}
        onCancel={() => undefined}
        onEdit={() => undefined}
        onConfirm={() => undefined}
      />
    </div>
  );
}
