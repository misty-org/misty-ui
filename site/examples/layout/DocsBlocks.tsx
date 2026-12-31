import {
  DocsCallout,
  DocsCard,
  DocsCards,
  DocsCodeTabs,
  DocsFeedback,
  DocsFileTree,
  DocsPageMeta,
  DocsPropsTable,
  DocsStep,
  DocsSteps,
  DocsTab,
  DocsTabs,
  DocsTitle,
  Text,
} from "../../../desktop/src";

export const meta = {
  name: "DocsCallout · DocsSteps · DocsCodeTabs · DocsTabs · DocsCards · DocsFileTree · DocsPropsTable · DocsPageMeta · DocsFeedback",
  file: "layout/DocsBlocks.tsx",
  about: "The pieces a docs page is written with: callouts, numbered steps, tabs, cards, a file tree, a props table, and the page's own meta and feedback.",
  wide: true,
  order: 22,
};

const install = [
  { label: "npm", code: "npm install @misty-ui/desktop yjs y-protocols", language: "bash" as const },
  { label: "pnpm", code: "pnpm add @misty-ui/desktop yjs y-protocols", language: "bash" as const },
  { label: "bun", code: "bun add @misty-ui/desktop yjs y-protocols", language: "bash" as const },
];

export default function Example() {
  return (
    <div className="mx-auto grid max-w-3xl">
      <DocsTitle eyebrow="Self-hosting" title="Set up a server" lead="Run your own Misty server with Docker." />
      <DocsPageMeta updated="2026-11-30" editHref="https://github.com/misty-org/misty-website" />

      <DocsCallout>Agents don't run on the server, so it needs no model keys.</DocsCallout>
      <DocsCallout kind="warning" title="Keep a copy of your secrets">
        If you lose the secrets volume but keep the database, nobody can sign in.
      </DocsCallout>

      <DocsSteps>
        <DocsStep title="Get the code">
          <DocsCodeTabs group="package-manager" tabs={install} />
        </DocsStep>
        <DocsStep title="Write your settings">
          <DocsFileTree
            items={[
              {
                name: ".env/server",
                children: [
                  { name: "misty.env", note: "hostname and sign-in" },
                  { name: "cloudflare.env", note: "tunnel and storage" },
                  { name: "oauth.env", note: "Google sign-in" },
                ],
              },
            ]}
          />
        </DocsStep>
        <DocsStep title="Start it">
          <Text size="body" wrap>
            The first start builds the images and takes a few minutes.
          </Text>
        </DocsStep>
      </DocsSteps>

      <DocsTabs items={["macOS", "Windows"]} group="system">
        <DocsTab value="macOS">
          <Text size="body" wrap>Open the downloaded file and drag Misty to Applications.</Text>
        </DocsTab>
        <DocsTab value="Windows">
          <Text size="body" wrap>Run the installer and follow its steps.</Text>
        </DocsTab>
      </DocsTabs>

      <DocsPropsTable
        props={[
          { name: "kind", type: '"note" | "tip" | "warning" | "danger"', default: '"note"', description: "What the callout is about." },
          { name: "title", type: "string", description: "Leads it in bright text." },
          { name: "children", type: "ReactNode", required: true, description: "A few lines to read before going on." },
        ]}
      />

      <DocsCards>
        <DocsCard title="Use Misty" points={["Agents and engines", "Spaces and calls"]} onSelect={() => {}}>
          Agents, chats, Spaces, Projects and artifacts.
        </DocsCard>
        <DocsCard title="Run your own server" points={["Set up a server", "Updates and backups"]} onSelect={() => {}}>
          Docker on your own domain.
        </DocsCard>
        <DocsCard title="Build apps for Misty" points={["How the SDK works", "Get your app listed"]} onSelect={() => {}}>
          Bring an open-source app to Spaces.
        </DocsCard>
      </DocsCards>

      <DocsFeedback onAnswer={() => {}} />
    </div>
  );
}
