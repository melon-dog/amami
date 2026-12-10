import { type Account } from "@amami/core";
import { cn } from "@amami/components";
import { memo } from "react";

import {
  KeyIcon,
  LedgerIcon,
} from "../../assets/icons";
import { type AddressTileIconSize } from "../AddressTile/AddressTileIconSize";
import { Identicon } from "../Identicon";

const TILE_SIZES = {
  sm: {
    tile: "size-7.5",
    glyph: "size-5",
  },
  lg: {
    tile: "size-12",
    glyph: "size-7",
  },
  xl: {
    tile: "size-18",
    glyph: "size-9",
  },
} as const;

const TILE_CLASSES = "grid shrink-0 place-items-center rounded-sm bg-gray-500";

const SIZES = {
  xl: {
    mnemonic: {
      identiconSize: 72,
    },
    secret_key: {
      identiconSize: 72,
    },
  },
  lg: {
    mnemonic: {
      identiconSize: 48,
    },
    secret_key: {
      identiconSize: 48,
    },
  },
  sm: {
    mnemonic: {
      identiconSize: 30,
    },
    secret_key: {
      identiconSize: 30,
    },
  },
} as const;

/**
 * Displays an icon for an account based on its type.
 *
 * @param account - The account to display the icon for.
 * @param size - The size of the icon.
 */
export const AccountTileIcon = memo(
  ({
    account,
    size,
    stretch = false,
  }: {
    account: Account;
    size: AddressTileIconSize | "xl";
    stretch?: boolean;
  }) => {
    const sizeObj = SIZES[size];
    const tileSize = TILE_SIZES[size];

    switch (account.type) {
      case "secret_key":
        return (
          <Identicon
            address={account.address}
            identiconSize={sizeObj.secret_key.identiconSize}
            stretch={stretch}
          />
        );
      case "mnemonic":
        return (
          <Identicon
            address={account.address}
            identiconSize={sizeObj.mnemonic.identiconSize}
            stretch={stretch}
          />
        );
      case "ledger":
        return (
          <div
            className={cn(
              stretch ? "absolute inset-0 block-full inline-full" : tileSize.tile,
              TILE_CLASSES
            )}
          >
            <LedgerIcon className={tileSize.glyph} />
          </div>
        );
      case "multisig":
        return (
          <div
            className={cn(
              stretch ? "absolute inset-0 block-full inline-full" : tileSize.tile,
              TILE_CLASSES
            )}
          >
            <KeyIcon className={cn(tileSize.glyph, "stroke-gray-400")} />
          </div>
        );

    }
  }
);
