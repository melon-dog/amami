import { type Account, type AccountOperations } from "@amami/core";
import { type RawPkh } from "@amami/tezos";
import { Field } from "@amami/components";
import { useGetOwnedSignersForAccount } from "@amami/state";

import { AccountSelectorField } from "../AccountSelector";

export const OperationSignerSelector = ({
  sender,
  operationType,
  isLoading,
  reEstimate,
}: {
  sender: Account;
  operationType: AccountOperations["type"];
  isLoading: boolean;
  reEstimate: (newSigner: RawPkh) => Promise<void>;
}) => {
  const getSigners = useGetOwnedSignersForAccount();

  switch (operationType) {
    case "proposal": {
      const signers = getSigners(sender);

      return (
        <Field.Root className="mbs-6" data-testid="signer-selector">
          <AccountSelectorField
            accounts={signers}
            disabled={signers.length === 1}
            inputName="signer"
            label="Select Proposer"
            labelSize="sm"
            loading={isLoading}
            onUpdate={reEstimate}
          />
        </Field.Root>
      );
    }

    case "implicit":
    case "native_multisig":
      return null;
  }
};
