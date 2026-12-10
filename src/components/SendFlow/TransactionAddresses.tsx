import { type Address } from "@amami/tezos";

import { AddressTile } from "../AddressTile/AddressTile";
import { FormLabel } from "../FormLabel";

export const TransactionAddresses = ({
  sender,
  recipient,
}: {
  sender: Address;
  recipient: Address;
}) => (
  <div className="mbs-3 flex flex-col gap-2">
    <div>
      <FormLabel className="mbe-1 text-xs">From</FormLabel>
      <AddressTile address={sender} showFullAddress={true} />
    </div>
    <div>
      <FormLabel className="mbe-1 text-xs">To</FormLabel>
      <AddressTile address={recipient} showFullAddress={true} />
    </div>
  </div>
);
