import { useAvailableNetworks, useSelectNetwork, useSelectedNetwork } from "@amami/state";
import { Menu, cn, useDisclosure } from "@amami/components";

import { capitalize } from "@amami/utils";

import { PopoverMenuItem } from "./PopoverMenu";
import { ChevronDownIcon, ChevronUpIcon } from "../assets/icons";

export const NetworkSelector = () => {
  const currentNetwork = useSelectedNetwork();
  const availableNetworks = useAvailableNetworks();
  const selectNetwork = useSelectNetwork();
  const { onOpen, onClose, open } = useDisclosure();
  const isMainnet = currentNetwork.name === "mainnet";

  return (
    <Menu.Root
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
      <Menu.Trigger asChild>
        <button
          className="
            flex items-center gap-1.5 rounded-md bg-surface-raised px-2 py-1
            font-mono text-xs text-text transition-colors inline-full
            hover:bg-surface-raised hover:text-text
          "
          data-testid="network-selector"
          type="button"
        >
          <span
            className={cn(
              "rounded-full block-1.5 inline-1.5",
              isMainnet ? "bg-success" : "bg-info"
            )}
          />
          {capitalize(currentNetwork.name)}
          {open ? (
            <ChevronUpIcon className="ms-auto block-3.5 inline-3.5" stroke="currentcolor" />
          ) : (
            <ChevronDownIcon className="ms-auto block-3.5 inline-3.5" stroke="currentcolor" />
          )}
        </button>
      </Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content className="min-inline-48">
          {availableNetworks.map((network, index) => (
            <PopoverMenuItem
              className={cn(
                network.name === currentNetwork.name && `
                  bg-surface-raised text-primary
                `
              )}
              key={network.name}
              label={capitalize(network.name)}
              onClick={() => selectNetwork(network.name)}
              separated={index > 0}
              testId={`network-option-${network.name}`}
            />
          ))}
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
  );
};
