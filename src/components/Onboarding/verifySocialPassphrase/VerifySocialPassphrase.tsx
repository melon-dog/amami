import { Button, Field } from "@amami/components";
import {
  useAsyncActionHandler,
  useRestoreSocialAccount,
} from "@amami/state";
import { defaultDerivationPathTemplate } from "@amami/tezos";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../../hooks/useToast";
import { DoubleCheckmarkIcon } from "../../../assets/icons";
import { FormErrorMessage } from "../../FormErrorMessage";
import { PasswordInput } from "../../PasswordInput";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep, type VerifySocialPassphraseStep } from "../OnboardingStep";

export const VerifySocialPassphrase = ({
  goToStep,
  account,
  validatedMasterPassword,
  onClose,
}: {
  goToStep: (step: OnboardingStep) => void;
  account: VerifySocialPassphraseStep["account"];
  validatedMasterPassword?: string;
  onClose?: () => void;
}) => {
  const form = useForm<{ passphrase: string }>({ mode: "onTouched" });
  const [error, setError] = useState("");
  const restoreSocialAccount = useRestoreSocialAccount();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({ passphrase }: { passphrase: string }) => {
    if (passphrase !== account.social.socialPassphrase) {
      setError("The passphrase doesn't match. Please try again.");
      return;
    }

    if (validatedMasterPassword) {
      await handleAsyncAction(async () => {
        await restoreSocialAccount({
          mnemonic: account.mnemonic,
          password: validatedMasterPassword,
          label: account.social.label,
          provider: account.social.provider,
          socialId: account.social.socialId,
          passphrase: account.social.socialPassphrase,
        });
        toast({ description: "Account successfully created!", status: "success" });
        onClose?.();
      });
      return;
    }

    goToStep({
      type: "masterPassword",
      account: {
        type: "mnemonic",
        mnemonic: account.mnemonic,
        label: account.social.label,
        derivationPathTemplate: defaultDerivationPathTemplate,
        social: account.social,
      },
    });
  };

  return (
    <ModalContentWrapper
      icon={<DoubleCheckmarkIcon />}
      subtitle="Type your social passphrase again to confirm that you have saved it. It is required to recover your social accounts."
      title="Verify Social Passphrase"
    >
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
          <Field.Root invalid={!!errors.passphrase || !!error}>
            <PasswordInput
              data-testid="social-passphrase-verification"
              inputName="passphrase"
              label="Social Passphrase"
              placeholder="Enter your social passphrase"
              required="Passphrase is required"
            />
            {(errors.passphrase || error) && (
              <FormErrorMessage>{errors.passphrase?.message || error}</FormErrorMessage>
            )}
          </Field.Root>
          <Button
            className="mbs-5 inline-full"
            disabled={!isValid || isLoading}
            loading={isLoading}
            loadingText="Creating Account"
            size="lg"
            type="submit"
          >
            Continue
          </Button>
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
