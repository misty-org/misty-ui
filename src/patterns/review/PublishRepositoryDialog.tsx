// Adapted from T3 Code 3230a8a3, GitActionsControl.tsx PublishRepositoryDialog.
// MIT, Copyright (c) 2026 T3 Tools Inc. See NOTICE.
import { useLayoutEffect, useRef, useState } from "react";
import { Globe, Lock } from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Checkbox } from "../../controls/Checkbox";
import { Field } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import { Spinner } from "../../feedback/Spinner";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../overlays/Dialog";
import {
  publicationURLs,
  validPublishName,
  validPublishRemote,
  type RepositoryPublishHost,
  type PublishProvider,
  type RepositoryPublication,
  type PublicationStatus,
} from "./repository_publish";

export interface PublishRepositoryDialogProps {
  folder: string;
  onCheck(provider: PublishProvider): Promise<RepositoryPublishHost>;
  onPublish(reviewed: RepositoryPublication): Promise<PublicationStatus>;
  onClose(): void;
  onOpen(url: string): void;
}

const providers = [
  { value: "github", label: "GitHub" },
  { value: "gitlab", label: "GitLab" },
] as const;
const titles = {
  provider: "Publish repository",
  repository: "Repository details",
  review: "Review publication",
  result: "Publication result",
};

