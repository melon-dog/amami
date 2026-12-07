import { type Account } from "@amami/core";
import { cn } from "@amami/components";
import { memo } from "react";

import {
  EmailIcon,
  FacebookIcon,
  GoogleIcon,
  KeyIcon,
  LedgerIcon,
  RedditIcon,
  TwitterIcon,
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
} as const;

const TILE_CLASSES = "grid shrink-0 place-items-center rounded-sm bg-gray-500";

const SIZES = {
  lg: {
    defaults: {
      width: "48px",
      height: "48px",
      borderRadius: "4px",
    },
    mnemonic: {
      identiconSize: 48,
    },
    secret_key: {
      identiconSize: 48,
    },
    social: {
      google: {
        paddingX: "10.28px",
        paddingY: "10px",
      },
      facebook: {
        padding: "9px",
      },
      twitter: {
        paddingX: "12.78px",
        paddingY: "13.5px",
      },
      reddit: {
        padding: "10px",
      },
      email: {
        padding: "10px",
      },
    },
  },
  sm: {
    defaults: {
      width: "30px",
      height: "30px",
      borderRadius: "4px",
    },
    mnemonic: {
      identiconSize: 30,
    },
    secret_key: {
      identiconSize: 30,
    },
    social: {
      google: {
        paddingX: "6.425px",
        paddingY: "6.25px",
      },
      facebook: {
        padding: "6px",
      },
      twitter: {
        paddingX: "7.5px",
        paddingY: "8px",
      },
      reddit: {
        padding: "6px",
      },
      email: {
        padding: "6px",
      },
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
  ({ account, size }: { account: Account; size: AddressTileIconSize }) => {
    const sizeObj = SIZES[size];
    const defaults = sizeObj.defaults;
    const tileSize = TILE_SIZES[size];

    switch (account.type) {
      case "secret_key":
        return (
          <Identicon address={account.address} identiconSize={sizeObj.secret_key.identiconSize} />
        );
      case "mnemonic":
        return <Identicon address={account.address} identiconSize={sizeObj.mnemonic.identiconSize} />;
      case "ledger":
        return (
          <div className={cn(tileSize.tile, TILE_CLASSES)}>
            <LedgerIcon className={tileSize.glyph} />
          </div>
        );
      case "multisig":
        return (
          <div className={cn(tileSize.tile, TILE_CLASSES)}>
            <KeyIcon className={cn(tileSize.glyph, "stroke-gray-400")} />
          </div>
        );

      case "social": {
        switch (account.idp) {
          case "google":
            return <GoogleIcon {...defaults} {...sizeObj.social.google} className="
              bg-white
            " />;

          case "facebook":
            return <FacebookIcon {...defaults} {...sizeObj.social.facebook} className="
              bg-white
            " />;

          case "twitter":
            return <TwitterIcon {...defaults} {...sizeObj.social.twitter} className="
              bg-white
            " />;

          case "reddit":
            return <RedditIcon {...defaults} {...sizeObj.social.reddit} className="
              bg-white
            " />;

          case "email":
            return (
              <EmailIcon {...defaults} {...sizeObj.social.email} className="
                bg-white text-black
              " />
            );

          case "apple":
            throw new Error("Apple auth is not supported yet");
        }
      }
    }
  }
);
