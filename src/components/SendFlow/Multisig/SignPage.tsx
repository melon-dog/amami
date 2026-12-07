import { Dialog, useDynamicModalActions } from "@amami/components";
import {
  type ApproveOrExecute,
  type EstimatedAccountOperations,
  type ImplicitAccount,
  executeOperations,
} from "@amami/core";
import { useAsyncActionHandler } from "@amami/state";

import { type TezosToolkit } from "@taquito/taquito";
import { capitalize } from "@amami/utils";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { BatchModalBody } from "../BatchModalBody";
import { SignButton } from "../SignButton";
import { SuccessStep } from "../SuccessStep";

export const SignPage = ({
  signer,
  operation,
  actionType,
  transactionCount,
}: {
  operation: EstimatedAccountOperations;
  actionType: ApproveOrExecute;
  signer: ImplicitAccount; // A single approve/execute `ContractCall` operation could contain multiple transactions
  // so we need to pass the transaction count by decoding the proposed multisig action separately
  transactionCount: number;
}) => {
  const { handleAsyncAction } = useAsyncActionHandler();
  const { openWith } = useDynamicModalActions();
  const form = useForm({ defaultValues: { executeParams: operation.estimates } });
  const executeParams = useWatch({ control: form.control, name: "executeParams" });

  const estimatedOperations = {
    ...operation,
    estimates: executeParams,
  };

  const approveOrExecute = (tezosToolkit: TezosToolkit) =>
    handleAsyncAction(
      async () => {
        const { opHash } = await executeOperations(estimatedOperations, tezosToolkit);

        return openWith(<SuccessStep hash={opHash} />);
      },
      { title: `Failed ${actionType}` }
    );

  const title = `${capitalize(actionType)} transaction`;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <BatchModalBody
              operation={estimatedOperations}
              title={title}
              transactionCount={transactionCount}
            >
              <AdvancedSettingsAccordion />
            </BatchModalBody>

            <Dialog.Footer>
              <SignButton onSubmit={approveOrExecute} signer={signer} text={title} />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
