import { useGetContactName } from "@amami/state";
import { formatPkh, truncateMiddle } from "@amami/tezos";
import { type ComponentProps } from "react";

import { ACCOUNT_NAME_MAX_LENGTH } from "../../constants";
import { type AddressKind } from "./types";

export const AddressPillText = ({
  addressKind: { pkh, label },
  showPkh,
  pkhDisplayLength,
  alias,
  className,
  ...props
}: {
  addressKind: AddressKind;
  showPkh: boolean;
  pkhDisplayLength?: number;
  alias?: string;
} & ComponentProps<"p">) => {
  const getContactName = useGetContactName();
  const formattedPkh = formatPkh(pkh);
  const nameOrLabel = getContactName(pkh) || label || alias;

  if (pkhDisplayLength !== undefined) {
    return (
      <p
        {...props}
        className={`whitespace-nowrap font-mono font-normal ${className ?? ""}`}
        title={pkh}
      >
        {truncateMiddle(pkh, pkhDisplayLength)}
      </p>
    );
  }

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
    <p {...props} title={nameOrLabel} className={`
      overflow-hidden font-normal text-ellipsis
      ${className ?? ""}
    `}>
      {nameOrLabel ? truncateMiddle(nameOrLabel, ACCOUNT_NAME_MAX_LENGTH) : formattedPkh}
    </p>
  );
};
