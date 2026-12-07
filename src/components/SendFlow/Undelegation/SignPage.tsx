import { FormLabel } from "../../FormLabel";
import { Dialog } from "@amami/components";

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
              <AddressTile address={signer.address} />

              <div className="mbs-3 flex items-center justify-end px-1">
                <SignPageFee fee={fee} />
              </div>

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
