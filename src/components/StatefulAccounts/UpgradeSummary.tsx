import { type ImplicitAccount } from "@amami/core";

import { AddressField } from "../SendFlow/AddressField";

export const UpgradeSummary = ({
  account,
  statement,
}: {
  account: ImplicitAccount;
  statement?: string;
}) => (
  <>
    <div data-testid="upgrade-summary-account">
      <AddressField address={account.address} label="Account" />
    </div>
    <ul className="
      mbs-4 flex list-none flex-col gap-2 p-0 text-sm text-gray-300
    ">
      <li>Your address and current signing key stay the same.</li>
      <li>Amami creates a new recovery key and keeps it encrypted on this device.</li>
    </ul>
    <p className="mbs-3 text-xs text-gray-400">
      The recovery key can help you recover your funds if your signing key ever
      becomes unsafe. It cannot recover a lost password or a lost key.
    </p>
    {statement && (
      <div
        className="mbs-4 rounded-md border border-gray-800 bg-gray-900/50 p-3"
        data-testid="upgrade-acknowledgment"
      >
        <p className="mbe-1 text-xs font-semibold text-gray-300">
          You will sign this exact message:
        </p>
        <p className="m-0 font-mono text-xs wrap-break-word text-gray-300">
          {statement}
        </p>
      </div>
    )}
  </>
);
