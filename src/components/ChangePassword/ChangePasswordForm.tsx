import { Button, Dialog, Field, useDynamicModalContext } from "@amami/components";
import { changeMnemonicPassword, useAppDispatch, useAsyncActionHandler } from "@amami/state";

import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../hooks/useToast";
import { persistor } from "../../utils/persistor";
import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";

type ChangePasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
};

export const ChangePasswordForm = () => {
  const { onClose } = useDynamicModalContext();
  const form = useForm<ChangePasswordFormValues>({ mode: "all" });
  const toast = useToast();
  const dispatch = useAppDispatch();
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();
  const {
    handleSubmit,
    formState: { isValid, errors },
    getValues,
  } = form;

  const onSubmit = async ({
    currentPassword,
    newPassword,
    newPasswordConfirmation,
  }: ChangePasswordFormValues) => {
    if (currentPassword === newPassword || newPassword !== newPasswordConfirmation) {
      return;
    }

    return handleAsyncAction(async () => {
      await dispatch(changeMnemonicPassword({ currentPassword, newPassword })).unwrap();
      await persistor.flush();
      toast({ description: "Password updated", status: "success" });
      onClose();
    });
  };

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="bg-gray-700" data-testid="change-password-modal">
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.CloseTrigger aria-label="Close" />

            <Dialog.Header className="text-center">
              <h2 className="font-semibold">Change Password</h2>
            </Dialog.Header>
            <Dialog.Body>
              <Field.Root className="mbs-8" invalid={!!errors.currentPassword}>
                <PasswordInput
                  data-testid="current-password"
                  inputName="currentPassword"
                  label="Current Password"
                  placeholder="Enter your current password"
                  required="Current password is required"
                />
                {errors.currentPassword && (
                  <FormErrorMessage data-testid="current-password-error">
                    {errors.currentPassword.message}
                  </FormErrorMessage>
                )}
              </Field.Root>

              <Field.Root className="my-6" invalid={!!errors.newPassword}>
                <PasswordInput
                  data-testid="new-password"
                  inputName="newPassword"
                  isStrengthCheckEnabled
                  label="New Password"
                  placeholder="Enter new password"
                  required="New password is required"
                  validate={(val: string) =>
                    getValues("currentPassword") !== val ||
                    "Cannot be the same as the current password"
                  }
                />
                {errors.newPassword && (
                  <FormErrorMessage data-testid="new-password-error">
                    {errors.newPassword.message}
                  </FormErrorMessage>
                )}
              </Field.Root>

              <Field.Root className="mbs-3" invalid={!!errors.newPasswordConfirmation}>
                <PasswordInput
                  data-testid="new-password-confirmation"
                  inputName="newPasswordConfirmation"
                  label="Confirm New Password"
                  placeholder="Confirm new password"
                  required="Confirmation is required"
                  validate={(val: string) =>
                    getValues("newPassword") === val || "Your new passwords do not match"
                  }
                />

                {errors.newPasswordConfirmation && (
                  <FormErrorMessage data-testid="new-password-confirmation-error">
                    {errors.newPasswordConfirmation.message}
                  </FormErrorMessage>
                )}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <Button
                className="inline-full"
                disabled={!isValid}
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Update Password
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