export function PublishRepositoryDialog({
  folder,
  onCheck,
  onPublish,
  onOpen,
  onClose,
}: PublishRepositoryDialogProps) {
  const [provider, setProvider] = useState<PublishProvider>("github");
  const [host, setHost] = useState<RepositoryPublishHost>();
  const [step, setStep] = useState<keyof typeof titles>("provider");
  const [name, setName] = useState("");
  const [visibility, setVisibility] =
    useState<RepositoryPublication["visibility"]>("private");
  const [protocol, setProtocol] =
    useState<RepositoryPublication["protocol"]>("https");
  const [remoteName, setRemoteName] = useState("origin");
  const [review, setReview] = useState<RepositoryPublication>();
  const [acknowledged, setAcknowledged] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [result, setResult] = useState<PublicationStatus>();
  // The opening owns every callback, including a delayed identity check.
  const current = useRef<symbol | null>(null);
  const submitted = useRef(false);
  useLayoutEffect(
    () => () => {
      current.current = null;
    },
    [],
  );
  const check = async () => {
    if (current.current || step !== "provider") return;
    const token = Symbol();
    current.current = token;
    setPending(true);
    setError(false);
    try {
      const checked = await onCheck(provider);
      if (current.current !== token) return;
      setHost(checked);
      setStep("repository");
    } catch {
      if (current.current === token) setError(true);
    } finally {
      if (current.current === token) {
        current.current = null;
        setPending(false);
      }
    }
  };
  const valid = validPublishName(name) && validPublishRemote(remoteName);
  const inspect = () => {
    if (!valid || !host || step !== "repository") return;
    setReview({ expected: host, name, visibility, protocol, remoteName });
    setAcknowledged(false);
    setStep("review");
  };
  const canPublish =
    review && (review.visibility === "private" || acknowledged);
  const publish = async () => {
    if (!review || !canPublish || submitted.current || step !== "review")
      return;
    submitted.current = true;
    const token = Symbol();
    current.current = token;
    setPending(true);
    const status = await onPublish(review).catch(() => "unconfirmed" as const);
    if (current.current !== token) return;
    setResult(status);
    setPending(false);
    setStep("result");
  };
  const back = () => {
    if (step === "review") {
      setReview(undefined);
      setStep("repository");
    } else {
      setHost(undefined);
      setName("");
      setVisibility("private");
      setProtocol("https");
      setRemoteName("origin");
      setStep("provider");
    }
  };
  const close = () => {
    if (submitted.current && !result) return;
    current.current = null;
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{titles[step]}</DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          {step === "provider" && (
            <>
              <Text size="body" wrap>
                Choose the service that will host your repository. Misty checks
                the account signed in to its local CLI before you review any
                changes.
              </Text>
              <ChoiceGroup
                label="Provider"
                value={provider}
                options={providers}
                fill
                disabled={pending}
                onChange={(value) => {
                  setError(false);
                  setProvider(value);
                }}
              />
              <Text size="meta" tone="muted" wrap className="break-all">
                {folder}
              </Text>
              {error && (
                <Text role="alert" tone="danger" size="meta" wrap>
                  Couldn’t verify this checkout or account. Check folder access,
                  make sure the repository has no remotes, and sign in using{" "}
                  {provider === "github" ? "gh" : "glab"}.
                </Text>
              )}
            </>
          )}
          {step === "repository" && host && (
            <>
              <Text size="body" weight="medium" wrap>
                {host.host}/{host.viewer}/
              </Text>
              <Field
                label="Repository name"
                error={
                  name && !validPublishName(name)
                    ? "Use a single repository name with up to 100 letters, numbers, dots, underscores or hyphens. Omit the .git suffix."
                    : undefined
                }
              >
                <Input
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="none"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <ChoiceGroup
                label="Visibility"
                value={visibility}
                fill
                options={[
                  { value: "private", label: "Private", icon: Lock },
                  { value: "public", label: "Public", icon: Globe },
                ]}
                onChange={setVisibility}
              />
              <Text
                size="meta"
                tone={visibility === "public" ? "waiting" : "muted"}
                wrap
              >
                {visibility === "public"
                  ? "Anyone on the web can read the repository and its history."
                  : "Only users with repository access can read it."}
              </Text>
              <Field
                label="Remote name"
                error={
                  !validPublishRemote(remoteName)
                    ? "Start with a letter or number. Use up to 63 letters, numbers, underscores or hyphens."
                    : undefined
                }
              >
                <Input
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="none"
                  value={remoteName}
                  onChange={(event) => setRemoteName(event.target.value)}
                />
              </Field>
              <ChoiceGroup
                label="Remote protocol"
                value={protocol}
                fill
                options={[
                  { value: "https", label: "HTTPS" },
                  { value: "ssh", label: "SSH" },
                ]}
                onChange={setProtocol}
              />
            </>
          )}
          {step === "review" && review && (
            <>
              <Text size="body" weight="medium" wrap className="break-all">
                Create a {review.visibility} repository at{" "}
                {publicationURLs(review).url} as @{review.expected.viewer}.
              </Text>
              <Text size="meta" wrap className="break-all">
                Add {review.remoteName} to {folder} using{" "}
                {publicationURLs(review).remoteUrl}.
              </Text>
              <Text size="body" wrap className="break-all">
                {review.expected.head
                  ? `Push ${review.expected.branch} at ${review.expected.head} with its full committed history. Review earlier commits for secrets. Uncommitted files stay on this computer.`
                  : `Branch ${review.expected.branch} has no commits. Create an empty repository and add the remote without pushing files.`}
              </Text>
              {review.visibility === "public" && (
                <Field
                  layout="inline"
                  label="I understand anyone can read this repository and its history"
                >
                  <Checkbox
                    checked={acknowledged}
                    disabled={pending}
                    onCheckedChange={(value) => setAcknowledged(value === true)}
                  />
                </Field>
              )}
            </>
          )}
          {result && review && (
            <Result review={review} status={result} onOpen={onOpen} />
          )}
          {pending && (
            <Spinner
              label={
                step === "review"
                  ? "Publishing repository"
                  : "Verifying account"
              }
            />
          )}
        </DialogBody>
        <DialogFooter>
          {step !== "result" && (
            <Button
              variant="quiet"
              disabled={pending && step === "review"}
              onClick={close}
            >
              Cancel
            </Button>
          )}
          {(step === "repository" || step === "review") && (
            <Button disabled={pending} variant="secondary" onClick={back}>
              Back
            </Button>
          )}
          {step === "provider" && (
            <Button
              variant="primary"
              disabled={pending}
              onClick={() => void check()}
            >
              {error ? "Check again" : "Check account"}
            </Button>
          )}
          {step === "repository" && (
            <Button variant="primary" disabled={!valid} onClick={inspect}>
              Review publication
            </Button>
          )}
          {step === "review" && (
            <Button
              variant={review?.visibility === "public" ? "danger" : "primary"}
              disabled={pending || !canPublish}
              onClick={() => void publish()}
            >
              {review?.visibility === "public"
                ? "Publish public repository"
                : "Publish private repository"}
            </Button>
          )}
          {step === "result" && (
            <Button variant="primary" onClick={close}>
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Result({
  review,
  status,
  onOpen,
}: {
  review: RepositoryPublication;
  status: PublicationStatus;
  onOpen(url: string): void;
}) {
  const { url } = publicationURLs(review);
  const message = {
    pushed: `Published ${review.expected.branch} and added the ${review.remoteName} remote.`,
    remote_added: review.expected.head
      ? `Created the repository and added ${review.remoteName}. Check the remote branch before pushing again. The push was not confirmed.`
      : `Created an empty repository and added ${review.remoteName}. Make a commit when you’re ready to push.`,
    created: `Created the repository. Misty couldn’t add ${review.remoteName} to the local checkout. Check your remotes before linking it manually.`,
    unconfirmed:
      "Misty couldn’t confirm publication. Check the destination and your local remotes before starting another attempt.",
    stale:
      "The checkout, signed-in account or folder access changed. No publish request was sent. Reopen the dialog to review again.",
  }[status];
  return (
    <>
      <Text role="status" size="body" wrap>
        {message}
      </Text>
      <Text size="meta" tone="muted" wrap className="break-all">
        {url}
      </Text>
      {status !== "stale" && (
        <Button variant="secondary" onClick={() => onOpen(url)}>
          {status === "unconfirmed" ? "Check destination" : "Open repository"}
        </Button>
      )}
    </>
  );
}
