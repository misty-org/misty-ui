import { QrCode } from "../../../desktop/src";

export const meta = {
  name: "QrCode",
  file: "display/QrCode.tsx",
  about: "",
  wide: false,
  order: 21,
};

export default function Example() {
  return (
    <QrCode
      value="otpauth://totp/Misty:ana?secret=JBSWY3DPEHPK3PXP&issuer=Misty&period=30&digits=6&algorithm=SHA1"
      label="Scan with your authenticator app"
    />
  );
}
