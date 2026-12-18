import {
  BeaconMessageType,
  type OperationRequestOutput,
  type OperationResponseInput,
} from "@tezos-x/octez.connect-wallet";
import { useDynamicModalActions } from "@amami/components";
import { type EstimatedAccountOperations, executeOperations, totalFee } from "@amami/core";
import {
  useAsyncActionHandler,
  useFindNetwork,
  useSelectedNetwork,
} from "@amami/state";
import { useEstimateAccountOperations } from "../../../hooks/useEstimateAccountOperations";
import { type TezosToolkit } from "@taquito/taquito";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { beaconNetworkName } from "../../../utils/beacon/beacon-network";
import { BeaconResultStep } from "./BeaconResultStep";

export const useSignWithBeacon = (
  operation: EstimatedAccountOperations,
  message: OperationRequestOutput
) => {
  const { isLoading: isSigning, handleAsyncAction } = useAsyncActionHandler();
  const { openWith } = useDynamicModalActions();
  const estimateWithKeyring = useEstimateAccountOperations();
  const [operationState, setOperationState] = useState(operation);
  const [selectedKeyName, setSelectedKeyName] = useState("default");
  const [isReestimating, setIsReestimating] = useState(false);
  const [estimationFailed, setEstimationFailed] = useState(false);
  const estimateRequestId = useRef(0);
  const findNetwork = useFindNetwork();
  const selectedNetwork = useSelectedNetwork();
  const network =
    operation.network ?? findNetwork(beaconNetworkName(message.network)) ?? selectedNetwork;

  const form = useForm({ defaultValues: { executeParams: operation.estimates } });
  const executeParams = useWatch({ control: form.control, name: "executeParams" });

  const onSign = async (tezosToolkit: TezosToolkit) =>
    handleAsyncAction(
      async () => {
        const { opHash } = await executeOperations(
          {
            ...operationState,
            estimates: form.getValues("executeParams"),
          },
          tezosToolkit
        );

        const response: OperationResponseInput = {
          type: BeaconMessageType.OperationResponse,
          id: message.id,
          transactionHash: opHash,
        };

        return openWith(
          <BeaconResultStep
            appName={message.appMetadata.name || "the dApp"}
            hash={opHash}
            network={network}
            response={response}
          />
        );
      },
      (error: { message: any }) => ({
        description: `Failed to submit operation: ${error.message}`,
      })
    );

  const onSigningKeyChange = (keyName: string) => {
    if (operationState.type === "native_multisig") {
      return;
    }
    const signer = operationState.signer;
    const selected = signer.keyring?.keys.find(key => key.name === keyName);
    if (!selected) {
      return;
    }
    const requestId = ++estimateRequestId.current;
    setSelectedKeyName(keyName);
    setIsReestimating(true);
    void estimateWithKeyring(
      { ...operationState, signer },
      network,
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

  return {
    fee: totalFee(executeParams, operation.revealEstimate),
    isSigning,
    onSign,
    network,
    form,
    selectedKeyName,
    onSigningKeyChange,
    isReestimating,
    estimationFailed,
  };
};
