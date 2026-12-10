import { Button } from "@amami/components";

import { LinkIcon, WalletPlusIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const ConnectOrCreate = ({
  goToStep,
}: {
  goToStep: (step: OnboardingStep) => void;
}) => (
  <ModalContentWrapper
    icon={<WalletPlusIcon />}
    subtitle="Create a new wallet or import an existing one."
    title="Add Account"
  >
    <div className="flex flex-col gap-4 inline-full">
      <Button
        className="cursor-pointer inline-full"
        leftIcon={<WalletPlusIcon className="block-4 inline-4" stroke="currentColor" />}
        onClick={_ => goToStep({ type: "notice" })}
        size="lg"
        variant="primary"
      >
        Create a new Account
      </Button>
      <Button
        className="cursor-pointer inline-full"
        leftIcon={<LinkIcon className="block-4 inline-4" stroke="currentColor" />}
        onClick={_ => goToStep({ type: "connectOptions" })}
        size="lg"
        variant="tertiary"
      >
        I already have a wallet
      </Button>
    </div>
  </ModalContentWrapper>
);
