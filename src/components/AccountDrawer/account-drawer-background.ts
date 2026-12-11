import { type Account } from "@amami/core";

import { accountIconGradient } from "../AccountTile/AccountTile";

/**
 * Subtle account-colored wash behind the drawer, clipped by its body.
 */
export const accountDrawerBackground = (account: Account) =>
  accountIconGradient({
    account,
    type: "linear",
    opacity: "30",
    mainBackgroundColor: "transparent",
    end: "300px",
  });
