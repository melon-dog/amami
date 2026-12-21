import { Button, Dialog, Field } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import {
  accountsActions,
  useAppDispatch,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import { encrypt } from "@amami/crypto";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { usePqKeyDerivation } from "./usePqKeyDerivation";
import { useToast } from "../../hooks/useToast";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Re-derives the missing keyring secrets (rescue included) from the account seed phrase. */
export const KeyringRecoverRescueModal = ({
  account,
  keyring,
  onClose,
}: {
  account: ImplicitAccount;
  keyring: Keyring;
  onClose: () => void;
}) => {
  const network = useSelectedNetwork();
  const dispatch = useAppDispatch();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const rescueKeyDerivation = usePqKeyDerivation();
  const validateMasterPassword = useValidateMasterPassword();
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
      const derivedKeys = rescueKeyDerivation.matchDerivedKeys({
        mnemonic,
        seedFingerPrint: account.seedFingerPrint,
        pkh: account.address.pkh,
        publicKeys: keyring.keys.map(key => key.publicKey),
      });
      if (derivedKeys.length === 0) {
        throw new Error(
          "This seed does not match any key of this account's keyring."
        );
      }
      let recovered = 0;
      for (const derived of derivedKeys) {
        const entry = keyring.keys.find(
          key => key.publicKey === derived.publicKey
        );
        if (!entry) {
          continue;
        }
        const encryptedSecretKey = await encrypt(derived.secretKey, password);
        dispatch(
          accountsActions.addKeyringSecretKey({
            networkName: network.name,
            pkh: account.address.pkh,
            keyName: entry.name,
            encryptedSecretKey,
          })
        );
        recovered += 1;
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
      <Dialog.Root open onOpenChange={({ open }) => !open && onClose()}>
        <Dialog.Positioner>
          <Dialog.Content data-testid="keyring-recover-rescue-modal" size="md">
            <Dialog.CloseTrigger aria-label="Close" />
            <form onSubmit={handleSubmit(onSubmit)}>
              <ModalHeader
                className="mbe-6"
                icon={<KeyIcon className="block-6 inline-6" />}
                subtitle="Derive the missing keyring secrets from your seed phrase. They are stored on this device only; your keyring does not change."
                title="Recover keys"
              />
              <Dialog.Body>
                <Field.Root invalid={!!errors.password}>
                  <PasswordInput
                    data-testid="keyring-recover-password"
                    inputName="password"
                    placeholder="Enter your password"
                  />
                  {errors.password && (
                    <FormErrorMessage>{errors.password.message}</FormErrorMessage>
                  )}
                </Field.Root>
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
