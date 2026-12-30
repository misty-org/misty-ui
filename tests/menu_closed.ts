import { act } from "@testing-library/react";

/** Lets a menu that just closed hand the focus back, which it does a moment later. A menu opened before that closes again. */
export const menuClosed = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
