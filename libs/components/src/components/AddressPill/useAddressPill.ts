import { type Address, parsePkh } from "@amami/tezos";
import { type TzktAlias } from "@amami/tzkt";
import { useCopyToClipboard } from "../../hooks";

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
  const {
    copied: isPopoverOpen,
    copy,
    reset: closePopover,
  } = useCopyToClipboard({ feedbackDuration: 1000 });

  const onClick = useCallback(() => copy(address.pkh), [address.pkh, copy]);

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
