import { type SocialProviderId, generateSocialPassphrase } from "@amami/social-auth";
import { useState } from "react";

import { KeyIcon } from "../../../assets/icons";
import { GeneratedSocialPassphrase } from "../../SocialPassphrase/GeneratedSocialPassphrase";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";
import { useSocialOnboarding } from "../useSocialOnboarding";

export const SocialPassphraseSetup = ({
  provider,
  goToStep,
  passphrase,
}: {
  provider: SocialProviderId;
  goToStep: (step: OnboardingStep) => void;
  passphrase?: string;
}) => {
  const [generatedPassphrase] = useState(() => passphrase ?? generateSocialPassphrase());
  const { isLoading, onboard } = useSocialOnboarding(provider, goToStep);

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Write down these 10 words. They derive your social wallets and are required to recover them on another device using social login. They are not your Google/X password."
      title="Your Social Passphrase"
    >
      <GeneratedSocialPassphrase
        isLoading={isLoading}
        onContinue={() => onboard(generatedPassphrase)}
        passphrase={generatedPassphrase}
      />
    </ModalContentWrapper>
  );
};
