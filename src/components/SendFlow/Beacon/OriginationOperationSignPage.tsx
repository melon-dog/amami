import { type ContractOrigination, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { SignButton } from "../SignButton";
import { JsonAccordion } from "../../Json/JsonAccordion";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const OriginationOperationSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { isSigning, onSign, network, form, fee, selectedKeyName, onSigningKeyChange, isReestimating, estimationFailed } = useSignWithBeacon(operation, message);
  const { code, storage } = operation.operations[0] as ContractOrigination;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body data-testid="beacon-request-body">
              <div className="my-3 flex items-center justify-end">
                <SignPageFee fee={fee} isLoading={isReestimating} />
              </div>

              <div className="flex flex-col gap-4">
                <JsonAccordion label="Code" value={code} />
                <JsonAccordion label="Storage" value={storage} />
              </div>

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer className="pbs-4!">
              <SignButton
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
