import { WalletClient as WalletClientClass } from "@tezos-x/octez.connect-wallet";

export const WalletClient =
  typeof window === "undefined" || typeof window.localStorage === "undefined" // cucumber or react-native, stub it
    ? ({} as any as WalletClientClass)
    : new WalletClientClass({
      // production
      name: "Amami",
      iconUrl: "https://amami.jtez.xyz/favicon.svg",
      appUrl: "https://amami.jtez.xyz/",
    });
