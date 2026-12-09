import { useIsSocialPassphraseSet } from "@amami/state";

import { type OnboardingStep, type SocialPassphraseStep } from "../OnboardingStep";
import { SocialPassphraseSetup } from "./SocialPassphraseSetup";
import { SocialPassphraseUnlock } from "./SocialPassphraseUnlock";

export const SocialPassphrase = ({
  provider,
  passphrase,
  goToStep,
  onMasterPasswordValidated,
}: SocialPassphraseStep & {
  goToStep: (step: OnboardingStep) => void;
  onMasterPasswordValidated: (password: string) => void;
}) => {
  const isConfigured = useIsSocialPassphraseSet();

  return isConfigured ? (
    <SocialPassphraseUnlock
      goToStep={goToStep}
      onMasterPasswordValidated={onMasterPasswordValidated}
      provider={provider}
    />
  ) : (
    <SocialPassphraseSetup goToStep={goToStep} passphrase={passphrase} provider={provider} />
  );
};
