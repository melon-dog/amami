import { type Address, parsePkh } from "@amami/tezos";
import { type TzktAlias } from "@amami/tzkt";
import { useDisclosure } from "../../ui";

import { useCallback } from "react";

import { type AddressPillMode } from "./types";
import { useAddressKind } from "./useAddressKind";

export const useAddressPill = ({
  rawAddress,
  mode = "default",
}: {
  rawAddress: Address | TzktAlias;
  mode?: AddressPillMode;
}) => {
  let address: Address;
  let addressAlias: string | undefined;

  if ("pkh" in rawAddress && "type" in rawAddress) {
    address = rawAddress;
    addressAlias = undefined;
  } else {
    address = parsePkh(rawAddress.address);
    addressAlias = rawAddress.alias || undefined;
  }

  const addressKind = useAddressKind(address);
  const showIcons = mode !== "no_icons";
  const { onOpen, onClose: closePopover, open: isPopoverOpen } = useDisclosure();

  const onClick = useCallback(async () => {
    await navigator.clipboard.writeText(address.pkh);
    onOpen();
    setTimeout(closePopover, 1000);
  }, [onOpen, address.pkh, closePopover]);

  return {
    addressKind,
    addressAlias,
    address,

    isPopoverOpen,
    closePopover,

    showIcons,
    onClick,
  };
};
