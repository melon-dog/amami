import { type Account } from "@amami/core";

import { accountIconGradient } from "../AccountTile/AccountTile";

/**
 * Background for the account drawer panel.
 *
 * It is painted by the drawer body, not by the account card: that way the
 * container itself clips it against the top padding and the scrollbar gutter.
 * The offsets compensate the body's 30px start padding and the 2px where the
 * card used to start below the panel top.
 */
export const accountDrawerBackground = (account: Account) =>
  accountIconGradient({
    account,
    radius: "350px",
    opacity: "35",
    mainBackgroundColor: "transparent",
    left: "330px",
    top: "-123px",
  });
