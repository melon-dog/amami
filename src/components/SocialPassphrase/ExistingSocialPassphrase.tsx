import { Button, Field } from "@amami/components";
import { SOCIAL_PASSPHRASE_WORD_COUNT, normalizeSocialPassphrase } from "@amami/social-auth";
import { wordlists } from "bip39";
import { type ClipboardEvent } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../hooks/useToast";
import { FormErrorMessage } from "../FormErrorMessage";
import { MnemonicWordsGrid } from "../MnemonicWordsGrid/MnemonicWordsGrid";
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
  const toast = useToast();
  const form = useForm<Record<string, string>>({ mode: "onChange" });
  const {
    handleSubmit,
    setValue,
    trigger,
    formState: { errors, isValid },
  } = form;

  const pasteWords = async (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    try {
      const text = event.clipboardData.getData("text") || (await navigator.clipboard.readText());
      const words = text.trim().split(/\s+/).filter(Boolean);
      if (words.length !== SOCIAL_PASSPHRASE_WORD_COUNT) {
        toast({
          description: `Enter all ${SOCIAL_PASSPHRASE_WORD_COUNT} words of your social passphrase`,
          status: "error",
        });
        return;
      }

      words.forEach((word, index) =>
        setValue(`word${index}`, word, { shouldValidate: true })
      );
      await trigger();
    } catch {
      // The clipboard may be unavailable; the user can still type the words.
    }
  };

  return (
    <FormProvider {...form}>
      <form
        onSubmit={handleSubmit(data => {
          const words = Array.from(
            { length: SOCIAL_PASSPHRASE_WORD_COUNT },
            (_, index) => data[`word${index}`].trim()
          );
          return onSubmit({
            password: data.password,
            passphrase: normalizeSocialPassphrase(words.join(" ")),
          });
        })}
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

        <div data-testid="social-passphrase-words">
          <MnemonicWordsGrid
            className={requireMasterPassword ? "mbs-4" : undefined}
            inputProps={{
              onPaste: event => {
                void pasteWords(event);
              },
            }}
            validate={value => wordlists.english.includes(value.trim()) || "Invalid word"}
            wordCount={SOCIAL_PASSPHRASE_WORD_COUNT}
          />
        </div>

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
