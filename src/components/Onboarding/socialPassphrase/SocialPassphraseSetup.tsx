import { type SocialProviderId, generateSocialPassphrase } from "@amami/social-auth";
import { useState } from "react";

import { KeyIcon } from "../../../assets/icons";
import { ExistingSocialPassphrase } from "../../SocialPassphrase/ExistingSocialPassphrase";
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
  const [mode, setMode] = useState<"generate" | "recover">("generate");
  const { isLoading, onboard } = useSocialOnboarding(provider, goToStep);

  const isRecovering = mode === "recover";

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle={
        isRecovering
          ? "Enter the 10-word social passphrase you saved when the accounts were created."
          : "Write down these 10 words. They derive your social wallets and are required to recover them on another device using social login. They are not your Google/X password."
      }
      title={isRecovering ? "Recover Social Accounts" : "Your Social Passphrase"}
    >
      {isRecovering ? (
        <ExistingSocialPassphrase
          isLoading={isLoading}
          onBack={() => setMode("generate")}
          onSubmit={({ passphrase }) => onboard(passphrase)}
        />
      ) : (
        <GeneratedSocialPassphrase
          isLoading={isLoading}
          onContinue={() => onboard(generatedPassphrase)}
          onUseExisting={() => setMode("recover")}
          passphrase={generatedPassphrase}
        />
      )}
    </ModalContentWrapper>
  );
};
