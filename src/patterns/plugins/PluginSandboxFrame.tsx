import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { EmptyState } from "../../feedback/StateView";
import { observePluginFrameTheme, readPluginFrameTheme, type PluginFrameTheme } from "./plugin_frame_theme";

export interface PluginFrameHandle {
  postMessage(message: unknown): void;
}

export interface PluginSandboxFrameProps {
  title: string;
  mode: "isolated" | "iframe";
  hidden?: boolean;
  requiredFrame?: "any" | "isolated";
  isolatedAvailable?: boolean;
  sandboxUrl?: string;
  html?: string;
  onBoundsChange?: (rect: { x: number; y: number; width: number; height: number }) => void;
  onMessage?: (message: unknown) => void;
  onThemeChange?: (theme: PluginFrameTheme) => void;
  frameRef?: Ref<PluginFrameHandle>;
}

export function PluginSandboxFrame({
  title,
  mode,
  hidden = false,
  requiredFrame = "any",
  isolatedAvailable = false,
  sandboxUrl,
  html,
  onBoundsChange,
  onMessage,
  onThemeChange,
  frameRef,
}: PluginSandboxFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const effectiveMode = mode === "isolated" && isolatedAvailable ? "isolated" : "iframe";

  useImperativeHandle(
    frameRef,
    () => ({
      postMessage(message: unknown) {
        if (effectiveMode === "iframe" && iframeRef.current?.contentWindow) {
          const targetOrigin = sandboxUrl ? new URL(sandboxUrl).origin : "*";
          iframeRef.current.contentWindow.postMessage(message, targetOrigin);
        }
      },
    }),
    [effectiveMode, sandboxUrl],
  );

  useEffect(() => {
    const pushTheme = (theme: PluginFrameTheme) => {
      onThemeChange?.(theme);
      if (effectiveMode === "iframe" && iframeRef.current?.contentWindow && sandboxUrl) {
        iframeRef.current.contentWindow.postMessage(
          { type: "misty:sandbox-theme", theme },
          new URL(sandboxUrl).origin,
        );
      }
    };
    pushTheme(readPluginFrameTheme());
    return observePluginFrameTheme(pushTheme);
  }, [effectiveMode, sandboxUrl, onThemeChange]);

  useEffect(() => {
    if (effectiveMode !== "isolated" || hidden || !containerRef.current || !onBoundsChange) return;
    const el = containerRef.current;
    const report = () => {
      const r = el.getBoundingClientRect();
      onBoundsChange({ x: r.left, y: r.top, width: r.width, height: r.height });
    };
    report();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(report);
    ro.observe(el);
    window.addEventListener("resize", report);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", report);
    };
  }, [effectiveMode, hidden, onBoundsChange]);

  useEffect(() => {
    if (effectiveMode !== "iframe") return;
    const expectedOrigin = sandboxUrl ? new URL(sandboxUrl).origin : null;
    const handle = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (expectedOrigin && event.origin !== expectedOrigin) return;
      const msg = event.data;
      if (msg && typeof msg === "object" && (msg as { type?: string }).type === "misty:sandbox-ready") {
        if (html && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { type: "misty:sandbox-load", html },
            expectedOrigin ?? "*",
          );
          iframeRef.current.contentWindow.postMessage(
            { type: "misty:sandbox-theme", theme: readPluginFrameTheme() },
            expectedOrigin ?? "*",
          );
        }
        return;
      }
      onMessage?.(msg);
    };
    window.addEventListener("message", handle);
    return () => window.removeEventListener("message", handle);
  }, [effectiveMode, sandboxUrl, html, onMessage]);

  if (requiredFrame === "isolated" && !isolatedAvailable) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <EmptyState
          title="Isolated desktop frame required"
          line={`${title} requires Misty's isolated desktop frame. Switch to Source to view or edit this file.`}
        />
      </div>
    );
  }

  if (effectiveMode === "isolated") {
    if (hidden) return null;
    return (
      <div
        ref={containerRef}
        data-plugin-frame-mode="isolated"
        aria-label={title}
        className="relative min-h-48 flex-1 w-full"
      />
    );
  }

  return (
    <div
      aria-hidden={hidden || undefined}
      className={
        hidden
          ? "pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px overflow-hidden opacity-0"
          : "relative min-h-48 flex-1 w-full"
      }
    >
      <iframe
        ref={iframeRef}
        title={title}
        src={sandboxUrl}
        srcDoc={!sandboxUrl ? html : undefined}
        sandbox="allow-scripts allow-forms"
        referrerPolicy="no-referrer"
        className="block h-full w-full border-0 bg-transparent"
      />
    </div>
  );
}
