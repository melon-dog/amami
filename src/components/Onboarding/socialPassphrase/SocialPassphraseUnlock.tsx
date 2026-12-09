import { type SocialProviderId } from "@amami/social-auth";
import { Button, Field } from "@amami/components";
import {
  useAsyncActionHandler,
  useRevealSocialPassphrase,
  useSocialAccounts,
  useValidateMasterPassword,
} from "@amami/state";
import { CustomError } from "@amami/utils";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { LockIcon } from "../../../assets/icons";
import { ExistingSocialPassphrase } from "../../SocialPassphrase/ExistingSocialPassphrase";
import { FormErrorMessage } from "../../FormErrorMessage";
import { PasswordInput } from "../../PasswordInput";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";
import { useSocialOnboarding } from "../useSocialOnboarding";

export const SocialPassphraseUnlock = ({
  provider,
  goToStep,
  onMasterPasswordValidated,
}: {
  provider: SocialProviderId;
  goToStep: (step: OnboardingStep) => void;
  onMasterPasswordValidated: (password: string) => void;
}) => {
  const form = useForm<{ password: string }>({ mode: "onTouched" });
  const reveal = useRevealSocialPassphrase();
  const validateMasterPassword = useValidateMasterPassword();
  const socialAccounts = useSocialAccounts();
  const [mode, setMode] = useState<"unlock" | "recover">("unlock");
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const { isLoading: isOnboarding, onboard } = useSocialOnboarding(provider, goToStep);
  const isWaiting = isLoading || isOnboarding;
  const canUseDifferentPassphrase = socialAccounts.length === 0;
  const {
    handleSubmit,
    formState: { errors },
  } = form;

  const onSubmit = handleSubmit(({ password }) =>
    handleAsyncAction(
      async () => {
        await validateMasterPassword?.(password);
        const passphrase = await reveal(password);
        onMasterPasswordValidated(password);
        await onboard(passphrase);
      },
      { title: "Social login failed" }
    )
  );

  const onRecover = ({ password, passphrase }: { password?: string; passphrase: string }) =>
    handleAsyncAction(
      async () => {
        if (!password) {
          throw new CustomError("Master password is required");
        }
        await validateMasterPassword?.(password);
        onMasterPasswordValidated(password);
        await onboard(passphrase);
      },
      { title: "Social login failed" }
    );

  if (mode === "recover") {
    return (
      <ModalContentWrapper
        icon={<LockIcon />}
        subtitle="Enter your master password and the 10-word passphrase you used when the accounts were created."
        title="Recover Social Accounts"
      >
        <ExistingSocialPassphrase
          backLabel="Back to unlock"
          isLoading={isWaiting}
          onBack={() => setMode("unlock")}
          onSubmit={onRecover}
          requireMasterPassword
        />
      </ModalContentWrapper>
    );
  }

  return (
    <ModalContentWrapper
      icon={<LockIcon />}
      subtitle="Your social passphrase is already configured. Enter your master password to unlock it and continue with the social login."
      title="Unlock Social Passphrase"
    >
      <FormProvider {...form}>
        <form onSubmit={onSubmit} style={{ width: "100%" }}>
          <Field.Root invalid={!!errors.password}>
            <PasswordInput
              data-testid="master-password"
              inputName="password"
              isVisibilityLocked={isWaiting}
              label="Master Password"
              placeholder="Enter your master password"
              readOnly={isWaiting}
            />
            {errors.password && <FormErrorMessage>{errors.password.message}</FormErrorMessage>}
          </Field.Root>
          <Button
            className="mbs-5 inline-full"
            loading={isWaiting}
            loadingText="Unlock"
            size="lg"
            type="submit"
          >
            Unlock
          </Button>

          <Button
            className="mbs-3 inline-full"
            disabled={!canUseDifferentPassphrase}
            onClick={() => setMode("recover")}
            type="button"
            variant="tertiary"
          >
            Use a different passphrase
          </Button>
          {!canUseDifferentPassphrase && (
            <p className="mbs-2 text-center text-sm text-gray-400">
              Remove your existing social accounts before recovering with a different passphrase.
            </p>
          )}
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
