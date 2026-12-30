import { Button, Office, PopoverActions, PopoverHeader, PopoverText, type OfficeAgent } from "../../../src";

export const meta = {
  name: "Office",
  file: "patterns/office/Office.tsx",
  about:
    "All of someone's agents at work, as a floor plan: a building for each computer, a room for each project, a desk for each agent at work, and a lounge with six seats for the idle ones.",
  wide: true,
  order: 79,
};

const idle: OfficeAgent[] = [
  { id: "notes", name: "Release notes", engine: "claude", state: "idle", doing: "Idle for 4m" },
  { id: "pixel", name: "Pixel", bot: true, face: "amber-cloud", state: "idle", doing: "Idle for 20m" },
];

export default function Example() {
  return (
    <div className="flex h-160">
      <Office
        buildings={[
          {
            id: "mac",
            name: "MacBook Pro",
            portable: true,
            quiet: ["docs-site"],
            rooms: [
              {
                id: "web",
                name: "web-app",
                agents: [
                  { id: "sign-in", name: "Fix sign-in redirect", engine: "claude", state: "working", act: "write", doing: "Editing Session.tsx", helpers: 2 },
                  { id: "layout", name: "Settings layout", engine: "codex", state: "needs_you", doing: "Waiting for you", asks: "Keep the old one?" },
                ],
              },
              {
                id: "server",
                name: "server",
                agents: [
                  { id: "limits", name: "Rate limits", engine: "gemini", state: "working", act: "read", doing: "Reading routes.ts" },
                  { id: "upgrade", name: "Upgrade the driver", engine: "claude", state: "done", doing: "Finished 2m ago" },
                ],
              },
            ],
          },
        ]}
        lounge={idle}
        renderCard={(agent, close) => (
          <>
            <PopoverHeader title={agent.name} />
            <PopoverText>{agent.asks ?? agent.doing}</PopoverText>
            <PopoverActions>
              <Button variant="primary" onClick={close}>
                Open chat
              </Button>
            </PopoverActions>
          </>
        )}
      />
    </div>
  );
}
