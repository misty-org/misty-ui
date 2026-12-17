// Adapted from Orca skills/installation/SkillInstallReviewContent.tsx at 298e0587.
// MIT © 2026 Lovecast Inc. See NOTICE.
import { useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Textarea } from "../../controls/Textarea";
import { Field } from "../../controls/Field";
import { OptionSelect } from "../../controls/OptionSelect";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { ManifestSource } from "./SkillManifest";
import { projectManifest, type ProjectSkillDraft } from "./skill_manifest";

export function ProjectSkillDialog({
  workspace,
  onCreate,
  onClose,
}: {
  workspace: string;
  onCreate: (draft: ProjectSkillDraft) => Promise<void>;
  onClose: () => void;
}) {
  const [destination, setDestination] =
    useState<ProjectSkillDraft["destination"]>("agents");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [review, setReview] = useState<ProjectSkillDraft>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const creating = useRef(false);
  function prepare() {
    const result = projectManifest({
      name,
      description,
      instructions,
      destination,
    });
    if (typeof result === "string") {
      setError(result);
      return;
    }
    setError("");
    setReview(result);
  }
  async function create() {
    if (!review || creating.current) return;
    creating.current = true;
    setBusy(true);
    setError("");
    try {
      await onCreate(review);
      onClose();
    } catch {
      setError(
        "Couldn’t create the skill. Check that this workspace is linked, the destination is writable and the name is unused.",
      );
    } finally {
      creating.current = false;
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !creating.current) onClose();
      }}
    >
      <DialogContent size="lg" layout="scroll">
        <DialogHeader>
          <DialogTitle>
            {review ? "Review project skill" : "New project skill"}
          </DialogTitle>
          <DialogDescription className="break-all">
            {workspace}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4" key={review ? "review" : "compose"}>
          {review ? (
            <>
              <Text as="p" size="meta" wrap className="font-mono">
                .{review.destination}/skills/{review.name}/SKILL.md
              </Text>
              <ManifestSource source={review.preview} />
              <Text as="p" size="meta" wrap tone="muted">
                This adds a new file to the checkout. Agents can discover it and
                some may ignore the manual invocation setting. Misty won’t run
                it or replace existing files.
              </Text>
            </>
          ) : (
            <>
              <Field label="Skill folder">
                <OptionSelect
                  value={destination}
                  onValueChange={(v) =>
                    setDestination(v === "claude" ? "claude" : "agents")
                  }
                  options={[
                    { value: "agents", label: ".agents/skills" },
                    { value: "claude", label: ".claude/skills" },
                  ]}
                />
              </Field>
              <Text as="p" size="meta" wrap tone="muted">
                {destination === "agents"
                  ? "Misty looks here for Codex, Gemini CLI and Antigravity skills."
                  : "Misty looks here for Claude Code and Grok CLI skills."}
              </Text>
              <Field label="Skill name">
                <Input
                  autoFocus
                  value={name}
                  placeholder="review-release"
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Description">
                <Input
                  value={description}
                  placeholder="When should someone use this skill?"
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
              <Field label="Instructions">
                <Textarea
                  rows={7}
                  value={instructions}
                  className="max-h-72"
                  placeholder="Describe the steps in Markdown. Leave out secrets."
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </Field>
            </>
          )}
          {error && (
            <Text role="alert" tone="danger" size="meta" wrap>
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            disabled={busy}
            variant="quiet"
            onClick={
              review
                ? () => {
                    setReview(undefined);
                    setError("");
                  }
                : onClose
            }
          >
            {review ? "Back" : "Cancel"}
          </Button>
          {review ? (
            <Button
              key="create"
              disabled={busy}
              variant="primary"
              onClick={() => void create()}
            >
              Create skill
            </Button>
          ) : (
            <Button key="review" variant="primary" onClick={prepare}>
              Review SKILL.md
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
