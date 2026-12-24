import { type MultisigAccount } from "@amami/core";

import { HASH_DISPLAY_LENGTH } from "../../HashText";
import { PublicInfoRow } from "../../PublicInfoRow";

export const ContractMultisigInfo = ({ account }: { account: MultisigAccount }) => (
  <>
    <PublicInfoRow
      label="Threshold"
      testId="contract-threshold"
      value={`${account.threshold} of ${account.signers.length}`}
    />
    <p className="mbs-5 mbe-1 font-mono text-xs text-text-muted">Approvers</p>
    {account.signers.map((signer, index) => (
      <PublicInfoRow
        copyLabel={`Copy approver ${index + 1} address`}
        key={signer.pkh}
        label={`Approver ${index + 1}`}
        testId={`approver-${index}`}
        truncateLength={HASH_DISPLAY_LENGTH}
        value={signer.pkh}
      />
    ))}
  </>
);
