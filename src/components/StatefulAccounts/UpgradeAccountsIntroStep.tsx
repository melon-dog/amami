import { Button } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { NetworkLabel } from "../SendFlow/FormPageHeader";
import { type CustomRescueKeyState } from "./CustomRescueKeyField";
import {
  type RescueKeySource,
  RescueKeySourceSelector,
} from "./RescueKeySourceSelector";
import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import { UpgradeBenefits } from "./UpgradeBenefits";

export const UpgradeAccountsIntroStep = ({
  onContinue,
  rescueKeySource,
  onRescueKeySourceChange,
  customRescueKey,
  onCustomRescueKeyChange,
}: {
  onContinue: () => void;
  rescueKeySource: RescueKeySource;
  onRescueKeySourceChange: (source: RescueKeySource) => void;
  customRescueKey: CustomRescueKeyState;
  onCustomRescueKeyChange: (state: CustomRescueKeyState) => void;
}) => {
  const network = useSelectedNetwork();
  const isCustomRescueKeyIncomplete =
    rescueKeySource === "custom" && !customRescueKey.key;

  return (
    <UpgradeAccountsStepLayout
      bodyClassName="pe-0"
      footer={
        <Button
          className="inline-full"
          data-testid="upgrade-accounts-intro-continue"
          disabled={isCustomRescueKeyIncomplete}
          onClick={onContinue}
          size="lg"
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-4 inline-full">
        <NetworkLabel network={network} />
        <p className="text-sm text-text-muted">
          Upgrade your accounts in place: they keep their address and current
          signing key,{" "}
          {rescueKeySource === "seed"
            ? "and each one gets its own rescue key."
            : "and they all share one rescue key."}
        </p>
        <UpgradeBenefits />
        <RescueKeySourceSelector
          context="batch"
          hasSeed
          onChange={onRescueKeySourceChange}
          onCustomRescueKeyChange={onCustomRescueKeyChange}
          value={rescueKeySource}
        />
      </div>
    </UpgradeAccountsStepLayout>
  );
};
