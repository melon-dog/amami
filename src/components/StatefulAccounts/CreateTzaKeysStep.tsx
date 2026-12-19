import { Button, Field } from "@amami/components";
import { DEFAULT_ADDRESS_LABEL } from "@amami/core";
import {
  generateTzaAccountMaterial,
  prepareTzaAccount,
  useAsyncActionHandler,
  useGetNextAvailableAccountLabels,
  useSaveTzaDraft,
  useValidateMasterPassword,
} from "@amami/state";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../hooks/useToast";
import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";
import { withKeyringBackupNotice } from "./keyringBackupNotice";

export const CreateTzaKeysStep = ({ onCreated }: { onCreated: () => void }) => {
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const saveDraft = useSaveTzaDraft();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      await validateMasterPassword?.(password);
      const material = await generateTzaAccountMaterial();
      const label = getNextAvailableAccountLabels(DEFAULT_ADDRESS_LABEL, 1, {
        numbered: true,
      })[0];
      const prepared = await prepareTzaAccount({ material, label, password });
      saveDraft(prepared);
      toast({
        description: withKeyringBackupNotice(
          "Encrypted tza draft saved for this network. Fund the address before initializing."
        ),
        status: "success",
      });
      onCreated();
    });

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-4 inline-full"
        onSubmit={handleSubmit(onSubmit)}
      >
        <p className="text-sm text-gray-400">
          A fresh keyring with an ML-DSA-44 default key and the mandatory
          SLH-DSA rescue key will be generated locally. The encrypted draft is
          saved to this wallet for the selected network before the address is
          shown, so you can close the app and resume after funding it.
        </p>
        <Field.Root invalid={!!errors.password}>
          <PasswordInput
            data-testid="password"
            inputName="password"
            placeholder="Wallet password"
          />
          {errors.password && (
            <FormErrorMessage>{errors.password.message}</FormErrorMessage>
          )}
        </Field.Root>
        <Button
          className="inline-full"
          data-testid="generate-tza-material"
          disabled={!isValid || isLoading}
          loading={isLoading}
          size="lg"
          type="submit"
        >
          Generate tza address
        </Button>
      </form>
    </FormProvider>
  );
};
