import { Button, Field } from "@amami/components";
import {
  SOCIAL_PASSPHRASE_WORD_COUNT,
  isValidSocialPassphrase,
  normalizeSocialPassphrase,
} from "@amami/social-auth";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";

export const ExistingSocialPassphrase = ({
  isLoading = false,
  requireMasterPassword = false,
  onBack,
  onSubmit,
  submitLabel = "Recover accounts",
  backLabel = "Generate a new passphrase instead",
}: {
  isLoading?: boolean;
  requireMasterPassword?: boolean;
  onBack?: () => void;
  onSubmit: (values: { password?: string; passphrase: string }) => void | Promise<void>;
  submitLabel?: string;
  backLabel?: string;
}) => {
  const form = useForm<{ password?: string; passphrase: string }>({ mode: "onChange" });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={handleSubmit(({ password, passphrase }) =>
          onSubmit({ password, passphrase: normalizeSocialPassphrase(passphrase) })
        )}
        style={{ width: "100%" }}
      >
        {requireMasterPassword && (
          <Field.Root invalid={!!errors.password}>
            <PasswordInput
              inputName="password"
              label="Master Password"
              placeholder="Enter your master password"
              readOnly={isLoading}
              required="Master password is required"
            />
            {errors.password && <FormErrorMessage>{errors.password.message}</FormErrorMessage>}
          </Field.Root>
        )}

        <Field.Root
          className={requireMasterPassword ? "mbs-4" : undefined}
          invalid={!!errors.passphrase}
        >
          <PasswordInput
            data-testid="existing-social-passphrase"
            inputName="passphrase"
            label="Existing Social Passphrase"
            placeholder={`Enter your ${SOCIAL_PASSPHRASE_WORD_COUNT}-word social passphrase`}
            readOnly={isLoading}
            required="Social passphrase is required"
            validate={value =>
              isValidSocialPassphrase(value) ||
              `Enter all ${SOCIAL_PASSPHRASE_WORD_COUNT} words of your social passphrase`
            }
          />
          {errors.passphrase && <FormErrorMessage>{errors.passphrase.message}</FormErrorMessage>}
        </Field.Root>

        <Button
          className="mbs-5 inline-full"
          disabled={!isValid || isLoading}
          loading={isLoading}
          loadingText={submitLabel}
          size="lg"
          type="submit"
        >
          {submitLabel}
        </Button>

        {onBack && (
          <Button className="mbs-3 inline-full" onClick={onBack} type="button" variant="tertiary">
            {backLabel}
          </Button>
        )}
      </form>
    </FormProvider>
  );
};
