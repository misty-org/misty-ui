// Orca project-view-reference and github-project/ProjectViewWrapper. MIT © 2026 Lovecast Inc.
import {
  ProjectDirectory,
  type GithubProjectDirectory,
} from "./GithubProjectDirectory";
export type { GithubProjectDirectory } from "./GithubProjectDirectory";
import { useState } from "react";
import { PanelsTopLeft } from "lucide-react";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogDescription,
} from "../../overlays/Dialog";
import {
  GithubProjectTable,
  type GithubProjectPage,
  type GithubProjectChange,
} from "./GithubProjectTable";

export interface GithubProjectDialogProps {
  repository: string;
  busy: boolean;
  message?: string;
  directory?: GithubProjectDirectory;
  onDiscover?(): void;
  page?: GithubProjectPage;
  pageIndex: number;
  onOpen: (url: string) => void;
  onView: (url: string) => void;
  onRefresh: () => void;
  onPage: (back: boolean) => void;
  onChange: (value: GithubProjectChange) => void;
  onClose: () => void;
}
export function GithubProjectDialog({
  repository,
  busy,
  message,
  page,
  onClose,
  onView,
  onDiscover,
  directory,
  ...props
}: GithubProjectDialogProps) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  return (
    <>
      <Button
        icon={PanelsTopLeft}
        variant="quiet"
        onClick={() => setOpen(true)}
      >
        GitHub Projects
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) {
            onClose();
            setUrl("");
          }
          setOpen(value);
        }}
      >
        <DialogContent size="xl" layout="scroll">
          <DialogHeader>
            <DialogTitle>GitHub Projects</DialogTitle>
            <DialogDescription>
              Browse issues and pull requests from {repository} using your local
              GitHub account.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="grid min-w-0 grid-cols-1 gap-3">
            {!page && (
              <form
                className="flex min-w-0 items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!busy && url.trim()) onView(url.trim());
                }}
              >
                <Input
                  aria-label="GitHub project URL"
                  placeholder="https://github.com/orgs/example/projects/1"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={512}
                  disabled={busy}
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={busy || !url.trim()}
                >
                  Open project
                </Button>
              </form>
            )}
            {!page && onDiscover && (
              <ProjectDirectory
                directory={directory}
                busy={busy}
                onDiscover={onDiscover}
                onChoose={onView}
              />
            )}
            {message && (
              <div role="status">
                <Text size="meta" wrap>
                  {message}
                </Text>
              </div>
            )}
            {busy && (
              <Text size="meta" tone="muted">
                Waiting for GitHub…
              </Text>
            )}
            {page ? (
              <GithubProjectTable
                key={JSON.stringify([page.revision, props.pageIndex])}
                {...props}
                busy={busy}
                page={page}
                onView={onView}
              />
            ) : (
              <Text size="meta" tone="muted" wrap>
                Paste an organization or personal project link. A view link
                applies its saved filter. Reading requires Projects access in
                the GitHub CLI.
              </Text>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
