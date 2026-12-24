import { useWindowDimensions } from "react-native";

/** Whether the phone is set to text so large that things side by side no longer fit, so they go under each other. */
export const useLargeText = () => useWindowDimensions().fontScale >= 1.3;
