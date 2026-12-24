import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const LedgerIcon = (props: IconProps) => (
  <IconBase
    data-testid="ledger-icon"
    fill="var(--color-text-muted)"
    strokeWidth="0"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M11.65 7.3H12.4V8.75H9.5V4.4H10.95L8.75 1.45L6.55 4.4H8V10.2H5.1V8.55C5.54 8.3 5.83 7.83 5.83 7.3C5.83 6.5 5.18 5.85 4.38 5.85C3.58 5.85 2.92 6.5 2.92 7.3C2.92 7.83 3.21 8.3 3.65 8.55V10.2C3.65 11 4.3 11.65 5.1 11.65H8V13.33C7.56 13.58 7.29 14.05 7.29 14.58C7.29 15.39 7.94 16.04 8.75 16.04C9.56 16.04 10.21 15.39 10.21 14.58C10.21 14.05 9.92 13.58 9.5 13.33V10.2H12.4C13.2 10.2 13.85 9.55 13.85 8.75V7.3H14.58V4.4H11.65V7.3Z" />
  </IconBase>
);
