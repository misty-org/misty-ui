import { ChevronLeft } from "lucide-react";
import * as React from "react";

import { IconButton, type IconButtonProps } from "./IconButton";

export type BackButtonProps = Omit<IconButtonProps, "label" | "children"> & { label?: string };

/** Going back to the previous page or step: a bare left chevron with no word, named "Back" in its tooltip. */
const BackButton = React.forwardRef<HTMLButtonElement, BackButtonProps>(({ label = "Back", ...props }, ref) => (
  <IconButton ref={ref} label={label} {...props}>
    <ChevronLeft />
  </IconButton>
));
BackButton.displayName = "BackButton";

export { BackButton };
