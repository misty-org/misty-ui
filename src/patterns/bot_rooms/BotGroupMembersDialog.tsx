// Orca renderer/components/bots/BotGroupMembersDialog.tsx, adapted to the
// signed-in user's local CLI agents. MIT, Copyright (c) 2026 Lovecast Inc.
import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { Button } from "../../controls/Button";
import { Pressable } from "../../controls/Pressable";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import {
  BOT_GROUP_NAME_MAX_LENGTH,
  botGroupMissing,
  botGroupNameSuggestion,
  botGroupPickOrder,
  botGroupUnchanged,
} from "./bot-group-pick";

export type RoomBot = {
  id: string;
  name: string;
  engine: string;
  avatar?: ReactNode;
  unavailable?: boolean;
};
export type RoomMembers = { name: string; botIds: string[] };

function suggestion(names: string[]) {
  const option = botGroupNameSuggestion(names);
  if (!option) return "";
  const { a, b } = option.values;
  const text =
    option.key === "suggestTwo"
      ? a + " & " + b
      : a +
        ", " +
        b +
        " & " +
        (option.key === "suggestThree"
          ? option.values.c
          : option.values.count + " more");
  return text.slice(0, BOT_GROUP_NAME_MAX_LENGTH);
}
export function BotGroupMembersDialog({
  bots,
  saved,
  busy,
  error,
  onClose,
  onSave,
}: {
  bots: RoomBot[];
  saved?: RoomMembers;
  busy: boolean;
  error?: string;
  onClose(): void;
  onSave(room: RoomMembers): void;
}) {
  const [picked, setPicked] = useState(saved?.botIds ?? []);
  const [name, setName] = useState<string | undefined>(saved?.name);
  const botIds = botGroupPickOrder(saved?.botIds ?? [], picked);
  const names = botIds.map(
    (id) => bots.find((bot) => bot.id === id)?.name ?? "",
  );
  const title = name ?? suggestion(names);
  const missing = botGroupMissing(botIds.length, title, !!saved);
  const unavailable = botIds.some(
    (id) => !bots.some((bot) => bot.id === id && !bot.unavailable),
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>
            {saved ? "Edit bot group" : "New bot group"}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Input
            aria-label="Group name"
            value={title}
            onChange={(event) => setName(event.target.value)}
            maxLength={BOT_GROUP_NAME_MAX_LENGTH}
            placeholder="Group name"
            disabled={busy}
          />
          <Text wrap tone="muted" size="meta">
            Choose {saved ? "one to eight" : "two to eight"} of your Claude Code
            or Codex bots in this Space. Group history stays on this computer.
          </Text>
          <div role="group" aria-label="Members" className="grid gap-1">
            {bots.map((bot) => {
              const selected = botIds.includes(bot.id);
              return (
                <Pressable
                  key={bot.id}
                  wash="row"
                  selected={selected}
                  aria-pressed={selected}
                  aria-label={bot.name}
                  className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1"
                  disabled={
                    busy ||
                    (!selected && (bot.unavailable || botIds.length >= 8))
                  }
                  onClick={() =>
                    setPicked(
                      selected
                        ? picked.filter((id) => id !== bot.id)
                        : [...picked, bot.id],
                    )
                  }
                >
                  {bot.avatar}
                  <Text size="control" className="min-w-0 flex-1">
                    {bot.name}
                  </Text>
                  <Text size="meta" tone="muted">
                    {bot.unavailable ? "Unavailable" : bot.engine}
                  </Text>
                  {selected && <Check aria-hidden />}
                </Pressable>
              );
            })}
          </div>
          {(!bots.length || unavailable) && (
            <Text size="meta" tone="changed" wrap>
              {unavailable
                ? "Remove unavailable members before saving. Private bot rooms support Claude Code and Codex."
                : "Add Claude Code or Codex bots from the Workbench sidebar to start a group."}
            </Text>
          )}
          {error && (
            <Text wrap size="meta" role="alert" tone="danger">
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={
              !!missing ||
              unavailable ||
              busy ||
              !!(saved && botGroupUnchanged(saved, title, botIds))
            }
            onClick={() => onSave({ name: title.trim(), botIds })}
          >
            {saved ? "Save changes" : "Create group"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
