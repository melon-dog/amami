import { Button, Checkbox, Dialog, Field, useDynamicModalContext } from "@amami/components";
import {
  useAsyncActionHandler,
  useReconstructSocialAccounts,
  useValidateMasterPassword,
} from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../../hooks/useToast";
import { validateSocialPassphrase } from "../../../utils/validateSocialPassphrase";
import { FormErrorMessage } from "../../../components/FormErrorMessage";
import { PasswordInput } from "../../../components/PasswordInput";

const WARNING_PARAGRAPHS = [
  "Changing the social passphrase derives new wallets for every social account. The current social accounts will be removed and their addresses will change.",
  "Funds on the old addresses will not be moved. You can recover them only with the old seed phrase, the previous social passphrase by signing in with the same Google/X account, an Amami backup plus its master password, or by moving the funds before continuing.",
  "The seed phrase is the only backup that does not depend on Google/X.",
  "A backup downloaded before this change will not contain the new passphrase.",
];

export const ChangeSocialPassphrase = () => {
  const { onClose } = useDynamicModalContext();
  const reconstructSocialAccounts = useReconstructSocialAccounts();
  const checkPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [isWarningAccepted, setIsWarningAccepted] = useState(false);
  const form = useForm<{ password: string; passphrase: string; confirm: string }>({
    mode: "onChange",
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
    getValues,
  } = form;

  const onSubmit = ({ password, passphrase }: { password: string; passphrase: string }) =>
    handleAsyncAction(async () => {
      await checkPassword?.(password);
      const accounts = await reconstructSocialAccounts({
        newPassphrase: passphrase,
        masterPassword: password,
      });
      toast({
        description: `Social passphrase updated. ${accounts.length} account(s) rebuilt.`,
        status: "success",
      });
      onClose();
    });

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.CloseTrigger aria-label="Close" />
            <Dialog.Header>
              <h2 className="font-semibold">Change Social Passphrase</h2>
            </Dialog.Header>
            <Dialog.Body>
              <div className="mbe-4 flex flex-col gap-2 text-sm text-orange">
                {WARNING_PARAGRAPHS.map(paragraph => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              <Field.Root invalid={!!errors.password}>
                <PasswordInput
                  data-testid="social-passphrase-current-master-password"
                  inputName="password"
                  label="Master Password"
                  placeholder="Enter your master password"
                />
                {errors.password && <FormErrorMessage>{errors.password.message}</FormErrorMessage>}
              </Field.Root>

              <Field.Root className="mbs-4" invalid={!!errors.passphrase}>
                <PasswordInput
                  data-testid="new-social-passphrase"
                  inputName="passphrase"
                  isStrengthCheckEnabled
                  label="New Social Passphrase"
                  placeholder="Write your new social passphrase"
                  required="Passphrase is required"
                  strengthMode="passphrase"
                  validate={validateSocialPassphrase}
                />
                {errors.passphrase && (
                  <FormErrorMessage>{errors.passphrase.message}</FormErrorMessage>
                )}
              </Field.Root>

              <Field.Root className="mbs-4" invalid={!!errors.confirm}>
                <PasswordInput
                  data-testid="new-social-passphrase-confirmation"
                  inputName="confirm"
                  label="Confirm New Social Passphrase"
                  placeholder="Write it again"
                  required="Confirmation is required"
                  validate={(value: string) =>
                    getValues("passphrase") === value || "Passphrases do not match"
                  }
                />
                {errors.confirm && <FormErrorMessage>{errors.confirm.message}</FormErrorMessage>}
              </Field.Root>

              <Checkbox.Root
                checked={isWarningAccepted}
                className="mbs-5 items-start gap-2"
                onCheckedChange={({ checked }) => setIsWarningAccepted(checked)}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>
                  <span className="text-sm text-gray-400">
                    I understand that the old accounts will be removed and that their funds will
                    only be accessible with the old seed phrase, the previous social passphrase
                    and the same Google/X account, an Amami backup, or by moving them first.
                  </span>
                </Checkbox.Label>
              </Checkbox.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <Button
                className="inline-full"
                disabled={!isValid || !isWarningAccepted}
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Change Passphrase
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
