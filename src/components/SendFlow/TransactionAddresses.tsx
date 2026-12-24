import { type Address } from "@amami/tezos";

import { ArrowDownIcon } from "../../assets/icons";
import { AddressTile } from "../AddressTile/AddressTile";
import { FormLabel } from "../FormLabel";

export const TransactionAddresses = ({
  sender,
  recipient,
}: {
  sender: Address;
  recipient: Address;
}) => (
  <div className="mbs-3 flex flex-col">
    <div>
      <FormLabel size="sm">From</FormLabel>
      <AddressTile address={sender} showFullAddress={true} />
    </div>
    <div aria-hidden="true" className="flex justify-center py-1">
      <ArrowDownIcon className="text-text-subtle block-4 inline-4" />
    </div>
    <div className="mbs-1">
      <FormLabel size="sm">To</FormLabel>
      <AddressTile address={recipient} showFullAddress={true} />
    </div>
  </div>
);
