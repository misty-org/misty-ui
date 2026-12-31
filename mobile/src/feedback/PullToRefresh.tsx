import * as Haptics from "expo-haptics";
import { RotateCw } from "lucide-react-native";
import { useRef, useState, type ReactNode } from "react";
import { View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Icon } from "../icons/Icon";
import { hidden } from "../lib/hidden";
import { Spinner } from "./Spinner";

/** How far a list is pulled down before letting go reads it again. */
const far = 67.5;

type Scrolled = NativeSyntheticEvent<NativeScrollEvent>;

/**
 * Reads a list again when it is pulled down and let go. Spread `scroll` on the list and put `mark`
 * first in its header. `busy` is only for a read that was asked for by pulling.
 */
export function usePullToRefresh({ busy, onRefresh }: { busy: boolean; onRefresh: () => void }): {
  scroll: { onScroll: (event: Scrolled) => void; onScrollBeginDrag: () => void; onScrollEndDrag: () => void; scrollEventThrottle: number };
  mark: ReactNode;
} {
  const held = useRef(false);
  const [ready, setReady] = useState(false);
  return {
    scroll: {
      scrollEventThrottle: 16,
      onScrollBeginDrag: () => {
        held.current = true;
      },
      onScroll: ({ nativeEvent }) => {
        if (!held.current || busy) return;
        const next = nativeEvent.contentOffset.y < -far;
        if (next === ready) return;
        if (next) void Haptics.selectionAsync();
        setReady(next);
      },
      onScrollEndDrag: () => {
        held.current = false;
        if (!ready) return;
        setReady(false);
        onRefresh();
      },
    },
    mark: busy ? (
      <View className="h-11 items-center justify-center">
        <Spinner label="Reading again" />
      </View>
    ) : (
      <View {...hidden()} pointerEvents="none" className="absolute inset-x-0 -top-11 h-11 items-center justify-center">
        <Icon icon={RotateCw} color={ready ? "cream-bright" : "cream-muted"} />
      </View>
    ),
  };
}
