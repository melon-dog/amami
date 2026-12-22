import { getOperationSigner } from "@amami/core";
import { FormLabel } from "../../FormLabel";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { SigningKeyField } from "../SigningKeyField";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const UndelegationSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { isSigning, onSign, network, form, fee, selectedKeyName, onSigningKeyChange, isReestimating, estimationFailed } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body>
              <FormLabel>From</FormLabel>
              <AddressTile address={getOperationSigner(operation)!.address} />

              <div className="mbs-3 flex items-center justify-end px-1">
                <SignPageFee fee={fee} isLoading={isReestimating} />
              </div>

              <AdvancedSettingsAccordion>
                <SigningKeyField
                  onSigningKeyChange={onSigningKeyChange}
                  selectedKeyName={selectedKeyName}
                  signer={getOperationSigner(operation)!}
                />
              </AdvancedSettingsAccordion>
            </Dialog.Body>
            <Dialog.Footer>
              <SignButton
                hideSigningKeySelector
                isDisabled={estimationFailed}
                isReestimating={isReestimating}
                onSigningKeyChange={onSigningKeyChange}
                signingKeyName={selectedKeyName}
                isLoading={isSigning}
                network={network}
                onSubmit={onSign}
                signer={getOperationSigner(operation)!}
                text={headerText(operation.type, "single")}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
