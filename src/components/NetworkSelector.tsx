import { useAvailableNetworks, useSelectNetwork, useSelectedNetwork } from "@amami/state";
import { Button, Popover, Separator, useDisclosure } from "@amami/components";

import { capitalize } from "@amami/utils";
import { Fragment } from "react";

import { ChevronDownIcon, ChevronUpIcon } from "../assets/icons";

export const NetworkSelector = () => {
  const currentNetwork = useSelectedNetwork();
  const availableNetworks = useAvailableNetworks();
  const selectNetwork = useSelectNetwork();
  const { onOpen, onClose, open } = useDisclosure();

  return (
    <Popover.Root
      onOpenChange={e => {
        if (e.open) {
          onOpen();
        } else {
          onClose();
        }
      }}
      open={open}
      positioning={{
        placement: "bottom-end",
      }}
    >
      <Popover.Trigger asChild>
        <Button
          className="text-sm font-semibold text-green"
          data-testid="network-selector"
          unstyled
        >
          {capitalize(currentNetwork.name)}

          {open ? (
            <ChevronUpIcon className="-mbs-0.5" stroke="currentcolor" />
          ) : (
            <ChevronDownIcon className="-mbs-0.5" stroke="currentcolor" />
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content className="
          -mbs-2.5 border border-gray-500 bg-gray-700 inline-25
        ">
          <Popover.Body className="p-[4px_12px]">
            <div className="flex flex-col">
              {availableNetworks.map((network, index) => (
                <Fragment key={network.name}>
                  <Button
                    className="
                      text-end text-[14px] font-normal block-8.5
                      hover:text-green-light
                    "
                    onClick={() => {
                      selectNetwork(network.name);
                      onClose();
                    }}
                    style={{
                      color:
                        network.name === currentNetwork.name
                          ? "var(--color-green)"
                          : "var(--color-gray-300)",
                    }}
                    unstyled
                  >
                    {capitalize(network.name)}
                  </Button>
                  {index < availableNetworks.length - 1 && <Separator />}
                </Fragment>
              ))}
            </div>
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
};
