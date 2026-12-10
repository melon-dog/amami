import { type Account } from "@amami/core";

import { accountIconGradient } from "../AccountTile/AccountTile";

/**
 * Subtle account-colored wash behind the drawer, clipped by its body.
 */
export const accountDrawerBackground = (account: Account) =>
  accountIconGradient({
    account,
    radius: "550px",
    opacity: "35",
    mainBackgroundColor: "transparent",
    left: "200px",
    top: "-40px",
  });
