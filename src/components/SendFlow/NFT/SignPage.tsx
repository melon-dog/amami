import { FormLabel } from "../../FormLabel";
import { type FA2Transfer, type NFTBalance } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SendNFTRecapTile } from "../SendNFTRecapTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps<{ nft: NFTBalance }>) => {
  const {
    mode,
    operations: initialOperations,
    data: { nft },
  } = props;

  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign } =
    useSignPageHelpers(initialOperations, mode);

  const { recipient } = operations.operations[0] as FA2Transfer;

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
              <div className="mbe-3 flex">
                <SendNFTRecapTile nft={nft} />
              </div>

              <div className="my-3 flex items-center justify-between px-1">
                <div className="flex items-center">
                  <h2 className="me-1 text-sm font-semibold text-gray-450">Owned:</h2>
                  <p className="text-sm text-gray-400" data-testid="nft-owned">
                    {nft.balance}
                  </p>
                </div>

                <SignPageFee fee={fee} />
              </div>

              <div className="mbs-3 mbe-6 flex items-center">
                <h2 className="me-3 text-base font-semibold">Quantity:</h2>
                <div className="
                  flex items-center justify-center rounded-sm bg-gray-800
                  block-12 inline-25
                ">
                  <p className="text-center">
                    {(operations.operations[0] as FA2Transfer).amount} out of {nft.balance}
                  </p>
                </div>
              </div>

              <FormLabel>From</FormLabel>
              <AddressTile className="mbe-6" address={operations.sender.address} />
              <FormLabel>To</FormLabel>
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
