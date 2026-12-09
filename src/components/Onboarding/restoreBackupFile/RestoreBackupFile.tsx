import { FormLabel } from "../../FormLabel";
import { useAsyncActionHandler, useRestoreBackup } from "@amami/state";
import { Button, Dialog, Field, Input } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { RotateIcon } from "../../../assets/icons";
import { PasswordInput } from "../../PasswordInput";
import { ModalContentWrapper } from "../ModalContentWrapper";

type FormFields = {
  password: string;
  file: FileList;
};

export const RestoreBackupFile = () => {
  const form = useForm<FormFields>({
    mode: "onTouched",
  });
  const {
    handleSubmit,
    register,
    formState: { errors, isValid },
  } = form;
  const { handleAsyncAction } = useAsyncActionHandler();
  const restoreBackup = useRestoreBackup();

  const onSubmit = ({ file }: FormFields) =>
    handleAsyncAction(async () => {
      const fileContent = await file[0].text();
      const backup = JSON.parse(fileContent);
      restoreBackup(backup);
    });

  return (
    <ModalContentWrapper
      icon={<RotateIcon />}
      subtitle="Select a JSON backup file and enter the master password you used to encrypt it."
      title="Restore from Backup"
    >
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
          <Dialog.Body>
            <Field.Root invalid={!!errors.file}>
              <FormLabel>Upload File</FormLabel>
              <div className="flex">
                <Input
                  data-testid="file-input"
                  {...register("file", { required: "File is required" })}

                  className="p-0.5"
                  accept=".json"
                  type="file"
                  variant="unstyled"
                />
              </div>
              {errors.file && (
                <Field.ErrorText data-testid="file-errors">{errors.file.message}</Field.ErrorText>
              )}
            </Field.Root>
            <Field.Root className="mbs-6">
              <PasswordInput
                data-testid="password-input"
                inputName="password"
                label="Your master password (if you have one)"
                required={false}
              />
            </Field.Root>
            <Button className="mbs-8 inline-full" disabled={!isValid} size="lg" type="submit">
              Import Wallet
            </Button>
          </Dialog.Body>
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
