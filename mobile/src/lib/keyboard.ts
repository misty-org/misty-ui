import { Platform } from "react-native";

/** How scrolling puts the keyboard away. Only iOS lets a finger pull it down. */
export const keyboardDismissMode = Platform.OS === "ios" ? "interactive" : "on-drag";
