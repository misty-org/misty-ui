import { useState } from "react";
import {
  ArrowDownUp,
  Bot,
  Brain,
  Coins,
  FileDiff,
  FileText,
  FolderOpen,
  FolderPlus,
  FoldVertical,
  Settings,
  ScrollText,
  Timer,
  Check,
  CircleDot,
  Circle,
  Clock,
} from "lucide-react";
import {
  ActivityPanel,
  ActivityMore,
  ActivityRow,
  ActivitySection,
  Button,
  ContextUsage,
  IconButton,
  LetterTile,
  FramedPage,
  Mark,
  MenuItem,
  OverflowFadeText,
  Surface,
  ToolLines,
} from "../../../src";

export const meta = {
  name: "ActivityPanel",
  file: "patterns/ActivityPanel.tsx",
  about: "An agent chat's Activity, docked beside it: its session's stats, where it works, what it made and changed.",
  wide: true,
  order: 50,
};

export default function Example() {
  const [open, setOpen] = useState(true);
  const [stats, setStats] = useState(false);
  return (
    <Surface tone="page" className="flex h-180 overflow-hidden rounded-lg">
      <FramedPage
        autoSaveId="example-activity"
        end={
          open
            ? {
                id: "activity",
                label: "Resize the activity",
                width: 320,
                minWidth: 256,
                maxWidth: 560,
                narrow: "cover",
                content: (
                  <ActivityPanel>
                    <ActivitySection
                      title="Session"
                      subject={
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Mark of="engine:claude" size="1em" />
                          <OverflowFadeText>Opus 5.5</OverflowFadeText>
                        </span>
                      }
                    >
                      <ActivityRow icon={Bot} label="Scout" value="Spring launch" onOpen={() => undefined} />
                      <ActivityRow icon={ScrollText} label="Instructions" onOpen={() => undefined} />
                      <ActivityRow icon={Brain} label="Memory" onOpen={() => undefined} />
                      <ActivityRow icon={ArrowDownUp} label="Tokens" value="412k in, 38k out" />
                      <ActivityRow icon={Coins} label="Cost" value="$1.84" />
                      <ActivityRow icon={Timer} label="Session usage" value="23%" />
                    </ActivitySection>
                    <ActivitySection
                      title="Connectors"
                      end={
                        <IconButton label="Choose connectors">
                          <Settings />
                        </IconButton>
                      }
                    >
                      <ActivityRow leading={<LetterTile name="Asana" size="glyph" />} label="Asana" />
                      <ActivityRow
                        leading={<LetterTile name="Linear" size="glyph" />}
                        label="Linear"
                        action={{ label: "Sign in", onSelect: () => undefined }}
                      />
                      <ActivityRow leading={<LetterTile name="Notion" size="glyph" />} label="Notion" />
                      <ActivityMore label="Show more" onSelect={() => undefined} />
                    </ActivitySection>
                    <ActivitySection title="Context">
                      <ContextUsage
                        used={242200}
                        window={1000000}
                        format={(tokens) => `${(tokens / 1000).toFixed(1)}k`}
                        parts={[
                          { id: "memory", label: "Memory files", tokens: 105900, tone: "blue" },
                          { id: "messages", label: "Messages", tokens: 57000, tone: "orange" },
                          { id: "mcp", label: "MCP tools", tokens: 27800, tone: "cyan" },
                          { id: "tools", label: "System tools", tokens: 15900, tone: "purple" },
                          { id: "prompt", label: "System prompt", tokens: 11900, tone: "pink" },
                          { id: "skills", label: "Skills", tokens: 9800, tone: "grey" },
                        ]}
                      />
                      <ActivityRow icon={FoldVertical} label="Auto-compact at" value="967k" />
                    </ActivitySection>
                    <ActivitySection title="Tasks" subject="1/3">
                      <ActivityRow icon={Check} label="Read last year's launch notes" />
                      <ActivityRow icon={CircleDot} label="Draft the launch plan" />
                      <ActivityRow icon={Circle} label="List open questions" />
                    </ActivitySection>
                    <ActivitySection title="Working folder">
                      <ActivityRow icon={FolderOpen} label="Show folder" onOpen={() => undefined} />
                      <ActivityRow
                        icon={FolderOpen}
                        label="Launch plan"
                        onOpen={() => undefined}
                        menu={<MenuItem label="Remove access" />}
                        menuLabel="Launch plan actions"
                      />
                      <ActivityRow icon={FolderPlus} label="Add folder" onOpen={() => undefined} />
                    </ActivitySection>
                    <ActivitySection title="Outputs" subject="1">
                      <ActivityRow
                        icon={FileText}
                        label="launch-plan.md"
                        onOpen={() => undefined}
                        menu={<MenuItem label="Add to artifacts" />}
                        menuLabel="launch-plan.md actions"
                      />
                    </ActivitySection>
                    <ActivitySection title="Changes">
                      <ActivityRow
                        icon={FileDiff}
                        label="Working folder"
                        value={<ToolLines added={84} removed={0} />}
                        onOpen={() => undefined}
                      />
                    </ActivitySection>
                    <ActivitySection
                      title="Turn stats"
                      subject="4 turns"
                      open={stats}
                      onToggle={() => setStats((value) => !value)}
                    >
                      <ActivityRow icon={Clock} label="Last turn" value="1m 12s" />
                    </ActivitySection>
                  </ActivityPanel>
                ),
              }
            : null
        }
      >
        <div className="min-w-0 flex-1 p-4">
          <Button onClick={() => setOpen((value) => !value)}>Activity</Button>
        </div>
      </FramedPage>
    </Surface>
  );
}
