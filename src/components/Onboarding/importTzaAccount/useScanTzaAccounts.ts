import { useAppSelector, useSelectedNetwork } from "@amami/state";
import {
  getRpcAccountStates,
  getRpcChainId,
  getRpcKeyringState,
  publicKeyScheme,
} from "@amami/tezos";
import { useCallback } from "react";

import { deriveTzaMaterial } from "../../StatefulAccounts/deriveTzaMaterial";
import { type ImportedTzaAccount } from "../OnboardingStep";

/** SLIP-28 account indices scanned when importing a seed phrase. */
export const TZA_IMPORT_SCAN = 10;

export type ScannedTzaAccount = Omit<ImportedTzaAccount, "label">;

/**
 * Scans the first SLIP-28 account indices of a seed and returns the tza
 * accounts that exist on-chain: initialized ones (with their keyring) and
 * funded counterfactual ones. Addresses without keyring or funds are skipped.
 */
export const useScanTzaAccounts = () => {
  const network = useSelectedNetwork();
  const items = useAppSelector(state => state.accounts.items);

  return useCallback(
    async ({
      mnemonic,
      onProgress,
    }: {
      mnemonic: string;
      onProgress?: (scanned: number) => void;
    }): Promise<ScannedTzaAccount[]> => {
      const found: ScannedTzaAccount[] = [];
      let chainId: string | undefined;
      for (let accountIndex = 0; accountIndex < TZA_IMPORT_SCAN; accountIndex++) {
        const material = deriveTzaMaterial({ mnemonic, accountIndex });
        if (!items.some(item => item.address.pkh === material.address)) {
          const rpcState = await getRpcKeyringState(
            network.rpcUrl,
            material.address
          ).catch(() => undefined);
          if (rpcState?.keys && rpcState.authenticatorHash) {
            chainId ??= await getRpcChainId(network.rpcUrl);
            found.push({
              ...material,
              pending: false,
              authenticatorHash: rpcState.authenticatorHash,
              chainId,
              keyring: {
                keys: rpcState.keys.map(({ name, publicKey }) => ({
                  name,
                  publicKey,
                  scheme: publicKeyScheme(publicKey),
                })),
              },
            });
          } else {
            const [state] = await getRpcAccountStates(
              [material.address],
              network
            ).catch(() => []);
            // The RPC returns one entry per requested address, even unfunded.
            if (state.balance > 0) {
              found.push({ ...material, pending: true });
            }
          }
        }
        onProgress?.(accountIndex + 1);
      }

      return found;
    },
    [items, network]
  );
};
