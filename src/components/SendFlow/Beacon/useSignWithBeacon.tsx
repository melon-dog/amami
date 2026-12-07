import {
  BeaconMessageType,
  type OperationRequestOutput,
  type OperationResponseInput,
} from "@tezos-x/octez.connect-wallet";
import { useDynamicModalActions } from "@amami/components";
import { type EstimatedAccountOperations, executeOperations, totalFee } from "@amami/core";
import { WalletClient, useAsyncActionHandler, useFindNetwork } from "@amami/state";
import { type TezosToolkit } from "@taquito/taquito";
import { useForm, useWatch } from "react-hook-form";

import { beaconNetworkName } from "../../../utils/beacon/beacon-network";
import { SuccessStep } from "../SuccessStep";

export const useSignWithBeacon = (
  operation: EstimatedAccountOperations,
  message: OperationRequestOutput
) => {
  const { isLoading: isSigning, handleAsyncAction } = useAsyncActionHandler();
  const { openWith } = useDynamicModalActions();
  const findNetwork = useFindNetwork();

  const form = useForm({ defaultValues: { executeParams: operation.estimates } });
  const executeParams = useWatch({ control: form.control, name: "executeParams" });

  const onSign = async (tezosToolkit: TezosToolkit) =>
    handleAsyncAction(
      async () => {
        const { opHash } = await executeOperations(
          { ...operation, estimates: form.getValues("executeParams") },
          tezosToolkit
        );

        const response: OperationResponseInput = {
          type: BeaconMessageType.OperationResponse,
          id: message.id,
          transactionHash: opHash,
        };
        await WalletClient.respond(response);

        return openWith(<SuccessStep hash={opHash} />);
      },
      (error: { message: any }) => ({
        description: `Failed to confirm Beacon operation: ${error.message}`,
      })
    );

  return {
    fee: totalFee(executeParams),
    isSigning,
    onSign,
    network: findNetwork(beaconNetworkName(message.network)),
    form,
  };
};
