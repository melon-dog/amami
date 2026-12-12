import { useGetContactName } from "@amami/state";
import { formatPkh, truncateMiddle } from "@amami/tezos";
import { type ComponentProps } from "react";

import { ACCOUNT_NAME_MAX_LENGTH } from "../../constants";
import { type AddressKind } from "./types";

const baseClassName = "font-mono text-sm font-normal";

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
        className={`
          whitespace-nowrap
          ${baseClassName}
          ${className ?? ""}
        `}
        title={pkh}
      >
        {truncateMiddle(pkh, pkhDisplayLength)}
      </p>
    );
  }

  if (showPkh) {
    return (
      <p {...props} className={`
        ${baseClassName}
        ${className ?? ""}
      `}>
        {formattedPkh}
      </p>
    );
  }

  return (
    <p {...props} title={nameOrLabel} className={`
      overflow-hidden text-ellipsis
      ${baseClassName}
      ${className ?? ""}
    `}>
      {nameOrLabel ? truncateMiddle(nameOrLabel, ACCOUNT_NAME_MAX_LENGTH) : formattedPkh}
    </p>
  );
};
