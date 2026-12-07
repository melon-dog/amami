import { type Operation } from "@amami/core";
import { useAccountDelegate } from "@amami/state";

import { AddressPill } from "../../components/AddressPill/AddressPill";

export const OperationRecipient = ({ operation }: { operation: Operation }) => {
  let address;
  const senderPkh = "sender" in operation ? operation.sender.pkh : "";
  const delegate = useAccountDelegate(senderPkh);

  switch (operation.type) {
    case "undelegation":
    case "contract_origination":
      address = undefined;
      break;
    case "stake":
      address = delegate;
      break;
    case "unstake":
    case "finalize_unstake":
      address = operation.sender;
      break;
    case "tez":
    case "fa1.2":
    case "fa2":
    case "delegation":
      address = operation.recipient;
      break;

    case "contract_call":
      address = operation.contract; // TODO: consider using recipient for the contract_call instead of contract
      break;
  }
  if (!address) {
    return (
      <p className="text-gray-500" data-testid="recipient">
        N/A
      </p>
    );
  }
  return (
    <>
      <p className="me-1.5 text-gray-450">To:</p>
      <AddressPill address={address} data-testid="recipient" />
    </>
  );
};
