// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, useMemo, useRef } from "react";
import "./ui/tokens.css";
import "./editor/styles/app.css";
import { Workspace } from "./editor/App";
import { embedCollab, embedSession, type CanvasHostApi, type EmbedOptions } from "./editor/host";
import { refreshAssets, setAssetResolver } from "./editor/lib/assets";
import { setApiHandler } from "./editor/lib/api_fetch";
import { setLocalHost, sendToEditor } from "./editor/lib/host";
import { setUnfurler } from "./editor/lib/unfurl";

export type { CanvasHostApi, EmbedOptions } from "./editor/host";
export type { Uploaded } from "./editor/lib/bridge";
export type { ExportFormat } from "./editor/lib/exports";
export type { ImportFormat } from "./editor/lib/importflag";
export type { Preview } from "./editor/lib/unfurl";
export type { CanvasUser, Role } from "./ui/index";
export { refreshAssets, sendToEditor };

/** The whole canvas editor (pages, whiteboards, diagrams, databases and sheets) in the app's own
 *  page, over a document the app keeps in sync. It fills its parent. */
export function CanvasEditor(props: EmbedOptions) {
  const latest = useRef(props.host);
  latest.current = props.host;
  const host = useMemo<CanvasHostApi>(
    () => ({
      upload: (file, onProgress) => latest.current.upload(file, onProgress),
      exportFile: props.host.exportFile ? (format, title) => latest.current.exportFile?.(format, title) : undefined,
      members: props.host.members ? (query) => latest.current.members?.(query) ?? Promise.resolve(null) : undefined,
      resolveAsset: (src) => latest.current.resolveAsset?.(src) ?? null,
      unfurl: props.host.unfurl ? (url) => latest.current.unfurl?.(url) ?? Promise.resolve(null) : undefined,
      linkClick: (url) => latest.current.linkClick?.(url),
      api: (url, init) => latest.current.api?.(url, init) ?? null,
      message: (id, values) => latest.current.message?.(id, values),
    }),
    [!!props.host.exportFile, !!props.host.members, !!props.host.unfurl],
  );
  const { doc, awareness, role, isNew, hostName } = props;
  const { id: userId, name: userName, color: userColor, avatar } = props.user;
  const { id: fileId, name: fileName } = props.file;
  const formats = (props.importFormats ?? []).join(",");
  const options = useMemo<EmbedOptions>(
    () => ({
      doc,
      awareness,
      role,
      isNew,
      hostName,
      host,
      user: { id: userId, name: userName, color: userColor, avatar },
      file: { id: fileId, name: fileName },
      importFormats: props.importFormats,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc, awareness, role, isNew, hostName, host, userId, userName, userColor, avatar, fileId, fileName, formats],
  );
  const latestOptions = useRef(options);
  latestOptions.current = options;
  const session = useMemo(
    () => embedSession(latestOptions.current),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc, awareness, role, isNew, hostName, host, userId, userName, userColor, avatar, fileId, formats],
  );
  const collab = useMemo(
    () => embedCollab(latestOptions.current),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc, awareness, role, userId, userName, userColor],
  );
  useEffect(() => () => collab.destroy(), [collab]);
  const connect = useMemo(
    () => () => {
      setAssetResolver(host.resolveAsset ?? null);
      setUnfurler(host.unfurl ? { preview: host.unfurl } : null);
      setLocalHost((id, values) => host.message?.(id, values));
      setApiHandler((url, init) => host.api?.(url, init) ?? null);
    },
    [host],
  );
  useMemo(() => connect(), [connect]);
  useEffect(() => {
    connect();
    return () => {
      setAssetResolver(null);
      setUnfurler(null);
      setLocalHost(null);
      setApiHandler(null);
    };
  }, [connect]);
  return <Workspace key={`${fileId}:${role}`} session={session} collab={collab} demo={null} onReboot={() => undefined} />;
}
