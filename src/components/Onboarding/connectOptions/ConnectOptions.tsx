import { useImplicitAccounts } from "@amami/state";
import { Button } from "@amami/components";

import { LinkIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const ConnectOptions = ({ goToStep }: { goToStep: (step: OnboardingStep) => void }) => {
  const accountsExist = useImplicitAccounts().length > 0;
  return (
    <ModalContentWrapper
      icon={<LinkIcon />}
      subtitle="Import an existing wallet or connect your Ledger device."
      title="Connect or Import Account"
    >
      <div className="flex flex-col gap-4 inline-full">
        <Button className="inline-full" onClick={_ => goToStep({ type: "restoreMnemonic" })} size="lg">
          Import with Seed Phrase
        </Button>
        <Button
          className="inline-full"
          onClick={_ => goToStep({ type: "restoreSecretKey" })}
          size="lg"
          variant="tertiary"
        >
          Import with Secret Key
        </Button>
        {!accountsExist && (
          <Button
            className="inline-full"
            onClick={_ => goToStep({ type: "restoreBackup" })}
            size="lg"
            variant="tertiary"
          >
            Restore from Backup
          </Button>
        )}
        <Button
          className="inline-full"
          onClick={_ => goToStep({ type: "nameAccount", account: { type: "ledger" } })}
          size="lg"
          variant="tertiary"
        >
          Connect Ledger
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
