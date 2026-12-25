import { type Account } from "@amami/core";

import { type ReactNode, forwardRef } from "react";

import { AccountIdentity } from "../AccountIdentity";
import { Identicon } from "../Identicon";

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
      relative mbe-4 animate-content-in overflow-hidden rounded-lg
      ${isTransparent ? "bg-transparent" : "bg-card/90 shadow-xs"}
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
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-s-0 inset-bs-0 z-0
            overflow-hidden block-32 inline-32
          "
          style={{
            filter: "blur(20px)",
            maskImage: "radial-gradient(circle at 0% 0%, black 0%, transparent 70%)",
            opacity: 0.4,
          }}
        >
          <Identicon address={account.address} identiconSize={96} stretch />
        </div>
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