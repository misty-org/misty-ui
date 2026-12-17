// Orca components/emulator-pane/session/use-emulator-pane-session.ts uses
// activity-scoped streaming. Hosts without WebCodecs can still pull snapshots.
// MIT © 2026 Lovecast Inc. See NOTICE.
// Per-view canvas ownership follows T3 device/deviceStreamSession.ts.
// MIT © 2026 T3 Tools Inc.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { DeviceHubProps, HubDevice } from "./DeviceHub";
import type { SimulatorContext } from "./SimulatorPane";

type Props = DeviceHubProps & { simulator?: SimulatorContext };

// Leave this delay after the last completed read. This bounds work at two
// captures per second and never stacks reads behind a slow emulator.
const FRAME_DELAY_MS = 500;

export function useSimulatorPreview(props: Props, device: HubDevice) {
  const [running, setRunning] = useState(false);
  const [touching, setTouching] = useState(false);
  const [video, setVideo] = useState<HTMLCanvasElement>();
  const [streaming, setStreaming] = useState(false);
  const cancel = useRef<(() => void) | undefined>(undefined);
  const frozen = useRef(false);
  const latest = useRef(props);
  const active =
    props.simulator?.active !== false && !props.error && !props.unavailable;
  const disconnect = useCallback(() => {
    const stop = cancel.current;
    cancel.current = undefined;
    stop?.();
  }, []);
  useLayoutEffect(() => disconnect, [disconnect]);
  const pause = useCallback(() => {
    disconnect();
    setStreaming(false);
    setRunning(false);
    latest.current.onCancelFrame?.();
  }, [disconnect]);
  useLayoutEffect(() => {
    latest.current = props;
    if (!active && running) pause();
    if (!props.snapshot && !video && touching) {
      frozen.current = false;
      setTouching(false);
    }
  }, [props, active, running, pause, touching, video]);
  useEffect(() => {
    if (!running) return;
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", pause);
    return () => {
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [running, pause]);
  useEffect(() => {
    if (
      !running ||
      streaming ||
      !active ||
      touching ||
      props.pending ||
      props.refreshing
    )
      return;
    const timer = window.setTimeout(() => {
      const { selected, simulator, pending, refreshing, error, onAction } =
        latest.current;
      if (
        document.hidden ||
        error ||
        simulator?.active === false ||
        selected?.key !== device.key
      ) {
        pause();
        return;
      }
      if (!pending && !refreshing) onAction(selected, "live_screenshot");
    }, FRAME_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [
    running,
    streaming,
    active,
    touching,
    pause,
    device.key,
    props.pending,
    props.refreshing,
    props.snapshot,
  ]);
  return {
    running,
    video,
    pause,
    clearVideo: () => {
      if (streaming) pause();
      setVideo(undefined);
    },
    // Freeze the exact frame used for a pointer gesture until release.
    gestureActivity: (started: boolean) => {
      frozen.current = started;
      if (started) latest.current.onCancelFrame?.();
      setTouching(started);
    },
    start: () => {
      if (
        props.pending ||
        props.refreshing ||
        document.hidden ||
        props.simulator?.active === false
      )
        return;
      setRunning(true);
      setVideo(undefined);
      if (!props.onStream || device.physical) {
        props.onAction(device, "live_screenshot");
        return;
      }
      setStreaming(true);
      let canvas: HTMLCanvasElement | undefined;
      const stop = props.onStream(
        (frame) => {
          if (cancel.current !== stop || frozen.current) return;
          const width =
            "displayWidth" in frame ? frame.displayWidth : frame.width;
          const height =
            "displayHeight" in frame ? frame.displayHeight : frame.height;
          const changed =
            canvas && (width !== canvas.width || height !== canvas.height);
          if (changed && device.platform !== "ios")
            throw new Error("Simulator orientation changed.");
          const redraw = !canvas || changed;
          if (!canvas || changed) {
            canvas = document.createElement("canvas");
            canvas.className = "pointer-events-none size-full";
            canvas.width = width;
            canvas.height = height;
          }
          const context = canvas.getContext("2d", { alpha: false });
          if (!context) throw new Error("Video presentation unavailable.");
          context.drawImage(frame, 0, 0);
          if (redraw) setVideo(canvas);
        },
        () => {
          if (cancel.current !== stop) return;
          disconnect();
          setStreaming(false);
          setVideo(undefined);
          const current = latest.current;
          if (
            document.hidden ||
            current.simulator?.active === false ||
            current.selected?.key !== device.key
          ) {
            pause();
            return;
          }
          if (!current.pending && !current.refreshing)
            current.onAction(device, "live_screenshot");
        },
      );
      cancel.current = stop;
    },
  };
}
