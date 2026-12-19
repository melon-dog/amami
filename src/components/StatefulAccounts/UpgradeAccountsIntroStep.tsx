import { Button } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { NetworkLabel } from "../SendFlow/FormPageHeader";
import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import { UpgradeBenefits } from "./UpgradeBenefits";

export const UpgradeAccountsIntroStep = ({
  onContinue,
}: {
  onContinue: () => void;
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
          signing key, and each one gets its own recovery key.
        </p>
        <UpgradeBenefits />
      </div>
    </UpgradeAccountsStepLayout>
  );
};
