import { type ImplicitAccount } from "@amami/core";

import { AddressField } from "../SendFlow/AddressField";
import { HoverReveal } from "../HoverReveal";
import { UpgradeBenefits } from "./UpgradeBenefits";

const renderStatement = (statement: string, rescuePublicKey?: string) => {
  if (!rescuePublicKey) {
    return statement;
  }
  const index = statement.indexOf(rescuePublicKey);
  if (index === -1) {
    return statement;
  }
  return (
    <>
      {statement.slice(0, index)}
      <span
        className="font-semibold break-all text-green-light"
        data-testid="upgrade-statement-rescue-key"
      >
        <HoverReveal>{rescuePublicKey}</HoverReveal>
      </span>
      {statement.slice(index + rescuePublicKey.length)}
    </>
  );
};

export const UpgradeSummary = ({
  account,
  rescuePublicKey,
  statement,
}: {
  account: ImplicitAccount;
  rescuePublicKey?: string;
  statement?: string;
}) => (
  <>
    <div data-testid="upgrade-summary-account">
      <AddressField address={account.address} label="Account" />
    </div>
    <UpgradeBenefits />
    {statement && (
      <div
        className="mbs-4 rounded-md border border-gray-800 bg-gray-900/50 p-3"
        data-testid="upgrade-acknowledgment"
      >
        <p className="mbe-1 text-xs font-semibold text-gray-300">
          You will sign this exact message:
        </p>
        <p
          className="m-0 font-mono text-xs wrap-break-word text-gray-300"
          data-testid="upgrade-statement"
        >
          {renderStatement(statement, rescuePublicKey)}
        </p>
      </div>
    )}
  </>
);
