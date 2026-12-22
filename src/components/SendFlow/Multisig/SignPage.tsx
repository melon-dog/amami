import {
  type ApproveOrExecute,
  type EstimatedAccountOperations,
  type ImplicitAccount,
  type MultisigAccount,
  executeOperations,
} from "@amami/core";
import { Dialog, useDynamicModalActions } from "@amami/components";
import { useAsyncActionHandler } from "@amami/state";
import { useEstimateAccountOperations } from "../../../hooks/useEstimateAccountOperations";

import { type TezosToolkit } from "@taquito/taquito";
import { CustomError, capitalize } from "@amami/utils";
import { useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { SigningKeyField } from "../SigningKeyField";
import { MultisigApproveOrExecuteModalBody } from "./MultisigApproveOrExecuteModalBody";
import { SignButton } from "../SignButton";
import { SuccessStep } from "../SuccessStep";

export const SignPage = ({
  signer,
  operation,
  actionType,
  multisig,
  operationId,
  rawActions,
  transactionCount,
}: {
  operation: EstimatedAccountOperations;
  actionType: ApproveOrExecute;
  signer: ImplicitAccount; // A single approve/execute `ContractCall` operation could contain multiple transactions
  // so we need to pass the transaction count by decoding the proposed multisig action separately
  transactionCount: number;
  multisig: MultisigAccount;
  operationId: string;
  rawActions: string;
}) => {
  const { handleAsyncAction } = useAsyncActionHandler();
  const { openWith } = useDynamicModalActions();
  const estimateWithKeyring = useEstimateAccountOperations();
  const [operationState, setOperationState] = useState(operation);
  const [selectedKeyName, setSelectedKeyName] = useState("default");
  const [isReestimating, setIsReestimating] = useState(false);
  const [estimationFailed, setEstimationFailed] = useState(false);
  const estimateRequestId = useRef(0);
  const form = useForm({ defaultValues: { executeParams: operation.estimates } });
  const executeParams = useWatch({ control: form.control, name: "executeParams" });

  const estimatedOperations = {
    ...operationState,
    estimates: executeParams,
  };

  const onSigningKeyChange = (keyName: string) => {
    if (operationState.type === "native_multisig") {
      return;
    }
    const signerAccount = operationState.signer;
    const selected = signerAccount.keyring?.keys.find(key => key.name === keyName);
    if (!selected) {
      return;
    }
    const requestId = ++estimateRequestId.current;
    setSelectedKeyName(keyName);
    setIsReestimating(true);
    void estimateWithKeyring(
      { ...operationState, signer: signerAccount },
      operation.network!,
      { signingKey: { keyName, scheme: selected.scheme } }
    )
      .then(newOperations => {
        if (requestId !== estimateRequestId.current) {
          return;
        }
        setOperationState(newOperations);
        form.setValue("executeParams", newOperations.estimates);
        setEstimationFailed(false);
      })
      .catch(() => {
        if (requestId === estimateRequestId.current) {
          setEstimationFailed(true);
        }
      })
      .finally(() => {
        if (requestId === estimateRequestId.current) {
          setIsReestimating(false);
        }
      });
  };

  const approveOrExecute = (tezosToolkit: TezosToolkit) =>
    handleAsyncAction(
      async () => {
        if (!operation.network) {
          throw new CustomError("Missing network details for this estimate.");
        }

        const { opHash } = await executeOperations(estimatedOperations, tezosToolkit);

        return openWith(<SuccessStep hash={opHash} network={operation.network} />);
      },
      { title: `Failed ${actionType}` }
    );

  const title = `${capitalize(actionType)} transaction`;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-2rem)]">
          <form className="flex flex-1 flex-col min-block-0">
            <MultisigApproveOrExecuteModalBody
              actionType={actionType}
              multisig={multisig}
              operation={estimatedOperations}
              operationId={operationId}
              rawActions={rawActions}
              title={title}
              transactionCount={transactionCount}
            >
              <AdvancedSettingsAccordion>
                <SigningKeyField
                  onSigningKeyChange={onSigningKeyChange}
                  selectedKeyName={selectedKeyName}
                  signer={signer}
                />
              </AdvancedSettingsAccordion>
            </MultisigApproveOrExecuteModalBody>

            <Dialog.Footer className="shrink-0">
              <SignButton
                hideSigningKeySelector
                isDisabled={estimationFailed}
                isReestimating={isReestimating}
                network={operation.network}
                onSigningKeyChange={onSigningKeyChange}
                signingKeyName={selectedKeyName}
                onSubmit={approveOrExecute}
                signer={signer}
                text={title}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
