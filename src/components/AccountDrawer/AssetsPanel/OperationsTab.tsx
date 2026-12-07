import { type Account } from "@amami/core";
import { useGetOperations } from "@amami/data-polling";
import { useMemo } from "react";

import { OperationListDisplay } from "./OperationListDisplay";
import { OperationListSkeleton, OperationTileContext } from "../../OperationTile";

export const OperationsTab = ({ account }: { account: Account }) => {
  const { operations, isFirstLoad } = useGetOperations([account]);
  const contextValue = useMemo(
    () => ({ mode: "drawer" as const, selectedAddress: account.address }),
    [account.address]
  );

  return (
    <OperationTileContext.Provider value={contextValue}>
      {isFirstLoad ? (
        <OperationListSkeleton count={3} mode="drawer" />
      ) : (
        <OperationListDisplay operations={operations} owner={account.address.pkh} />
      )}
    </OperationTileContext.Provider>
  );
};
