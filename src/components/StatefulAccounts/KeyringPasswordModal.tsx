import { Button, Dialog, Field, PASSWORD_MODAL_SIZE } from "@amami/components";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { useHistoryBackDismiss } from "../../hooks/useHistoryBackDismiss";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";

export const KeyringPasswordModal = ({
  title,
  subtitle,
  confirmLabel,
  testId,
  requiresBackup,
  isLoading,
  onCancel,
  onConfirm,
}: {
  title: string;
  subtitle?: string;
  confirmLabel: string;
  testId: string;
  requiresBackup: boolean;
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

  useHistoryBackDismiss(() => {
    if (!isLoading) {
      onCancel();
    }
  });

  return (
    <FormProvider {...form}>
      <Dialog.Root
        onOpenChange={({ open }) => {
          if (!open && !isLoading) {
            onCancel();
          }
        }}
        open
      >
        <Dialog.Positioner data-testid={`${testId}-positioner`}>
          <Dialog.Content data-testid={testId} size={PASSWORD_MODAL_SIZE}>
            <Dialog.CloseTrigger aria-label="Close" disabled={isLoading} />
            <form onSubmit={handleSubmit(({ password }) => onConfirm(password))}>
              <ModalHeader
                className="mbe-6"
                icon={<KeyIcon className="block-6 inline-6" />}
                subtitle={subtitle}
                title={title}
              />
              <Dialog.Body>
                {requiresBackup && (
                  <p
                    className="
                      mbs-0 mbe-4 rounded-md border border-gray-700 bg-gray-800
                      p-3 text-xs text-gray-400
                    "
                    data-testid="keyring-backup-reminder"
                  >
                    {KEYRING_BACKUP_NOTICE}
                  </p>
                )}
                <Field.Root invalid={!!errors.password}>
                  <PasswordInput
                    autoFocus
                    data-testid="keyring-confirm-password"
                    inputName="password"
                    placeholder="Enter your password"
                  />
                  {errors.password && (
                    <FormErrorMessage>{errors.password.message}</FormErrorMessage>
                  )}
                </Field.Root>
              </Dialog.Body>
              <Dialog.Footer>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={isLoading}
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
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    </FormProvider>
  );
};
