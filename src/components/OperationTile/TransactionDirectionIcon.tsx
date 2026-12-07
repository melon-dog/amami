import { type OperationDestination } from "@amami/core";
import { type IconProps } from "../../assets/icons/types";

import { ContractIcon, IncomingArrow, OutgoingArrow } from "../../assets/icons";

export const TransactionDirectionIcon = ({
  destination,
  ...props
}: { destination: OperationDestination } & IconProps) =>
  destination === "outgoing" ? (
    <OutgoingArrow data-testid="outgoing-arrow" {...props} />
  ) : destination === "incoming" ? (
    <IncomingArrow data-testid="incoming-arrow" {...props} />
  ) : (
    <ContractIcon data-testid="unrelated-operation-icon" {...props} />
  );
