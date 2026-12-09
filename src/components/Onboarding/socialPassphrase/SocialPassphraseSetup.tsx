import { type SocialProviderId } from "@amami/social-auth";
import { Button, Checkbox, Field } from "@amami/components";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../../hooks/useToast";
import { KeyIcon } from "../../../assets/icons";
import { validateSocialPassphrase } from "../../../utils/validateSocialPassphrase";
import { FormErrorMessage } from "../../FormErrorMessage";
import { PasswordInput } from "../../PasswordInput";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";
import { useSocialOnboarding } from "../useSocialOnboarding";

const CHECKBOX_ITEMS = [
  "I understand that this passphrase is required to recover my social accounts.",
  "I have saved it in a safe place.",
  "I understand that if I lose it, I cannot recover my social accounts and the app cannot reset it.",
  "I understand it is not my Google/X password and the app never sends it anywhere.",
] as const;

export const SocialPassphraseSetup = ({
  provider,
  goToStep,
}: {
  provider: SocialProviderId;
  goToStep: (step: OnboardingStep) => void;
}) => {
  const form = useForm<{ passphrase: string; confirm: string }>({ mode: "onChange" });
  const [checked, setChecked] = useState<boolean[]>(() => CHECKBOX_ITEMS.map(() => false));
  const { isLoading, onboard } = useSocialOnboarding(provider, goToStep);
  const toast = useToast();
  const {
    handleSubmit,
    formState: { errors, isValid },
    getValues,
    watch,
  } = form;
  const passphrase = watch("passphrase");
  const allChecked = checked.every(Boolean);
  const onSubmit = handleSubmit(({ passphrase }) => onboard(passphrase));

  const copy = () => {
    if (!passphrase) {
      return;
    }
    window.electronAPI.clipboardWriteText(passphrase);
    setTimeout(() => window.electronAPI.clipboardClear(), 30_000);
    toast({ description: "Social passphrase copied to clipboard", status: "success" });
  };

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="This passphrase is used to derive your social wallets, and it is required to recover them on another device using social login."
      title="Configure Social Passphrase"
    >
      <FormProvider {...form}>
        <form onSubmit={onSubmit} style={{ width: "100%" }}>
          <Field.Root invalid={!!errors.passphrase}>
            <PasswordInput
              data-testid="social-passphrase"
              inputName="passphrase"
              isStrengthCheckEnabled
              label="Social Passphrase"
              placeholder="Write your social passphrase"
              required="Passphrase is required"
              strengthMode="passphrase"
              validate={validateSocialPassphrase}
            />
            {errors.passphrase && <FormErrorMessage>{errors.passphrase.message}</FormErrorMessage>}
          </Field.Root>

          <Field.Root className="mbs-4" invalid={!!errors.confirm}>
            <PasswordInput
              data-testid="social-passphrase-confirmation"
              inputName="confirm"
              label="Confirm Passphrase"
              placeholder="Write it again"
              required="Confirmation is required"
              validate={(value: string) =>
                getValues("passphrase") === value || "Passphrases do not match"
              }
            />
            {errors.confirm && <FormErrorMessage>{errors.confirm.message}</FormErrorMessage>}
          </Field.Root>

          <Button
            className="mbs-3 inline-full"
            disabled={!passphrase}
            onClick={copy}
            type="button"
            variant="outline"
          >
            Copy passphrase
          </Button>

          <div className="mbs-5 flex flex-col gap-3">
            {CHECKBOX_ITEMS.map((item, index) => (
              <Checkbox.Root
                checked={checked[index]}
                className="items-start gap-2"
                key={item}
                onCheckedChange={value =>
                  setChecked(current =>
                    current.map((isChecked, i) => (i === index ? value.checked : isChecked))
                  )
                }
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>
                  <span className="text-sm text-gray-400">{item}</span>
                </Checkbox.Label>
              </Checkbox.Root>
            ))}
          </div>

          <Button
            className="mbs-6 inline-full"
            disabled={!isValid || !allChecked || isLoading}
            loading={isLoading}
            loadingText="Continue"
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
