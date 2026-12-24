import { type Address } from "@amami/tezos";
import { type TzktAlias } from "@amami/tzkt";

import { AddressPill } from "../AddressPill/AddressPill";
import { ArrowDownIcon } from "../../assets/icons";

type OperationPartyAddress = Address | TzktAlias | null | undefined;

export const OperationParties = ({
  from,
  to,
}: {
  from?: OperationPartyAddress;
  to?: OperationPartyAddress;
}) => (
  <div className="flex flex-wrap items-center gap-2 min-inline-0">
    {from && (
      <div data-testid="from">
        <AddressPill address={from} />
      </div>
    )}
    {from && to && (
      <ArrowDownIcon
        aria-hidden="true"
        className="-rotate-90 text-text-subtle block-4 inline-4"
        data-testid="operation-parties-arrow"
      />
    )}
    {to && (
      <div data-testid="to">
        <AddressPill address={to} />
      </div>
    )}
  </div>
);
