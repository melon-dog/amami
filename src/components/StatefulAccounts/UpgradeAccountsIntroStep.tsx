import { Button, Checkbox } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { NetworkLabel } from "../SendFlow/FormPageHeader";
import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import { UpgradeBenefits } from "./UpgradeBenefits";

const SHARED_RESCUE_PROS = [
  "You only need to back up one recovery key.",
  "Fewer secrets to write down and keep safe.",
];

const SHARED_RESCUE_CONS = [
  "Your accounts will be publicly linked: the same recovery key is stored on-chain in each keyring.",
  "If it is compromised or lost, every account sharing it is affected.",
];

export const UpgradeAccountsIntroStep = ({
  onContinue,
  reuseRescueKey,
  onReuseRescueKeyChange,
}: {
  onContinue: () => void;
  reuseRescueKey: boolean;
  onReuseRescueKeyChange: (value: boolean) => void;
}) => {
  const network = useSelectedNetwork();

  return (
    <UpgradeAccountsStepLayout
      footer={
        <Button
          className="inline-full"
          data-testid="upgrade-accounts-intro-continue"
          onClick={onContinue}
          size="lg"
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-4 inline-full">
        <NetworkLabel network={network} />
        <p className="text-sm text-gray-400">
          Upgrade your accounts in place: they keep their address and current
          signing key,{" "}
          {reuseRescueKey
            ? "and they all share one recovery key."
            : "and each one gets its own recovery key."}
        </p>
        <UpgradeBenefits />
        <div className="flex flex-col gap-3">
          <Checkbox.Root
            checked={reuseRescueKey}
            data-testid="reuse-rescue-key"
            onCheckedChange={({ checked }) => onReuseRescueKeyChange(checked)}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Label>
              Use one recovery key for all accounts
            </Checkbox.Label>
          </Checkbox.Root>
          {reuseRescueKey && (
            <div
              className="
                rounded-md border border-orange/50 bg-gray-800 p-3 text-xs
                text-gray-400
              "
              data-testid="shared-rescue-key-warning"
            >
              <p className="m-0 font-semibold text-orange-light">
                One recovery key for every account
              </p>
              <ul className="m-0 mbs-2 flex list-none flex-col gap-1 p-0">
                {SHARED_RESCUE_PROS.map(item => (
                  <li key={item}>
                    <span className="text-green-light">+ </span>
                    {item}
                  </li>
                ))}
                {SHARED_RESCUE_CONS.map(item => (
                  <li key={item}>
                    <span className="text-orange-light">− </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </UpgradeAccountsStepLayout>
  );
};
