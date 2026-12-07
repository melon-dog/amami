import { type ContractOrigination } from "@amami/core";
import { Accordion, AspectRatio, Dialog, Image } from "@amami/components";

import { capitalize } from "@amami/utils";
import { FormProvider } from "react-hook-form";

import { beaconNetworkName } from "../../../utils/beacon/beacon-network";
import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { JsValueWrap } from "../../AccountDrawer/JsValueWrap";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const OriginationOperationSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { isSigning, onSign, network, form, fee } = useSignWithBeacon(operation, message);
  const { code, storage } = operation.operations[0] as ContractOrigination;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Dialog.Header className="mbe-6">
              <div className="flex items-center justify-center">Operation Request</div>
              <div className="mbs-2.5 flex items-center justify-center">
                <h2 className="me-1 text-sm font-semibold text-gray-450">Network:</h2>
                <p className="text-sm text-gray-400">
                  {capitalize(beaconNetworkName(message.network))}
                </p>
              </div>
            </Dialog.Header>
            <Dialog.CloseTrigger aria-label="Close" />
            <Dialog.Body data-testid="beacon-request-body">
              <div className="
                mbs-4 flex items-center rounded-sm bg-gray-800 p-3.75
              ">
                <AspectRatio className="me-3 inline-15" ratio={1}>
                  <Image className="rounded-sm" src={message.appMetadata.icon} />
                </AspectRatio>
                <h2 className="text-sm font-semibold">{message.appMetadata.name}</h2>
              </div>

              <div className="mbs-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <Accordion.Root className="mbs-4" collapsible={true}>
                <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-0">
                  <Accordion.ItemTrigger>
                    <h2 className="
                      my-2.5 flex-1 text-start text-base font-semibold
                    ">Code</h2>
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent className="
                    overflow-y-auto max-block-75
                  ">
                    <Accordion.ItemBody>
                      <JsValueWrap value={code} />
                    </Accordion.ItemBody>
                  </Accordion.ItemContent>
                </Accordion.Item>
              </Accordion.Root>
              <Accordion.Root className="mbs-4" collapsible={true}>
                <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-1">
                  <Accordion.ItemTrigger>
                    <h2 className="
                      my-2.5 flex-1 text-start text-base font-semibold
                    ">Storage</h2>
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent className="
                    overflow-y-auto max-block-75
                  ">
                    <Accordion.ItemBody>
                      <JsValueWrap value={storage} />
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
