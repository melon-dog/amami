import { FormLabel } from "../../FormLabel";
import { type ContractCall } from "@amami/core";
import { Accordion, Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { JsValueWrap } from "../../AccountDrawer/JsValueWrap";
import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const ContractCallSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const {
    amount: mutezAmount,
    contract,
    entrypoint,
    args,
  } = operation.operations[0] as ContractCall;
  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body>
              <TezTile mutezAmount={mutezAmount} />

              <div className="mbs-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-6">From </FormLabel>
              <AddressTile address={operation.sender.address} />

              <FormLabel className="mbs-6">To </FormLabel>
              <AddressTile address={contract} />

              <FormLabel className="mbs-6">Contract Call Parameter</FormLabel>
              <Accordion.Root collapsible={true}>
                <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-0">
                  <Accordion.ItemTrigger>
                    <div className="flex-1 text-start">JSON</div>
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent>
                    <Accordion.ItemBody>
                      <JsValueWrap value={{ entrypoint, values: args }} />
                    </Accordion.ItemBody>
                  </Accordion.ItemContent>
                </Accordion.Item>
              </Accordion.Root>
              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer className="p-[16px_0_0_0]">
              <SignButton
                isLoading={isSigning}
                network={network}
                onSubmit={onSign}
                signer={operation.signer}
                text={headerText(operation.type, "single")}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
