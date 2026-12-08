import { CircleArrowDown, RefreshCw } from "lucide-react";
import React from "react";
import {
  AppLogoImage,
  Button,
  FramedBar,
  FramedPage,
  IconButton,
  SearchField,
  StateMark,
  StoreDetails,
  StoreIndex,
  StoreIndexGroup,
  StoreIndexRow,
  StoreSheetSection,
  Text,
} from "../../../src";

export const meta = {
  name: "StoreIndex · StoreIndexGroup · StoreIndexRow · StoreDetails",
  file: "patterns/Store.tsx",
  about:
    "Explore as a list beside its details: every app under its category in the start column, the picked one's hero, facts and description in the work, and what's on this computer one icon away in the bar.",
  wide: true,
  order: 1,
};

const apps = [
  { id: "sketch", name: "Sketch", line: "Vector drawing and layout", maker: "Ana Ruiz", group: "Design" },
  { id: "palette", name: "Palette", line: "Color schemes from a picture", maker: "Leo Park", group: "Design" },
  { id: "notes", name: "Notes", line: "Plain notes, written together", maker: "Mia Chen", group: "Writing", update: true },
  { id: "slides", name: "Slides", line: "Talks and decks", maker: "Sam Ito", group: "Writing", here: true },
];

export default function Example() {
  const [picked, setPicked] = React.useState("sketch");
  const [mine, setMine] = React.useState(false);
  const app = apps.find((one) => one.id === picked) ?? apps[0];
  const shown = mine ? apps.filter((one) => one.update || one.here) : apps;
  const groups = mine
    ? [
        { title: "Updates", items: shown.filter((one) => one.update) },
        { title: "On this computer", items: shown.filter((one) => !one.update) },
      ]
    : ["Design", "Writing"].map((title) => ({ title, items: shown.filter((one) => one.group === title) }));
  const installed = app.update || app.here;
  return (
    <div className="h-130 overflow-hidden rounded-xl hairline-outline">
      <FramedPage
        autoSaveId="example-store-index"
        toolbar={
          <FramedBar start={<SearchField aria-label="Search apps" placeholder="Search apps" />}>
            <IconButton
              label="On this computer, 1 update"
              aria-pressed={mine}
              state="results"
              onClick={() => setMine(!mine)}
            >
              <CircleArrowDown />
            </IconButton>
            <IconButton label="Refresh catalog">
              <RefreshCw />
            </IconButton>
          </FramedBar>
        }
        start={{
          id: "apps",
          label: "Resize the apps",
          width: 320,
          minWidth: 260,
          maxWidth: 520,
          keep: true,
          content: (
            <StoreIndex label="Apps">
              {groups.map((group) =>
                group.items.length ? (
                  <StoreIndexGroup key={group.title} title={group.title} count={group.items.length}>
                    {group.items.map((one) => (
                      <StoreIndexRow
                        key={one.id}
                        logo={<AppLogoImage name={one.name} size="index" />}
                        title={one.name}
                        line={one.line}
                        end={one.update ? <StateMark kind="results" label="Update ready" /> : undefined}
                        selected={one.id === app.id}
                        onSelect={() => setPicked(one.id)}
                      />
                    ))}
                  </StoreIndexGroup>
                ) : null,
              )}
            </StoreIndex>
          ),
        }}
      >
        <StoreDetails
          key={app.id}
          logo={<AppLogoImage name={app.name} size="sheet" />}
          title={app.name}
          maker={app.maker}
          uninstall={installed ? { onSelect: () => undefined } : undefined}
          action={
            <Button variant="get" size="md" widthOf={["Get", "Update", "Open"]}>
              {app.update ? "Update" : app.here ? "Open" : "Get"}
            </Button>
          }
          facts={[
            { label: "Version", value: "2.4.0" },
            { label: "Size", value: "12 MB" },
            { label: "License", value: "MIT" },
            { label: "Source", value: "GitHub" },
          ]}
        >
          <Text as="p" size="body" wrap className="m-0">
            {`${app.line}, from its maker's own release.`}
          </Text>
          <StoreSheetSection title="What it can do">
            <Text size="body" wrap>
              Open and save your Projects' artifacts
            </Text>
          </StoreSheetSection>
        </StoreDetails>
      </FramedPage>
    </div>
  );
}
