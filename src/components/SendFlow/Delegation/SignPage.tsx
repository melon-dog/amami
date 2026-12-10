import { FormLabel } from "../../FormLabel";
import { type Delegation } from "@amami/core";
import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { capitalize } from "@amami/utils";

import { FormProvider } from "react-hook-form";

import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps) => {
  const { mode, operations: initialOperations } = props;
  const { fee, operations, estimationFailed, isLoading, form, signer, reEstimate, onSign } =
    useSignPageHelpers(initialOperations, mode);
  const baker = (operations.operations[0] as Delegation).recipient;
  const network = useSelectedNetwork();
  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <SignPageHeader
              {...props}
              operationsType={operations.type}
              signer={operations.signer}
            />
            <Dialog.Body>
              <FormLabel>From</FormLabel>
              <AddressTile address={operations.sender.address} />

              {operations.type === "proposal" && (
                <>
                  <FormLabel className="mbs-6">Signer</FormLabel>
                  <AddressTile address={operations.signer.address} />
                </>
              )}

              <div className="my-3 flex flex-col gap-2 px-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-450">Network:</p>
                  <p className="text-sm text-gray-400" data-testid="network">
                    {capitalize(network.name)}
                  </p>
                </div>
                <div className="flex items-center justify-end">
                  <SignPageFee fee={fee} />
                </div>
              </div>

              <FormLabel>To</FormLabel>
              <AddressTile address={baker} />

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
