import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const roles = ["micro", "caption", "meta", "control", "body", "page", "title", "display"];
const merge = extendTailwindMerge({ extend: { theme: { text: roles } } });

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
