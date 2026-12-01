import { Hash, MessagesSquare, Pin, Users } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  ChannelDivider,
  ChannelHeader,
  ChannelWelcome,
  FramedPage,
  MemberGroupHeading,
  MemberList,
  MemberRow,
  MentionMark,
  NewMessagesLine,
  SearchField,
  Text,
  TypingLine,
} from "../../../src";

export const meta = {
  name: "ChannelHeader · ChannelWelcome · ChannelDivider · TypingLine · NewMessagesLine · MentionMark · MemberList · MemberGroupHeading · MemberRow",
  file: "patterns/channel/*",
  about: "",
  wide: true,
  order: 14,
};

function ChannelDemo() {
  return (
    <div className="h-96 overflow-hidden rounded-lg border border-charcoal-border">
      <FramedPage
        autoSaveId="example-channel"
        header={
          <ChannelHeader
            icon={Hash}
            name="general"
            topic="Anything about the project"
            actions={[
              { id: "threads", icon: MessagesSquare, label: "Threads", priority: 2 },
              { id: "pinned", icon: Pin, label: "Pinned", priority: 1 },
              { id: "members", icon: Users, label: "Members", priority: 3, pressed: true },
            ]}
            end={<SearchField containerClassName="w-56" aria-label="Search" placeholder="Search" />}
          />
        }
        end={{
          id: "members",
          label: "Resize the member list",
          width: 240,
          content: (
            <MemberList label="Members">
              <MemberGroupHeading title="Online" count={2} />
              <MemberRow
                avatar={
                  <Avatar size="sm">
                    <AvatarFallback>AL</AvatarFallback>
                  </Avatar>
                }
                name="Ada"
                color="#e5533d"
                owner
                presence="online"
                line="Reviewing the gallery"
              />
              <MemberRow
                avatar={
                  <Avatar size="sm">
                    <AvatarFallback>GH</AvatarFallback>
                  </Avatar>
                }
                name="Grace"
                presence="waiting"
              />
              <MemberGroupHeading title="Integrations" count={1} />
              <MemberRow
                avatar={
                  <Avatar size="sm">
                    <AvatarFallback>D</AvatarFallback>
                  </Avatar>
                }
                name="Deploy bot"
                line="Reads and writes rooms"
              />
            </MemberList>
          ),
        }}
      >
        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-4">
          <ChannelWelcome
            icon={Hash}
            title="Welcome to #general"
            line="This is the start of the channel."
          />
          <ChannelDivider label="Today" kind="date" />
          <div className="relative px-2">
            <MentionMark />
            <Text size="body">@you can you look at the gallery?</Text>
          </div>
          <ChannelDivider kind="new" />
          <TypingLine label="Ada is typing…" />
          <NewMessagesLine count={3} onPress={() => {}} />
        </div>
      </FramedPage>
    </div>
  );
}

function LoadingMembersDemo() {
  return (
    <div className="h-72 w-60 overflow-hidden rounded-lg border border-charcoal-border">
      <MemberList label="Members" loading />
    </div>
  );
}

export default function Example() {
  return (
    <div className="grid gap-4">
      <ChannelDemo />
      <LoadingMembersDemo />
    </div>
  );
}
