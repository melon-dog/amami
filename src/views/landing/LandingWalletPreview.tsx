import { type ReactNode } from "react";

import { AccountsIcon } from "../../assets/icons/Accounts";
import { BatchIcon } from "../../assets/icons/Batch";
import { CoinIcon } from "../../assets/icons/Coin";
import { DiamondIcon } from "../../assets/icons/Diamond";
import { KeyIcon } from "../../assets/icons/Key";
import { LedgerIcon } from "../../assets/icons/Ledger";
import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { RefreshClockIcon } from "../../assets/icons/RefreshClock";
import {
  AccountTileBase,
  MAINNET_GRADIENT,
  ReactIdenticon,
  Separator,
  gradientFromColor,
  hashString,
} from "../web-ui";

const MAIN_ACCOUNT_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

const PREVIEW_NAV = [
  { active: true, icon: <AccountsIcon className="block-5 inline-5" />, label: "Accounts" },
  { active: false, icon: <DiamondIcon className="block-5 inline-5" />, label: "NFTs" },
  { active: false, icon: <RefreshClockIcon className="block-5 inline-5" />, label: "Operations" },
  { active: false, icon: <CoinIcon className="block-5 inline-5" />, label: "Tokens" },
  { active: false, icon: <BatchIcon className="block-5 inline-5" />, label: "Batch" },
];

const PREVIEW_ACCOUNTS: Array<{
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
    status: "Staked: 400.000000 ꜩ",
  },
  {
    address: "tz1aSk...9Kp2",
    balance: "528.048211 ꜩ",
    color: "var(--color-gray-450)",
    icon: (
      <div className="
        grid shrink-0 place-items-center rounded-sm bg-gray-500 block-10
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
    color: "var(--color-gray-450)",
    icon: (
      <div className="
        grid shrink-0 place-items-center rounded-sm bg-gray-500 block-10
        inline-10
      ">
        <KeyIcon className="stroke-gray-400 block-6 inline-6" />
      </div>
    ),
    label: "Team Multisig",
    status: "2 of 3 threshold",
  },
];

export const LandingWalletPreview = () => (
  <div
    aria-label="Amami wallet interface preview"
    className="
      overflow-hidden rounded-2xl border border-gray-700 bg-black
      shadow-[0px_0px_30px_rgba(0,0,0,0.30)]
    "
    data-testid="wallet-preview"
  >
    <div className="
      grid grid-cols-1
      sm:grid-cols-[184px_1fr]
    ">
      <div className="
        hidden flex-col justify-between bg-gray-900 p-5
        sm:flex
      ">
        <div>
          <div className="flex items-center justify-between">
            <MakiIcon
              aria-hidden="true"
              className="rounded-lg bg-white block-8 inline-8"
              fishColor={MAKI_BRAND_COLOR}
            />
            <span className="
              rounded-md border border-gray-500 px-2.5 py-1 text-xs
              font-semibold
            ">
              mainnet
            </span>
          </div>
          <Separator className="mbs-4 mbe-4" />
          <div className="mbe-5">
            <p className="mbe-1 text-xs text-gray-400">Balance</p>
            <p className="text-sm font-semibold">1,473.174635 ꜩ</p>
            <p className="mbs-0.5 text-xs text-gray-400">$1,296.39</p>
          </div>
          <div className="space-y-1">
            {PREVIEW_NAV.map(item => (
              <div
                className="flex items-center rounded-sm px-2.5 py-2 text-xs"
                key={item.label}
                style={{
                  background: item.active ? "var(--color-gray-600)" : "transparent",
                }}
              >
                {item.icon}
                <span className="ms-2.5">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col px-5 pbe-5" style={{ background: MAINNET_GRADIENT }}>
        <div className="flex items-center justify-between block-15">
          <span className="text-base font-semibold">Accounts</span>
          <div className="flex items-center gap-2">
            <span className="
              inline-flex items-center justify-center rounded-md border
              border-gray-500 px-2.5 text-xs font-semibold block-7
            ">
              Buy Tez
            </span>
            <span className="
              inline-flex items-center justify-center rounded-md bg-blue px-2.5
              text-xs font-semibold text-white block-7
            ">
              Send
            </span>
          </div>
        </div>
        <Separator className="mbe-4" />
        <div className="space-y-2.5">
          {PREVIEW_ACCOUNTS.map(account => (
            <div
              className="rounded-lg border border-solid px-4"
              key={account.label}
              style={{
                background: gradientFromColor(account.color, {
                  left: "-10px",
                  radius: "90px",
                  top: "-10px",
                }),
                borderColor: account.selected
                  ? "var(--color-orange-light)"
                  : "var(--color-gray-900)",
              }}
            >
              <AccountTileBase
                className="mbe-0! border-0! p-0! block-18!"
                icon={account.icon}
                leftElement={
                  <div className="ms-3">
                    <p className="text-sm font-semibold">{account.label}</p>
                    <p className="text-xs text-gray-400">{account.address}</p>
                  </div>
                }
                rightElement={
                  <div className="text-end">
                    <p className="text-sm font-semibold">{account.balance}</p>
                    <p className="text-xs font-bold text-gray-450">{account.status}</p>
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
