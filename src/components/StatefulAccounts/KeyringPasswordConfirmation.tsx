import { Button, Field } from "@amami/components";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";

export const KeyringPasswordConfirmation = ({
  title,
  confirmLabel,
  testId,
  isLoading,
  onCancel,
  onConfirm,
}: {
  title: string;
  confirmLabel: string;
  testId: string;
  isLoading: boolean;
  onCancel: () => void;
  onConfirm: (password: string) => Promise<void>;
}) => {
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  return (
    <FormProvider {...form}>
      <form
        className="mbs-3 flex flex-col gap-3 rounded-md border border-orange/50 bg-gray-800 p-3"
        data-testid={testId}
        onSubmit={handleSubmit(({ password }) => onConfirm(password))}
      >
        <p className="m-0 text-sm text-gray-200">{title}</p>
        <Field.Root invalid={!!errors.password}>
          <PasswordInput
            data-testid="keyring-confirm-password"
            inputName="password"
            placeholder="Enter your password"
          />
          {errors.password && (
            <FormErrorMessage>{errors.password.message}</FormErrorMessage>
          )}
        </Field.Root>
        <div className="flex gap-2">
          <Button
            className="flex-1"
            onClick={onCancel}
            size="sm"
            type="button"
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            className="flex-1"
            data-testid={`${testId}-confirm`}
            disabled={!isValid || isLoading}
            loading={isLoading}
            size="sm"
            type="submit"
            variant="warning"
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
};
