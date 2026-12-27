import { type NativeMultisigAccount } from "@amami/core";
import { formatPkh } from "@amami/tezos";

import { AddressField } from "../../AddressField";
import { HashText } from "../../../HashText";
import { PublicInfoRow } from "../../../PublicInfoRow";
import { JsonPacket } from "../../../Json/JsonPacket";

export const CoordinatorReadyStep = ({
  account,
  readyJson,
}: {
  account: NativeMultisigAccount;
  readyJson?: string;
}) => (
  <>
    <div className="mbe-4 rounded-md bg-success/10 p-3">
      <h3 className="text-base font-semibold text-success-light">
        Multisig ready in your Amami
      </h3>
      <p className="mbs-1 text-sm text-text">
        Send this JSON to every participant so their Amami also has the complete multisig.
      </p>
    </div>

    <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />
    <PublicInfoRow
      copyLabel="Copy multisig proof"
      label="Proof of possession"
      testId="native-ready-proof"
      value={account.proof}
    />
    <div className="mbs-4">
      <p className="mbe-2 text-sm font-semibold text-text">Participants</p>
      {account.signers.map(participant => (
        <p className="font-mono text-xs text-text-muted" key={participant.pkh}>
          {participant.label?.trim() || formatPkh(participant.pkh, 8)} ·{" "}
          <HashText hash={participant.pkh} />
        </p>
      ))}
    </div>

    {readyJson ? (
      <div className="mbs-5">
        <JsonPacket
          copyLabel="Copy final JSON"
          testId="native-ready-json"
          title="JSON for each participant"
          value={readyJson}
        />
      </div>
    ) : null}
  </>
);
