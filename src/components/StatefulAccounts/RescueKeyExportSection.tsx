import { Button, ButtonLink, Field, Textarea } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring, createRescueKeyExportFromSecretKey } from "@amami/pq-crypto";
import { useAsyncActionHandler, useGetKeyringSecretKey } from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";

type ExportFormValues = { masterPassword: string; exportPassword: string };

export const RescueKeyExportSection = ({
  account,
  keyring,
}: {
  account: ImplicitAccount;
  keyring: Keyring;
}) => {
  const getKeyringSecretKey = useGetKeyringSecretKey();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const [exportJson, setExportJson] = useState<string>();
  const form = useForm<ExportFormValues>({
    mode: "onTouched",
    defaultValues: { masterPassword: "", exportPassword: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const rescueKey = keyring.keys.find(key => key.name === "rescue_key");

  const onExport = ({ masterPassword, exportPassword }: ExportFormValues) =>
    handleAsyncAction(async () => {
      if (!rescueKey) {
        throw new Error("This account has no rescue key.");
      }
      const secretKey = await getKeyringSecretKey(
        account,
        "rescue_key",
        masterPassword
      );
      const exported = await createRescueKeyExportFromSecretKey({
        secretKey,
        publicKey: rescueKey.publicKey,
        password: exportPassword,
        label: `${account.label} rescue key`,
      });
      setExportJson(JSON.stringify(exported, null, 2));
    });

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-3"
        data-testid="rescue-key-export-form"
        onSubmit={handleSubmit(onExport)}
      >
        <h3 className="m-0 text-sm font-semibold text-gray-200">Export rescue key</h3>
        <p className="m-0 text-xs text-gray-400">
          The rescue key is encrypted offline with a separate export password.
        </p>
        <Field.Root invalid={!!errors.masterPassword}>
          <PasswordInput
            data-testid="rescue-master-password"
            inputName="masterPassword"
            label="Wallet password"
            placeholder="Unlock the rescue key"
          />
          {errors.masterPassword && (
            <FormErrorMessage>{errors.masterPassword.message}</FormErrorMessage>
          )}
        </Field.Root>
        <Field.Root invalid={!!errors.exportPassword}>
          <PasswordInput
            data-testid="rescue-export-password"
            inputName="exportPassword"
            label="Export password"
            placeholder="Encrypt the backup file"
          />
          {errors.exportPassword && (
            <FormErrorMessage>{errors.exportPassword.message}</FormErrorMessage>
          )}
        </Field.Root>
        <Button
          data-testid="export-rescue-key"
          disabled={!isValid || isLoading}
          loading={isLoading}
          size="sm"
          type="submit"
        >
          Create rescue key backup
        </Button>
        {exportJson && (
          <div className="flex flex-col gap-2">
            <Textarea
              className="min-block-32 font-mono text-xs"
              data-testid="rescue-key-export-json"
              readOnly
              value={exportJson}
            />
            <ButtonLink
              className="inline-full"
              data-testid="download-rescue-key"
              download="AmamiRescueKey.json"
              href={`data:application/json;charset=utf-8,${encodeURIComponent(exportJson)}`}
              size="sm"
              variant="tertiary"
            >
              Download rescue key backup
            </ButtonLink>
          </div>
        )}
      </form>
    </FormProvider>
  );
};
