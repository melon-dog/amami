import { type ApproveOrExecute, type EstimatedAccountOperations, type MultisigAccount, totalFee } from "@amami/core";
import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { capitalize } from "@amami/utils";

import { type PropsWithChildren } from "react";

import { MultisigDecodedOperations } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigDecodedOperations";
import { AddressTile } from "../../AddressTile/AddressTile";
import { FormLabel } from "../../FormLabel";
import { FormPageHeader } from "../FormPageHeader";
import { SignPageFee } from "../SignPageFee";
import { subTitle } from "../SignPageHeader";

export const MultisigApproveOrExecuteModalBody = ({
  actionType,
  multisig,
  operation,
  operationId,
  rawActions,
  transactionCount,
  title,
  children,
}: PropsWithChildren<{
  actionType: ApproveOrExecute;
  multisig: MultisigAccount;
  operation: EstimatedAccountOperations;
  operationId: string;
  rawActions: string;
  transactionCount: number;
  title: string;
}>) => {
  const network = useSelectedNetwork();

  return (
    <>
      <FormPageHeader subTitle={subTitle(operation.signer)} title={title} />
      <Dialog.Body>
        <FormLabel>Multisig</FormLabel>
        <AddressTile address={multisig.address} />

        <div className="my-3 flex flex-col gap-2 px-1">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-450">Action</p>
            <p className="text-sm text-gray-400" data-testid="action">
              {capitalize(actionType)}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-450">Operation ID</p>
            <p className="text-sm text-gray-400" data-testid="operation-id">
              {operationId}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-450">Network</p>
            <p className="text-sm text-gray-400" data-testid="network">
              {capitalize(network.name)}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-450">Transactions</p>
            <p className="text-sm text-gray-400" data-testid="transaction-length">
              {transactionCount}
            </p>
          </div>
          <div className="flex justify-end">
            <SignPageFee fee={totalFee(operation.estimates)} />
          </div>
        </div>

        <FormLabel className="mbs-6">Signer</FormLabel>
        <AddressTile address={operation.signer.address} />

        <FormLabel className="mbs-6">Proposed operations</FormLabel>
        <div className="overflow-y-auto pe-1 max-block-[50vh]">
          <MultisigDecodedOperations rawMichelson={rawActions} sender={multisig} />
        </div>

        {children}
      </Dialog.Body>
    </>
  );
};
