import { View } from "react-native";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { useWhenConnectionBack } from "../lib/connection_back";
import { Spinner } from "./Spinner";

/** Stands in for what is still on its way. Once it fails, it says why and offers another try, which it also makes itself once the connection is back. */
export function PaneLoading({ label, problem, onRetry }: { label: string; problem?: string; /** Left out where the page itself says what went wrong. */ onRetry?: () => void }) {
  useWhenConnectionBack(problem ? onRetry : undefined);
  return (
    <View className="flex-1 items-center justify-center gap-4 p-6">
      {problem ? (
        <>
          <Text tone="muted" className="text-center">{problem}</Text>
          {onRetry ? <Button label="Try again" onPress={onRetry} /> : null}
        </>
      ) : (
        <Spinner label={label} size="leading" />
      )}
    </View>
  );
}
