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
      <RadioGroup.Root
        className="mbs-2"
        onValueChange={details => {
          if (details.value) {
            selectNetwork(details.value);
          }
        }}
        value={network.name}
        variant="primary"
      >
        <div className="flex flex-col">
          {availableNetworks.map(network => (
            <Fragment key={network.name}>
              <Separator className="border-gray-700" />
              <div className="flex justify-between" data-testid={`network-${network.name}`}>
                <RadioGroup.Item className="flex-1 py-2" value={network.name}>
                  <RadioGroup.ItemHiddenInput />
                  <RadioGroup.ItemIndicator />
                  <RadioGroup.ItemText>
                    <div className="ms-4 flex flex-col min-inline-0">
                      <h2 className="
                        mbe-1 flex items-center gap-2 text-sm font-semibold
                      ">
                        {network.name}
                        {network.experimental && (
                          <span
                            className="
                              rounded-sm border border-purple px-1 text-[10px]
                              font-normal text-purple uppercase
                            "
                            data-testid="experimental-network-badge"
                          >
                            Experimental
                          </span>
                        )}
                      </h2>
                      <p className="truncate text-sm text-gray-400">{network.rpcUrl}</p>
                    </div>
                  </RadioGroup.ItemText>
                </RadioGroup.Item>
                {!isDefault(network) && !network.experimental && (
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
      <Button
        className="
          mbs-4 border border-dashed border-gray-500 bg-black block-12
          inline-full
        "
        onClick={() => openWith(<UpsertNetworkModal />)}
        variant="outline"
      >
        <p className="flex items-center gap-1 text-sm font-normal text-gray-400">
          <PlusIcon className="shrink-0 block-3.5 inline-3.5" stroke="currentcolor" />
          Add Network
        </p>
      </Button>
    </div>
  );
};
