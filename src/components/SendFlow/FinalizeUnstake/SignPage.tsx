import { FormLabel } from "../../FormLabel";
import { Dialog } from "@amami/components";
import { capitalize } from "@amami/utils";

import { type BigNumber } from "bignumber.js";
import { FormProvider } from "react-hook-form";

import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

// TODO: test
export const SignPage = (props: SignPageProps<{ finalizableAmount: BigNumber }>) => {
  const {
    mode,
    operations,
    data: { finalizableAmount },
  } = props;
  const { isLoading, form, signer, onSign, fee, network } = useSignPageHelpers(operations, mode);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Dialog.Header>
              <div className="flex items-center justify-center">
                <h2 className="font-semibold">Finalize</h2>
              </div>
              <p className="text-center text-sm text-gray-400" data-testid="network">
                Network: {capitalize(network.name)}
              </p>
              <Dialog.CloseTrigger aria-label="Close" />
            </Dialog.Header>
            <Dialog.Body>
              <FormLabel className="mbs-6">From</FormLabel>
              <AddressTile address={operations.sender.address} />

              <div className="mbs-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-6">Withdraw</FormLabel>
              <TezTile mutezAmount={finalizableAmount} />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer>
              <SignButton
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
