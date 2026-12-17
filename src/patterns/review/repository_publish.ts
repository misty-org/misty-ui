// Adapted from T3 Code's contracts/sourceControl and PublishRepositoryDialog.
// MIT, Copyright (c) 2026 T3 Tools Inc. See NOTICE.
export type PublishProvider = "github" | "gitlab";
export type RepositoryPublishHost = {
  provider: PublishProvider;
  host: "github.com" | "gitlab.com";
  viewer: string;
  branch: string;
  head: string | null;
};
export type RepositoryPublication = {
  expected: RepositoryPublishHost;
  name: string;
  visibility: "private" | "public";
  protocol: "https" | "ssh";
  remoteName: string;
};
export type PublicationStatus =
  "created" | "pushed" | "remote_added" | "unconfirmed" | "stale";

export function validPublishName(name: string) {
  return (
    /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/.test(name) &&
    !name.includes("..") &&
    !/(?:\.|\.git)$/i.test(name)
  );
}
export function validPublishRemote(name: string) {
  return /^[A-Za-z0-9][A-Za-z0-9_-]{0,62}$/.test(name);
}

export function publicationURLs({
  expected,
  name,
  protocol,
}: RepositoryPublication) {
  const path = expected.viewer + "/" + name;
  const url = "https://" + expected.host + "/" + path;
  return {
    url,
    remoteUrl:
      protocol === "ssh"
        ? "git@" + expected.host + ":" + path + ".git"
        : url + ".git",
  };
}
