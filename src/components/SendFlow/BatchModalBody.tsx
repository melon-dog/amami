import { FormLabel } from "../FormLabel";
import { type EstimatedAccountOperations, totalFee } from "@amami/core";
import { Dialog } from "@amami/components";

import { type PropsWithChildren } from "react";

import { FormPageHeader } from "./FormPageHeader";
import { SignPageFee } from "./SignPageFee";
import { subTitle } from "./SignPageHeader";
import { AddressTile } from "../AddressTile/AddressTile";

export const BatchModalBody = ({
  title,
  operation,
  transactionCount,
  children,
}: PropsWithChildren<{
  title: string;
  operation: EstimatedAccountOperations;
  transactionCount: number;
}>) => (
  <>
    <FormPageHeader subTitle={subTitle(operation.signer)} title={title} />
    <Dialog.Body>
      <FormLabel>From</FormLabel>
      <AddressTile address={operation.signer.address} />
      <div className="my-3 flex items-center justify-between px-1">
        <div className="flex">
          <p className="me-1 text-sm text-gray-450">Transactions:</p>
          <p className="text-sm text-gray-400" data-testid="transaction-length">
            {transactionCount}
          </p>
        </div>
        <SignPageFee fee={totalFee(operation.estimates)} />
      </div>
      {children}
    </Dialog.Body>
  </>
);
