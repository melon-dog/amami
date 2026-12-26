import {
  AccountTileBase,
  CONTENT_GLOW,
  Separator,
  getButtonClassName,
  gradientFromColor,
} from "../web-ui";
import { PreviewSidebar } from "./PreviewSidebar";
import { PREVIEW_ACCOUNTS } from "./walletPreviewData";

export const LandingWalletPreview = () => (
  <div
    aria-label="Amami wallet interface preview"
    className="
      overflow-hidden rounded-2xl border border-border bg-surface shadow-lg
      select-none
      hover:shadow-xl
      motion-safe:transition-shadow motion-safe:duration-150
    "
    data-testid="wallet-preview"
  >
    <div className="
      grid grid-cols-1
      sm:grid-cols-[196px_1fr]
    ">
      <PreviewSidebar />

      <div className="flex flex-col bg-card px-5 pbe-5" style={{ backgroundImage: CONTENT_GLOW }}>
        <div className="flex items-center justify-between block-18">
          <span className="text-xl font-semibold text-text">Accounts</span>
          <div className="flex items-center gap-2">
            <span
              className={getButtonClassName({
                className: "opacity-90",
                size: "sm",
                variant: "secondary",
              })}
            >
              Buy Tez
            </span>
            <span className={getButtonClassName({ size: "sm", variant: "primary" })}>Send</span>
          </div>
        </div>
        <Separator className="mbe-4" />
        <div className="space-y-2.5">
          {PREVIEW_ACCOUNTS.map(account => (
            <div
              className="rounded-lg border border-solid px-3"
              key={account.label}
              style={{
                background: gradientFromColor(account.color, {
                  left: "-10px",
                  radius: "90px",
                  top: "-10px",
                }),
                borderColor: account.selected
                  ? "var(--color-selected-light)"
                  : "var(--color-border)",
              }}
            >
              <AccountTileBase
                className="mbe-0! border-0! p-0! block-18!"
                icon={account.icon}
                leftElement={
                  <div className="ms-2 min-inline-0">
                    <p className="truncate text-xs font-semibold text-text">{account.label}</p>
                    <p className="font-mono text-[11px] text-text-subtle">{account.address}</p>
                  </div>
                }
                rightElement={
                  <div className="flex shrink-0 flex-col text-end">
                    <p className="font-mono text-xs font-medium text-text">{account.balance}</p>
                    <p className="font-standard text-[11px] text-text-subtle">{account.status}</p>
                  </div>
                }
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);
