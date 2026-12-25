import { type Account } from "@amami/core";

import { type ReactNode, forwardRef } from "react";

import { BlurredIdenticon } from "../BlurredIdenticon";
import { AccountIdentity } from "../AccountIdentity";

export type AccountGradientCardProps = {
  account: Account;
  children: ReactNode;
  className?: string;
  dataTestId?: string;
  footer?: ReactNode;
  footerTestId?: string;
  headerRight?: ReactNode;
  headerTestId?: string;
  showHeader?: boolean;
  transparent?: boolean;
  variant?: "surface" | "transparent";
};

/**
 * Shared card shell for account-scoped lists (Rewards, Tokens, Batch, ...).
 *
 * Replaces the old `accountIconGradient` color wash with the real avatar
 * (blurred + masked) so the header matches the `AccountTile` visual language.
 */
export const AccountGradientCard = forwardRef<HTMLDivElement, AccountGradientCardProps>(
  (
    {
      account,
      children,
      className,
      dataTestId,
      footer,
      footerTestId,
      headerRight,
      headerTestId,
      showHeader = true,
      transparent = false,
      variant,
    },
    ref
  ) => {
    const isTransparent = transparent || variant === "transparent";
    return (
  <div
    className={`
      relative mbe-4 shrink-0 animate-content-in overflow-hidden rounded-lg
      ${isTransparent ? "bg-transparent" : "bg-card shadow-xs"}
      ${className ?? ""}
    `}
    data-testid={dataTestId}
    ref={ref}
  >
    {showHeader && (
      <div
        className="relative flex items-center overflow-hidden rounded-t-lg p-4"
        data-testid={headerTestId}
      >
        <BlurredIdenticon address={account.address} />
        <div className="relative z-10 flex items-center inline-full">
          <AccountIdentity account={account}>{headerRight}</AccountIdentity>
        </div>
      </div>
    )}
    <div className="relative z-10">{children}</div>
    {footer && (
      <div
        className="relative z-10 rounded-b-lg bg-surface/40 p-4"
        data-testid={footerTestId}
      >
        {footer}
      </div>
    )}
  </div>
  );
  }
);