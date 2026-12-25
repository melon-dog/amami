import { type OperationDestination } from "@amami/core";
import { type IconProps } from "../../assets/icons/types";

import { ContractIcon, IncomingArrow, OutgoingArrow } from "../../assets/icons";

export const TransactionDirectionIcon = ({
  destination,
  ...props
}: { destination: OperationDestination } & IconProps) => {
  const stroke =
    destination === "outgoing"
      ? "var(--color-negative)"
      : destination === "incoming"
        ? "var(--color-positive)"
        : undefined;

  return destination === "outgoing" ? (
    <OutgoingArrow data-testid="outgoing-arrow" stroke={stroke} {...props} />
  ) : destination === "incoming" ? (
    <IncomingArrow data-testid="incoming-arrow" stroke={stroke} {...props} />
  ) : (
    <ContractIcon data-testid="unrelated-operation-icon" {...props} />
  );
};
