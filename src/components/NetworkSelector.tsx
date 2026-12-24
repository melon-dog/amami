import { useAvailableNetworks, useSelectNetwork, useSelectedNetwork } from "@amami/state";
import { Button, Popover, Separator, cn, useDisclosure } from "@amami/components";

import { capitalize } from "@amami/utils";
import { Fragment } from "react";

import { ChevronDownIcon, ChevronUpIcon } from "../assets/icons";

export const NetworkSelector = () => {
  const currentNetwork = useSelectedNetwork();
  const availableNetworks = useAvailableNetworks();
  const selectNetwork = useSelectNetwork();
  const { onOpen, onClose, open } = useDisclosure();
  const isMainnet = currentNetwork.name === "mainnet";

  return (
    <Popover.Root
      className="inline-full"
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
        <button
          className="
            flex items-center gap-1.5 rounded-md bg-surface-raised px-2 py-1 font-mono
            text-xs text-text transition-colors inline-full
            hover:bg-surface-raised hover:text-text
          "
          data-testid="network-selector"
          type="button"
        >
          <span
            className={cn(
              "rounded-full block-1.5 inline-1.5",
              isMainnet ? "bg-green" : "bg-purple"
            )}
          />
          {capitalize(currentNetwork.name)}
          {open ? (
            <ChevronUpIcon className="ms-auto block-3.5 inline-3.5" stroke="currentcolor" />
          ) : (
            <ChevronDownIcon className="ms-auto block-3.5 inline-3.5" stroke="currentcolor" />
          )}
        </button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content className="-mbs-2.5">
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
                    {network.experimental && (
                      <span
                        className="
                          ms-2 rounded-sm border border-purple px-1 font-mono
                          text-xs text-purple uppercase
                        "
                        data-testid="experimental-network-badge"
                      >
                        Experimental
                      </span>
                    )}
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
