import { type AccountOperations, estimate } from "@amami/core";
import { type Network } from "@amami/tezos";
import { type Action, type ThunkAction } from "@reduxjs/toolkit";

import { batchesActions } from "../slices/batches";
import { type RootState } from "../store";

export const estimateAndUpdateBatch =
  (
    operations: AccountOperations,
    network: Network
  ): ThunkAction<Promise<void>, RootState, unknown, Action> =>
    async dispatch => {
      // check that the operation can be executed at least on its own
      await estimate(operations, network);
      dispatch(batchesActions.add({ operations, network }));
    };
