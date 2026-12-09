import {
  type SocialProviderId,
  generateSocialPassphrase,
  socialProviderLabel,
} from "@amami/social-auth";
import { Button, IconButton } from "@amami/components";
import { useIsSocialPassphraseSet, useSocialAccounts } from "@amami/state";
import { type ReactNode, useCallback } from "react";

import { useToast } from "../../../hooks/useToast";
import { GoogleIcon, LinkIcon, TwitterIcon, WalletPlusIcon } from "../../../assets/icons";
import { type OnboardingStep } from "../OnboardingStep";
import { useAvailableSocialProviders } from "./useAvailableSocialProviders";

const SOCIAL_ICONS: Partial<Record<SocialProviderId, ReactNode>> = {
  google: <GoogleIcon />,
  twitter: <TwitterIcon fill="currentColor" />,
};

export const SocialProviderButton = ({
  provider,
  label,
  onClick,
  disabled,
}: {
  provider: SocialProviderId;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <IconButton
    aria-label={`${label} SSO`}
    data-testid={`login-button-${provider}`}
    disabled={disabled}
    onClick={onClick}
    size="lg"
    variant="socialLogin"
  >
    {SOCIAL_ICONS[provider] ?? label}
  </IconButton>
);

export const ConnectOrCreate = ({
  goToStep,
}: {
  goToStep: (step: OnboardingStep) => void;
}) => {
  const providers = useAvailableSocialProviders();
  const socialAccounts = useSocialAccounts();
  const isSocialPassphraseSet = useIsSocialPassphraseSet();
  const toast = useToast();

  const onSocialLogin = useCallback(
    (provider: SocialProviderId) => {
      if (socialAccounts.some(account => account.socialProvider === provider)) {
        toast({
          description: `You have already authenticated with ${socialProviderLabel(provider)}.`,
          status: "error",
          title: "Already authenticated",
        });
        return;
      }

      const step = { type: "socialPassphrase" as const, provider };
      goToStep(
        isSocialPassphraseSet ? step : { ...step, passphrase: generateSocialPassphrase() }
      );
    },
    [socialAccounts, isSocialPassphraseSet, toast, goToStep]
  );

  return (
    <div className="flex flex-col gap-4 inline-full">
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
        {providers.length > 0 && (
          <>
            <div className="flex items-center pbs-3.5 pbe-1.5 inline-full">
              <div className="flex-1 bg-white/10 block-px" />
              <p className="
                line-clamp-1 text-center text-sm text-gray-400 min-inline-40
              ">
                Continue with social
              </p>
              <div className="flex-1 bg-white/10 block-px" />
            </div>
            <div className="flex justify-center gap-3">
              {providers.map(provider => (
                <SocialProviderButton
                  key={provider.id}
                  label={provider.label}
                  onClick={() => onSocialLogin(provider.id)}
                  provider={provider.id}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
