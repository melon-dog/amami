import { Button, Dialog, Field, Textarea, useDynamicModalContext } from "@amami/components";
import { type AccountKeyScheme } from "@amami/pq-crypto";
import {
  useAddKeyringSecret,
  useAsyncActionHandler,
  useImplicitAccounts,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useValidateMasterPassword,
} from "@amami/state";
import { importKeyringKeyExport } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { ReloadIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

type ImportFormValues = {
  backup: string;
  exportPassword: string;
  walletPassword: string;
};

export const RescueKeyImportModal = () => {
  const { onClose } = useDynamicModalContext();
  const implicitAccounts = useImplicitAccounts();
  const network = useSelectedNetwork();
  const syncAccountKeyring = useSyncAccountKeyring();
  const addKeyringSecret = useAddKeyringSecret();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [imported, setImported] = useState<{
    publicKey: string;
    secretKey: string;
    scheme: AccountKeyScheme;
  }>();
  const form = useForm<ImportFormValues>({
    mode: "onTouched",
    defaultValues: { backup: "", exportPassword: "", walletPassword: "" },
  });
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isValid },
  } = form;

  const onValidate = ({
    backup,
    exportPassword,
  }: ImportFormValues) =>
    handleAsyncAction(async () => {
      const result = await importKeyringKeyExport(backup, exportPassword);
      await Promise.all(
        implicitAccounts.map(account =>
          syncAccountKeyring(account, network).catch(() => undefined)
        )
      );
      setImported({
        publicKey: result.publicKey,
        secretKey: result.secretKey,
        scheme: result.scheme,
      });
      toast({ description: "Key backup decrypted.", status: "success" });
    });

  const matchingAccounts = imported
    ? implicitAccounts.flatMap(account => {
        const key = account.keyring?.keys.find(
          entry =>
            entry.publicKey === imported.publicKey &&
            entry.scheme === imported.scheme
        );
        return key ? [{ account, keyName: key.name }] : [];
      })
    : [];

  const onRestore = (pkh: string, keyName: string) =>
    handleAsyncAction(async () => {
      if (!imported) {
        return;
      }
      const password = getValues("walletPassword");
      await validateMasterPassword?.(password);
      const account = implicitAccounts.find(item => item.address.pkh === pkh);
      if (!account) {
        throw new CustomError("The selected account no longer exists.");
      }
      const synced = await syncAccountKeyring(account, network);
      if (
        synced.status !== "synced" ||
        !synced.keyring.keys.some(
          key =>
            key.name === keyName &&
            key.publicKey === imported.publicKey &&
            key.scheme === imported.scheme
        )
      ) {
        throw new CustomError(
          "The account does not use this key on-chain on the selected network."
        );
      }
      await addKeyringSecret({
        pkh,
        keyName,
        secretKey: imported.secretKey,
        password,
      });
      toast({ description: `Key "${keyName}" restored.`, status: "success" });
      onClose();
    });

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            icon={<ReloadIcon className="block-6 inline-6" />}
            subtitle="Decrypt an offline key backup and verify its public key."
            title="Import key backup"
          />
          <form onSubmit={handleSubmit(onValidate)}>
            <Dialog.Body className="mbs-6 overflow-y-auto min-block-0">
              <Field.Root invalid={!!errors.backup}>
                <label className="mbe-1 block text-xs text-gray-400" htmlFor="backup">
                  Key backup JSON
                </label>
                <Textarea
                  className="font-mono text-xs min-block-32"
                  data-testid="rescue-import-json"
                  id="backup"
                  placeholder='{"version":1,...}'
                  {...register("backup", { required: "Backup JSON is required" })}
                />
                {errors.backup && (
                  <FormErrorMessage>{errors.backup.message}</FormErrorMessage>
                )}
              </Field.Root>
              <Field.Root className="mbs-4" invalid={!!errors.exportPassword}>
                <PasswordInput
                  data-testid="rescue-import-password"
                  inputName="exportPassword"
                  label="Backup password"
                  placeholder="Enter the backup password"
                />
                {errors.exportPassword && (
                  <FormErrorMessage>{errors.exportPassword.message}</FormErrorMessage>
                )}
              </Field.Root>
              <Button
                className="mbs-4 inline-full"
                data-testid="validate-rescue-import"
                disabled={!isValid || isLoading}
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Decrypt key backup
              </Button>
              {imported && (
                <div
                  className="mbs-4 rounded-md border border-gray-600 bg-gray-800 p-3"
                  data-testid="rescue-import-result"
                >
                  <p className="m-0 text-xs text-gray-400">
                    {imported.scheme === "slh-dsa-sha2-128s"
                      ? "Valid rescue key"
                      : `Valid key backup (${imported.scheme})`}
                  </p>
                  <p className="mbs-1 mb-0 font-mono text-xs break-all text-gray-100">
                    {imported.publicKey}
                  </p>
                  {matchingAccounts.length === 0 ? (
                    <p className="mbs-3 mb-0 text-xs text-gray-400">
                      No account in this wallet uses this key.
                    </p>
                  ) : (
                    <div className="mbs-3 flex flex-col gap-2">
                      <PasswordInput
                        data-testid="rescue-wallet-password"
                        inputName="walletPassword"
                        label="Wallet password"
                        placeholder="Unlock the wallet to restore it"
                      />
                      {matchingAccounts.map(({ account, keyName }) => (
                        <Button
                          data-testid={
                            keyName === "rescue_key"
                              ? `restore-rescue-key-${account.address.pkh}`
                              : `restore-keyring-key-${account.address.pkh}-${keyName}`
                          }
                          key={`${account.address.pkh}-${keyName}`}
                          onClick={() =>
                            onRestore(account.address.pkh, keyName)
                          }
                          size="sm"
                          type="button"
                          variant="tertiary"
                        >
                          Restore {keyName} to {account.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Dialog.Body>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
