import { useGetContactName } from "@amami/state";
import { formatPkh, truncate } from "@amami/tezos";
import { type ComponentProps } from "react";

import { type AddressKind } from "./types";

export const AddressPillText = ({
  addressKind: { pkh, label },
  showPkh,
  alias,
  className,
  ...props
}: { addressKind: AddressKind; showPkh: boolean; alias?: string } & ComponentProps<"p">) => {
  const getContactName = useGetContactName();
  const formattedPkh = formatPkh(pkh);
  const nameOrLabel = getContactName(pkh) || label || alias;

  if (showPkh) {
    return (
      <p {...props} className={`
        font-normal
        ${className ?? ""}
      `}>
        {formattedPkh}
      </p>
    );
  }

  return (
    <p {...props} className={`
      overflow-hidden font-normal text-ellipsis
      ${className ?? ""}
    `}>
      {nameOrLabel ? truncate(nameOrLabel, 50) : formattedPkh}
    </p>
  );
};
