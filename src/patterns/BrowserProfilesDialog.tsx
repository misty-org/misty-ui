// Orca BrowserToolbarMenu and browser-toolbar-profile-sub at 298e0587,
// adapted to WebKit's ephemeral profiles. MIT © 2026 Lovecast Inc.
import { useEffect, useRef, useState } from "react";
import { Button } from "../controls/Button";
import { Field, FieldError } from "../controls/Field";
import { Input } from "../controls/Input";
import { OptionSelect } from "../controls/OptionSelect";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import { ConfirmDeleteDialog } from "../overlays/ConfirmDeleteDialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

type Profile = { id: string; name: string };
type Action =
  | { kind: "list" }
  | { kind: "create"; name: string }
  | { kind: "remove"; id: string };
export function BrowserProfilesDialog({
  current,
  hasPage,
  inUse,
  onProfiles,
  onSelect,
  onClose,
}: {
  current?: string;
  hasPage: boolean;
  inUse(id: string): boolean;
  onProfiles(action: Action): Promise<Profile[]>;
  onSelect(profile: Profile | undefined, newTab: boolean): Promise<void>;
  onClose(): void;
}) {
  const [profiles, setProfiles] = useState<Profile[]>();
  const [selected, setSelected] = useState(current ?? "");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<Profile>();
  const request = useRef<symbol | undefined>(undefined);
  const initial = useRef(onProfiles);
  const choice = profiles?.find((p) => p.id === selected);
  const changed = selected !== (current ?? "");
  const validName =
    !!name.trim() &&
    !profiles?.some((p) => p.name.toLowerCase() === name.trim().toLowerCase());
  const blocked = busy || !profiles || !!(selected && !choice);
  async function update(action: Action) {
    if (request.current) return;
    const id = Symbol();
    request.current = id;
    setError(undefined);
    setBusy(true);
    try {
      const rows = await (
        action.kind === "list" ? initial.current : onProfiles
      )(action);
      if (request.current !== id) return;
      if (action.kind === "create") {
        const added = rows.find((p) => p.name === action.name);
        if (!added) throw Error();
        setSelected(added.id);
        setName("");
        setCreating(false);
      } else if (action.kind === "remove") {
        setSelected(current ?? "");
      }
      setProfiles(rows);
    } catch {
      if (request.current === id)
        setError(
          "Couldn’t update private profiles. Check that this tab and profile are still available.",
        );
    } finally {
      if (request.current === id) {
        request.current = undefined;
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    void update({ kind: "list" });
    return () => {
      request.current = undefined;
    };
  }, []);
  async function apply(newTab: boolean) {
    if (request.current || blocked || (!newTab && !changed)) return;
    const id = Symbol();
    request.current = id;
    setError(undefined);
    setBusy(true);
    try {
      await onSelect(choice, newTab);
      if (request.current === id) onClose();
    } catch {
      if (request.current === id)
        setError(
          "Couldn’t switch profiles. Reopen this menu from an idle personal tab.",
        );
    } finally {
      if (request.current === id) {
        request.current = undefined;
        setBusy(false);
      }
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>Private browser profiles</DialogTitle>
          <DialogDescription>
            Tabs you assign to the same profile share site data in this
            conversation until you close this window or sign out. Other tabs
            stay isolated.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <FieldError message={error} />
          {busy && !profiles && (
            <PaneLoading row label="Checking private profiles" />
          )}
          {profiles &&
            (creating ? (
              <Field label="Profile name">
                <Input
                  autoFocus
                  maxLength={48}
                  value={name}
                  disabled={busy}
                  placeholder="Work"
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
            ) : (
              <>
                <Field label="Tab profile">
                  <OptionSelect
                    aria-label="Tab profile"
                    value={selected}
                    disabled={busy}
                    onValueChange={(value) => {
                      setSelected(value);
                      setError(undefined);
                    }}
                    options={[
                      { value: "", label: "Isolated tab" },
                      ...profiles.map((p) => ({ value: p.id, label: p.name })),
                    ]}
                  />
                </Field>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    disabled={busy || profiles.length >= 12}
                    onClick={() => setCreating(true)}
                  >
                    New profile
                  </Button>
                  {choice && (
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={busy || inUse(choice.id)}
                      onClick={() => setDeleting(choice)}
                    >
                      Remove profile
                    </Button>
                  )}
                </div>
                {choice && inUse(choice.id) && (
                  <Text size="meta" tone="muted" wrap>
                    Switch away from this profile or close its tabs before
                    removing it.
                  </Text>
                )}
                {changed && (
                  <Text size="meta" wrap>
                    {hasPage
                      ? "Switching closes this page. Unsaved changes will be lost. Open a new tab to keep it."
                      : "This tab will start blank. No addresses or sign-ins are copied."}
                  </Text>
                )}
              </>
            ))}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => (creating ? setCreating(false) : onClose())}
          >
            {creating ? "Back" : "Close"}
          </Button>
          {creating ? (
            <Button
              variant="primary"
              disabled={busy || !validName}
              onClick={() => void update({ kind: "create", name: name.trim() })}
            >
              Create profile
            </Button>
          ) : profiles ? (
            <>
              <Button disabled={blocked} onClick={() => void apply(true)}>
                Open new tab
              </Button>
              <Button
                variant="primary"
                disabled={blocked || !changed}
                onClick={() => void apply(false)}
              >
                {hasPage ? "Close page and switch" : "Switch profile"}
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
      {deleting && (
        <ConfirmDeleteDialog
          open
          title={"Remove “" + deleting.name + "”?"}
          what="This discards this profile’s temporary site data."
          confirmLabel="Remove"
          onOpenChange={(open) => {
            if (!open) setDeleting(undefined);
          }}
          onConfirm={() => update({ kind: "remove", id: deleting.id })}
        />
      )}
    </Dialog>
  );
}
