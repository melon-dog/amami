import { FormLabel } from "../../FormLabel";
import { type TezTransfer } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps) => {
  const { mode, operations: initialOperations } = props;
  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign } =
    useSignPageHelpers(initialOperations, mode);

  const { amount: mutezAmount, recipient } = operations.operations[0] as TezTransfer;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <SignPageHeader
              {...props}
              network={network}
              operationsType={operations.type}
              signer={operations.signer}
            />
            <Dialog.Body>
              <TezTile mutezAmount={mutezAmount} />

              <div className="mbs-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-6">From </FormLabel>
              <AddressTile address={operations.sender.address} />

              <FormLabel className="mbs-6">To </FormLabel>
              <AddressTile address={recipient} />

              <OperationSignerSelector
                isLoading={isLoading}
                operationType={operations.type}
                reEstimate={reEstimate}
                sender={operations.sender}
              />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer>
              <SignButton
                isDisabled={estimationFailed}
                isLoading={isLoading}
                network={network}
                onSubmit={onSign}
                signer={signer}
                text={headerText(operations.type, mode)}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
