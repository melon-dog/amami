import { type SocialProviderId } from "@amami/social-auth";
import { Button, Field } from "@amami/components";
import {
  useAsyncActionHandler,
  useRevealSocialPassphrase,
  useValidateMasterPassword,
} from "@amami/state";
import { FormProvider, useForm } from "react-hook-form";

import { LockIcon } from "../../../assets/icons";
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
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const { isLoading: isOnboarding, onboard } = useSocialOnboarding(provider, goToStep);
  const isWaiting = isLoading || isOnboarding;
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
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
