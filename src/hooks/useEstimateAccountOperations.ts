import {
  type AccountOperations,
  type EstimateOptions,
  estimate,
} from "@amami/core";
import {
  type SyncableOperations,
  replaceSyncedAccounts,
  useSyncAccountKeyring,
} from "@amami/state";
import { type Network } from "@amami/tezos";
import { useCallback } from "react";

export const useEstimateAccountOperations = () => {
  const syncAccountKeyring = useSyncAccountKeyring();

  return useCallback(
    <T extends SyncableOperations>(
      operations: T,
      network: Network,
      options?: EstimateOptions
    ): ReturnType<typeof estimate> => {
      const runEstimate = (ops: AccountOperations) =>
        options
          ? estimate(ops, network, options)
          : estimate(ops, network);
      if (operations.type !== "native_multisig" && !operations.signer.keyring) {
        return runEstimate(operations as AccountOperations);
      }
      if (operations.type === "native_multisig") {
        return runEstimate(operations as AccountOperations);
      }
      return syncAccountKeyring(operations.signer, network).then(synced => {
        const syncedOperations =
          operations.type === "proposal"
            ? { ...operations, signer: synced.account }
            : {
                ...operations,
                sender: replaceSyncedAccounts(
                  operations.sender,
                  synced.account
                ),
                signer: synced.account,
              };
        return runEstimate(syncedOperations as AccountOperations);
      });
    },
    [syncAccountKeyring]
  );
};
