import { Button, Field } from "@amami/components";
import { defaultDerivationPathTemplate } from "@amami/tezos";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { DoubleCheckmarkIcon } from "../../../assets/icons";
import { FormErrorMessage } from "../../FormErrorMessage";
import { PasswordInput } from "../../PasswordInput";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep, type VerifySocialPassphraseStep } from "../OnboardingStep";

export const VerifySocialPassphrase = ({
  goToStep,
  account,
}: {
  goToStep: (step: OnboardingStep) => void;
  account: VerifySocialPassphraseStep["account"];
}) => {
  const form = useForm<{ passphrase: string }>({ mode: "onTouched" });
  const [error, setError] = useState("");
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = ({ passphrase }: { passphrase: string }) => {
    if (passphrase !== account.social.socialPassphrase) {
      setError("The passphrase doesn't match. Please try again.");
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
          <Button className="mbs-5 inline-full" disabled={!isValid} size="lg" type="submit">
            Continue
          </Button>
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
