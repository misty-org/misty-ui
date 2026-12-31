import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { QrCode } from "./QrCode";

afterEach(cleanup);

it("draws the code as one named picture on its plate", () => {
  render(<QrCode value="otpauth://totp/Misty:ana?secret=JBSWY3DPEHPK3PXP" label="Scan with your authenticator app" />);
  const picture = screen.getByRole("img", { name: "Scan with your authenticator app" });
  const size = Number(picture.getAttribute("viewBox")?.split(" ")[2]);
  expect(size).toBeGreaterThanOrEqual(29);
  expect((size - 8 - 17) % 4).toBe(0);
  expect(picture.querySelector("path")?.getAttribute("d")).toMatch(/^M4 4h1v1h-1z/);
  expect(picture.closest("[data-slot='qr-code']")).not.toBeNull();
});
