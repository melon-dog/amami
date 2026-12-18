import { Button, Field, Input } from "@amami/components";
import { type AccountKeyScheme, isValidKeyName } from "@amami/pq-crypto";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { Select } from "../Select";
import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";
import { KEYRING_SCHEME_OPTIONS } from "./schemeOptions";

type AddKeyFormValues = { name: string; password: string };

export const AddKeyringKeyForm = ({
  existingNames,
  isLoading,
  onSubmit,
}: {
  existingNames: string[];
  isLoading: boolean;
  onSubmit: (input: {
    name: string;
    scheme: AccountKeyScheme;
    password: string;
  }) => Promise<void>;
}) => {
  const [scheme, setScheme] = useState<AccountKeyScheme>("ed25519");
  const form = useForm<AddKeyFormValues>({
    mode: "onTouched",
    defaultValues: { name: "", password: "" },
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = form;

  const submit = async ({ name, password }: AddKeyFormValues) =>
    onSubmit({ name: name.trim(), scheme, password }).then(() => reset());

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-3"
        data-testid="add-keyring-key-form"
        onSubmit={handleSubmit(submit)}
      >
        <h3 className="m-0 text-sm font-semibold text-gray-200">Add key</h3>
        <Field.Root invalid={!!errors.name}>
          <label className="mbe-1 block text-xs text-gray-400" htmlFor="key-name">
            Key name
          </label>
          <Input
            data-testid="keyring-key-name"
            id="key-name"
            placeholder="e.g. pq"
            {...register("name", {
              validate: value => {
                const trimmed = value.trim();
                if (!isValidKeyName(trimmed)) {
                  return "Use 1-31 characters from a-z, A-Z, 0-9, _ or -";
                }
                if (existingNames.includes(trimmed)) {
                  return "A key with this name already exists";
                }
                return true;
              },
            })}
          />
          {errors.name && (
            <FormErrorMessage data-testid="keyring-key-name-error">
              {errors.name.message}
            </FormErrorMessage>
          )}
        </Field.Root>
        <div>
          <label className="mbe-1 block text-xs text-gray-400" htmlFor="key-scheme">
            Scheme
          </label>
          <Select
            onChange={value => setScheme(value as AccountKeyScheme)}
            options={KEYRING_SCHEME_OPTIONS}
            selected={
              KEYRING_SCHEME_OPTIONS.find(option => option.value === scheme) ??
              KEYRING_SCHEME_OPTIONS[0]
            }
            testId="keyring-key-scheme"
          />
        </div>
        <Field.Root invalid={!!errors.password}>
          <PasswordInput
            data-testid="keyring-key-password"
            inputName="password"
            label="Password"
            placeholder="Enter your password"
          />
          {errors.password && (
            <FormErrorMessage>{errors.password.message}</FormErrorMessage>
          )}
        </Field.Root>
        <Button
          data-testid="add-keyring-key-submit"
          disabled={!isValid || isLoading}
          loading={isLoading}
          size="sm"
          type="submit"
        >
          Add key
        </Button>
      </form>
    </FormProvider>
  );
};
