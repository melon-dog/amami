import { Button, RadioGroup, Separator, useDynamicModalActions } from "@amami/components";
import {
  networksActions,
  useAppDispatch,
  useAvailableNetworks,
  useSelectNetwork,
  useSelectedNetwork,
} from "@amami/state";
import { type Network, isDefault } from "@amami/tezos";

import { Fragment } from "react";

import { UpsertNetworkModal } from "./UpsertNetworkModal";
import { PenIcon, PlusIcon, TrashIcon } from "../../../assets/icons";
import { PopoverMenu } from "../../../components/PopoverMenu";

export const NetworkSettingsDrawerBody = () => {
  const { openWith } = useDynamicModalActions();
  const network = useSelectedNetwork();
  const selectNetwork = useSelectNetwork();
  const availableNetworks = useAvailableNetworks();
  const dispatch = useAppDispatch();

  const removeNetwork = (network: Network) => {
    dispatch(networksActions.removeNetwork(network));
  };
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Network Settings</h2>
        <Button
          className="pe-0"
          onClick={() => openWith(<UpsertNetworkModal />)}
          variant="CTAWithIcon"
        >
          <p className="text-sm">Add Network</p>
          <PlusIcon className="ms-1 block-4.5 inline-4.5" stroke="currentcolor" />
        </Button>
      </div>
      <RadioGroup.Root
        className="mbs-15"
        onValueChange={details => {
          if (details.value) {
            selectNetwork(details.value);
          }
        }}
        value={network.name}
        variant="primary"
      >
        <div className="flex flex-col gap-2">
          {availableNetworks.map(network => (
            <Fragment key={network.name}>
              <Separator className="border-gray-700" />
              <div className="flex justify-between" data-testid={`network-${network.name}`}>
                <RadioGroup.Item className="block-25" value={network.name}>
                  <RadioGroup.ItemHiddenInput />
                  <RadioGroup.ItemIndicator />
                  <RadioGroup.ItemText>
                    <div className="ms-4 flex flex-col">
                      <h2 className="mbe-1 text-sm font-semibold">{network.name}</h2>
                      <p className="text-gray-400">{network.rpcUrl}</p>
                    </div>
                  </RadioGroup.ItemText>
                </RadioGroup.Item>
                {!isDefault(network) && (
                  <div className="flex items-center justify-center" data-testid="popover-menu">
                    <PopoverMenu>
                      <Button
                        onClick={() => openWith(<UpsertNetworkModal network={network} />)}
                        variant="popover"
                      >
                        <p className="me-1">Edit</p>
                        <PenIcon className="stroke-inherit block-4.5 inline-4.5" />
                      </Button>
                      <Separator className="mbs-1" />
                      <Button onClick={() => removeNetwork(network)} variant="popover">
                        <p className="me-1">Remove</p>
                        <TrashIcon className="
                          stroke-inherit block-4.5 inline-4.5
                        " />
                      </Button>
                    </PopoverMenu>
                  </div>
                )}
              </div>
            </Fragment>
          ))}
        </div>
      </RadioGroup.Root>
    </div>
  );
};
