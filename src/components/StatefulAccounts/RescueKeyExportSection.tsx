import { Button, ButtonLink, Field, Textarea } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import { useAsyncActionHandler, useGetKeyringSecretKey } from "@amami/state";
import { createKeyringKeyExportFromSecretKey } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";
import { Select } from "../Select";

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
  const [selectedKeyName, setSelectedKeyName] = useState(
    keyring.keys.find(key => key.name === "rescue_key")?.name ??
      (keyring.keys.length > 0 ? keyring.keys[0].name : "")
  );
  const [exportJson, setExportJson] = useState<string>();
  const [exportedKeyName, setExportedKeyName] = useState<string>();
  const form = useForm<ExportFormValues>({
    mode: "onTouched",
    defaultValues: { masterPassword: "", exportPassword: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const selectedKey: (typeof keyring.keys)[number] | undefined =
    keyring.keys.find(key => key.name === selectedKeyName) ??
    keyring.keys.find(key => key.name === "rescue_key") ??
    (keyring.keys.length > 0 ? keyring.keys[0] : undefined);

  const onExport = ({ masterPassword, exportPassword }: ExportFormValues) =>
    handleAsyncAction(async () => {
      if (!selectedKey) {
        throw new CustomError("This account has no keyring keys to export.");
      }
      const secretKey = await getKeyringSecretKey(
        account,
        selectedKey.name,
        masterPassword
      );
      const exported = await createKeyringKeyExportFromSecretKey({
        secretKey,
        scheme: selectedKey.scheme,
        publicKey: selectedKey.publicKey,
        password: exportPassword,
        label:
          selectedKey.name === "rescue_key"
            ? `${account.label} rescue key`
            : `${account.label} ${selectedKey.name} key`,
      });
      setExportJson(JSON.stringify(exported, null, 2));
      setExportedKeyName(selectedKey.name);
    });

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-3"
        data-testid="rescue-key-export-form"
        onSubmit={handleSubmit(onExport)}
      >
        <h3 className="m-0 text-sm font-semibold text-gray-200">Export key backup</h3>
        <p className="m-0 text-xs text-gray-400">
          The selected keyring key is encrypted offline with a separate export password.
        </p>
        {selectedKey && (
          <Select
            onChange={setSelectedKeyName}
            options={keyring.keys.map(key => ({
              value: key.name,
              label: `${key.name} (${key.scheme})`,
            }))}
            selected={{
              value: selectedKey.name,
              label: `${selectedKey.name} (${selectedKey.scheme})`,
            }}
            testId="keyring-export-key-select"
          />
        )}
        <Field.Root invalid={!!errors.masterPassword}>
          <PasswordInput
            data-testid="rescue-master-password"
            inputName="masterPassword"
            label="Wallet password"
            placeholder="Unlock the selected key"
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
          Create key backup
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
              download={
                exportedKeyName === "rescue_key" || !exportedKeyName
                  ? "AmamiRescueKey.json"
                  : `AmamiKeyringKey-${exportedKeyName}.json`
              }
              href={`data:application/json;charset=utf-8,${encodeURIComponent(exportJson)}`}
              size="sm"
              variant="tertiary"
            >
              Download key backup
            </ButtonLink>
          </div>
        )}
      </form>
    </FormProvider>
  );
};
