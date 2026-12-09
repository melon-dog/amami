import {
  type SocialProviderId,
  deriveSocialMnemonic,
  socialIdentityLabel,
  socialProviderLabel,
} from "@amami/social-auth";
import { useAsyncActionHandler, useSocialAccountExists } from "@amami/state";
import { CustomError } from "@amami/utils";
import { useCallback } from "react";

import { type OnboardingStep, type SocialOnboardingMeta } from "./OnboardingStep";

export const useSocialOnboarding = (
  provider: SocialProviderId,
  goToStep: (step: OnboardingStep) => void
) => {
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const socialAccountExists = useSocialAccountExists();

  const onboard = useCallback(
    (passphrase: string) =>
      handleAsyncAction(
        async () => {
          const identity = await window.electronAPI.socialSignIn(provider);

          if (socialAccountExists(identity.provider, identity.userId)) {
            throw new CustomError(
              `You have already authenticated with ${socialProviderLabel(identity.provider)}.`
            );
          }

          const mnemonic = await deriveSocialMnemonic({
            provider: identity.provider,
            userId: identity.userId,
            passphrase,
          });
          const social: SocialOnboardingMeta = {
            provider: identity.provider,
            socialId: identity.userId,
            socialPassphrase: passphrase,
            label: socialIdentityLabel(identity),
          };

          goToStep({
            type: "showSeedphrase",
            account: { type: "mnemonic", mnemonic, social },
          });
        },
        { title: "Social login failed" }
      ),
    [provider, socialAccountExists, goToStep, handleAsyncAction]
  );

  return { isLoading, onboard };
};
