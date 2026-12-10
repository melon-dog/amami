import { FormLabel } from "../FormLabel";
import { type EstimatedAccountOperations, type Operation, totalFee } from "@amami/core";
import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { type PropsWithChildren } from "react";

import { capitalize } from "@amami/utils";

import { BatchOperationList } from "../OperationDetails/BatchOperationList";
import { FormPageHeader } from "./FormPageHeader";
import { SignPageFee } from "./SignPageFee";
import { subTitle } from "./SignPageHeader";
import { AddressTile } from "../AddressTile/AddressTile";

export const BatchModalBody = ({
  title,
  operation,
  transactionCount,
  displayOperations,
  children,
}: PropsWithChildren<{
  title: string;
  operation: EstimatedAccountOperations;
  transactionCount: number;
  displayOperations?: Operation[];
}>) => {
  const selectedNetwork = useSelectedNetwork();
  const network = operation.network ?? selectedNetwork;

  return (
    <>
      <FormPageHeader subTitle={subTitle(operation.signer)} title={title} />
      <Dialog.Body>
        <FormLabel>From</FormLabel>
        <AddressTile address={operation.sender.address} />

        {operation.type === "proposal" && (
          <>
            <FormLabel className="mbs-6">Signer</FormLabel>
            <AddressTile address={operation.signer.address} />
          </>
        )}

        <div className="my-3 flex flex-col gap-2 px-1">
          <div className="flex items-center justify-between">
            <div className="flex">
              <p className="me-1 text-sm text-gray-450">Network:</p>
              <p className="text-sm text-gray-400" data-testid="network">
                {capitalize(network.name)}
              </p>
            </div>
            <SignPageFee fee={totalFee(operation.estimates, operation.revealEstimate)} />
          </div>
          <div className="flex">
            <p className="me-1 text-sm text-gray-450">Transactions:</p>
            <p className="text-sm text-gray-400" data-testid="transaction-length">
              {transactionCount}
            </p>
          </div>
        </div>

        {displayOperations?.length ? (
          <BatchOperationList operations={displayOperations} />
        ) : null}

        {children}
      </Dialog.Body>
    </>
  );
};
