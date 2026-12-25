import { errorMessage } from "@amami/utils";
import { Button, Dialog, Field } from "@amami/components";
import { useValidateMasterPassword } from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../../../components/FormErrorMessage";
import { PasswordInput } from "../../../components/PasswordInput";

export const WalletSecretsPasswordForm = ({
  onUnlock,
}: {
  onUnlock: (password: string) => void;
}) => {
  const validateMasterPassword = useValidateMasterPassword();
  const [passwordError, setPasswordError] = useState<string>();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({ password }: { password: string }) => {
    try {
      await validateMasterPassword?.(password);
      setPasswordError(undefined);
      onUnlock(password);
    } catch (error) {
      setPasswordError(errorMessage(error));
    }
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Dialog.Body className="mbs-2">
          <Field.Root invalid={!!errors.password || !!passwordError}>
            <PasswordInput
              data-testid="wallet-secrets-password"
              inputName="password"
              placeholder="Enter your wallet password"
            />
            {(errors.password || passwordError) && (
              <FormErrorMessage>
                {errors.password?.message ?? passwordError}
              </FormErrorMessage>
            )}
          </Field.Root>
        </Dialog.Body>
        <Dialog.Footer>
          <Button
            className="inline-full"
            data-testid="wallet-secrets-unlock"
            disabled={!isValid}
            size="lg"
            type="submit"
          >
            Unlock secrets
          </Button>
        </Dialog.Footer>
      </form>
    </FormProvider>
  );
};
