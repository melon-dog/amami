import { type ComponentProps } from "react";
import { useAccountBalance } from "@amami/state";
import { type RawPkh, prettyTezAmount } from "@amami/tezos";

import { PrettyNumber } from "./PrettyNumber";

export const AccountBalance = ({
  address,
  className,
  size,
  numberProps,
  ...props
}: {
  address: RawPkh;
  size?: "md" | "lg";
  numberProps?: ComponentProps<"div">;
} & ComponentProps<"div">) => {
  const balance = useAccountBalance(address);

  if (!balance) {
    return null;
  }

  const balanceInTez = prettyTezAmount(balance);

  return (
    <div
      data-testid="account-balance"
      {...props}
      className={`
        overflow-hidden text-end
        ${className ?? ""}
      `}
    >
      <PrettyNumber number={balanceInTez} size={size} {...numberProps} />
    </div>
  );
};
