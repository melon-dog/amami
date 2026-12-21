import { Button, Dialog, Field } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import {
  useGetDecryptedMnemonic,
  useValidateMasterPassword,
} from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { PqScanProgress } from "./PqScanProgress";
import { usePqKeyDiscovery } from "./usePqKeyDiscovery";
import { useSeedKeyRecovery } from "./useSeedKeyRecovery";
import { useToast } from "../../hooks/useToast";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * Re-derives the missing keyring secrets (rescue included) from the account
 * seed: first caches every derived key, then matches them with the on-chain
 * keyring and stores the secrets found.
 */
export const KeyringRecoverKeysModal = ({
  account,
  keyring,
  onClose,
}: {
  account: ImplicitAccount;
  keyring: Keyring;
  onClose: () => void;
}) => {
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const validateMasterPassword = useValidateMasterPassword();
  const { scan, progress } = usePqKeyDiscovery();
  const recoverMatchedKeys = useSeedKeyRecovery();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({ password }: { password: string }) => {
    if (account.type !== "mnemonic") {
      return;
    }
    setIsLoading(true);
    setError(undefined);
    try {
      await validateMasterPassword?.(password);
      const mnemonic = await getDecryptedMnemonic(account, password);
      await scan({ mnemonic, seedFingerPrint: account.seedFingerPrint });
      const { matched, recovered } = await recoverMatchedKeys({
        mnemonic,
        seedFingerPrint: account.seedFingerPrint,
        password,
        keyrings: { [account.address.pkh]: keyring },
      });
      if (matched === 0) {
        throw new Error(
          "This seed does not match any key of this account's keyring."
        );
      }
      toast({
        description: `${recovered} key secret(s) recovered from your seed.`,
        status: "success",
      });
      onClose();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormProvider {...form}>
      <Dialog.Root open onOpenChange={({ open }) => !open && !isLoading && onClose()}>
        <Dialog.Positioner>
          <Dialog.Content data-testid="keyring-recover-rescue-modal" size="md">
            <Dialog.CloseTrigger aria-label="Close" disabled={isLoading} />
            <form onSubmit={handleSubmit(onSubmit)}>
              <ModalHeader
                className="mbe-6"
                icon={<KeyIcon className="block-6 inline-6" />}
                subtitle="Derive the missing keyring secrets from your seed phrase. They are stored on this device only; your keyring does not change."
                title="Recover keys"
              />
              <Dialog.Body>
                {isLoading ? (
                  <PqScanProgress progress={progress} />
                ) : (
                  <Field.Root invalid={!!errors.password}>
                    <PasswordInput
                      data-testid="keyring-recover-password"
                      inputName="password"
                      placeholder="Enter your password"
                    />
                    {errors.password && (
                      <FormErrorMessage>
                        {errors.password.message}
                      </FormErrorMessage>
                    )}
                  </Field.Root>
                )}
                {error && (
                  <p
                    className="mbs-3 text-xs text-orange-light"
                    data-testid="keyring-recover-error"
                  >
                    {error}
                  </p>
                )}
              </Dialog.Body>
              <Dialog.Footer>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={isLoading}
                    onClick={onClose}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    data-testid="keyring-recover-submit"
                    disabled={!isValid || isLoading}
                    loading={isLoading}
                    size="sm"
                    type="submit"
                  >
                    Recover key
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
