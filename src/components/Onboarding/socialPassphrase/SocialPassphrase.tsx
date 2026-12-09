import { useIsSocialPassphraseSet } from "@amami/state";

import { type OnboardingStep, type SocialPassphraseStep } from "../OnboardingStep";
import { SocialPassphraseSetup } from "./SocialPassphraseSetup";
import { SocialPassphraseUnlock } from "./SocialPassphraseUnlock";

export const SocialPassphrase = ({
  provider,
  goToStep,
}: SocialPassphraseStep & { goToStep: (step: OnboardingStep) => void }) => {
  const isConfigured = useIsSocialPassphraseSet();

  return isConfigured ? (
    <SocialPassphraseUnlock goToStep={goToStep} provider={provider} />
  ) : (
    <SocialPassphraseSetup goToStep={goToStep} provider={provider} />
  );
};
