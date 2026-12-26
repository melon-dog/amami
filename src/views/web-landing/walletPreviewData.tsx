import { type ReactNode } from "react";

import { AccountsIcon } from "../../assets/icons/Accounts";
import { BatchIcon } from "../../assets/icons/Batch";
import { CoinIcon } from "../../assets/icons/Coin";
import { DiamondIcon } from "../../assets/icons/Diamond";
import { KeyIcon } from "../../assets/icons/Key";
import { LedgerIcon } from "../../assets/icons/Ledger";
import { RefreshClockIcon } from "../../assets/icons/RefreshClock";
import { ReactIdenticon, hashString } from "../web-ui";

export const MAIN_ACCOUNT_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

export const PREVIEW_NAV = [
  { active: true, icon: <AccountsIcon className="block-5 inline-5" />, label: "Accounts" },
  { active: false, icon: <DiamondIcon className="block-5 inline-5" />, label: "NFTs" },
  { active: false, icon: <RefreshClockIcon className="block-5 inline-5" />, label: "Operations" },
  { active: false, icon: <CoinIcon className="block-5 inline-5" />, label: "Tokens" },
  { active: false, icon: <BatchIcon className="block-5 inline-5" />, label: "Batch" },
];

export const PREVIEW_ACCOUNTS: Array<{
  address: string;
  balance: string;
  color: string;
  icon: ReactNode;
  label: string;
  selected?: boolean;
  status: string;
}> = [
    {
      address: "tz1VSU...jcjb",
      balance: "945.126424 ꜩ",
      color: `#${hashString(MAIN_ACCOUNT_PKH).slice(0, 6)}`,
      icon: (
        <ReactIdenticon
          background="white"
          className="block shrink-0 rounded-sm"
          size={40}
          string={MAIN_ACCOUNT_PKH}
        />
      ),
      label: "Main Account",
      selected: true,
      status: "Staked: 400 ꜩ",
    },
    {
      address: "tz1aSk...9Kp2",
      balance: "528.048211 ꜩ",
      color: "var(--color-text-subtle)",
      icon: (
        <div className="
          grid shrink-0 place-items-center rounded-sm bg-surface-raised block-10
          inline-10
        ">
          <LedgerIcon className="block-6 inline-6" />
        </div>
      ),
      label: "Amami Ledger",
      status: "Delegated",
    },
    {
      address: "KT19Nr...W7vK",
      balance: "2,122.766103 ꜩ",
      color: "var(--color-text-subtle)",
      icon: (
        <div className="
          grid shrink-0 place-items-center rounded-sm bg-surface-raised block-10
          inline-10
        ">
          <KeyIcon className="stroke-text-muted block-6 inline-6" />
        </div>
      ),
      label: "Team Multisig",
      status: "2 of 3 threshold",
    },
  ];
