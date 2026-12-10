import { type MultisigAccount } from "@amami/core";
import { type MultisigOperation } from "@amami/multisig";

import { MultisigDecodedOperations } from "./MultisigDecodedOperations";
import { MultisigSignerTile } from "./MultisigSignerTile";

export const MultisigPendingOperation = ({
  operation,
  sender,
}: {
  operation: MultisigOperation;
  sender: MultisigAccount;
}) => {
  const { signers, threshold } = sender;
  const pendingApprovals = Math.max(threshold - operation.approvals.length, 0);
  const approvedApprovals = Math.min(operation.approvals.length, threshold);
  return (
    <div
      className="mbe-6 rounded-lg border-0 bg-gray-800 px-4 py-3.75"
      data-testid={"multisig-pending-operation-" + operation.id}
    >
      <div className="mbe-1.5 flex justify-between p-0 text-start">
        <h2 className="text-base font-semibold">Pending #{operation.id}</h2>
        <div className="mbe-1.5 flex items-center">
          <h2 className="me-1 text-sm font-semibold text-gray-450">Approved:</h2>
          <p className="text-gray-400" data-testid="approved-approvals-count">
            {approvedApprovals} of {threshold}
          </p>
        </div>
      </div>
      <div className="p-0">
        <MultisigDecodedOperations rawMichelson={operation.rawActions} sender={sender} />

        {signers.map(signer => (
          <MultisigSignerTile
            key={signer.pkh}
            operation={operation}
            pendingApprovals={pendingApprovals}
            sender={sender}
            signerAddress={signer}
          />
        ))}
      </div>
    </div>
  );
};
