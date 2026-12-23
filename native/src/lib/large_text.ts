import { useWindowDimensions } from "react-native";

/** Whether iOS is set to one of its accessibility text sizes, where things side by side no longer fit and go under each other. */
export const useLargeText = () => useWindowDimensions().fontScale > 1.5;
