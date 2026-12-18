import { type AccountOperations, estimate } from "@amami/core";
import { type Network } from "@amami/tezos";
import { type Action, type ThunkAction } from "@reduxjs/toolkit";

import { batchesActions } from "../slices/batches";
import { type RootState } from "../store";
import { syncOperationsWithKeyring } from "../keyringSync";

export const estimateAndUpdateBatch =
  (
    operations: AccountOperations,
    network: Network
  ): ThunkAction<Promise<void>, RootState, unknown, Action> =>
    async (dispatch, getState) => {
      if (
        operations.type !== "native_multisig" &&
        !operations.signer.keyring
      ) {
        await estimate(operations, network);
        dispatch(batchesActions.add({ operations, network }));
        return;
      }
      const syncedOperations = await syncOperationsWithKeyring(
        { dispatch: dispatch as any, getState },
        operations,
        network
      );
      // check that the operation can be executed at least on its own
      await estimate(syncedOperations, network);
      dispatch(batchesActions.add({ operations: syncedOperations, network }));
    };
