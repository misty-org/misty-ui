import { View } from "react-native";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { Spinner } from "./Spinner";

/** Stands in for what is still on its way. Once it fails, it says why and offers another try. */
export function PaneLoading({ label, problem, onRetry }: { label: string; problem?: string; onRetry: () => void }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 p-6">
      {problem ? (
        <>
          <Text tone="muted" className="text-center">{problem}</Text>
          <Button label="Try again" onPress={onRetry} />
        </>
      ) : (
        <Spinner label={label} size="leading" />
      )}
    </View>
  );
}
