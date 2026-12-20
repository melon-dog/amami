import { Capsule } from "@amami/components";
import { type ImplicitAddress } from "@amami/tezos";

import { AddressPill } from "../../AddressPill/AddressPill";

export const ApproversTab = ({
  signers,
  threshold,
}: {
  signers: ImplicitAddress[];
  threshold: number;
}) => (
  <div>
    <div className="mbe-4 flex items-center gap-2">
      <p className="text-sm text-gray-400">Threshold</p>
      <Capsule className="rounded-md bg-gray-800 px-2 py-0.5 text-gray-300">
        {threshold} of {signers.length}
      </Capsule>
    </div>
    <div className="flex flex-wrap gap-2" data-testid="multisig-tag-section">
      {signers.map(signer => (
        <AddressPill key={signer.pkh} address={signer} />
      ))}
    </div>
  </div>
);
