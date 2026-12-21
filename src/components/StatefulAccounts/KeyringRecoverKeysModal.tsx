import { Button, Dialog, Field } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import {
  type DerivedPqKey,
  type RootState,
  accountsActions,
  derivedPqKeysOf,
  useAppDispatch,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import { encrypt } from "@amami/crypto";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useStore } from "react-redux";

import { KeyIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { PqScanProgress } from "./PqScanProgress";
import { deriveKeyringKey, deriveRescueKey } from "./pqKeyDerivation";
import { type RescueKeyMaterial } from "./rescueKeyInput";
import { usePqKeyDiscovery } from "./usePqKeyDiscovery";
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
  const network = useSelectedNetwork();
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const validateMasterPassword = useValidateMasterPassword();
  const { scan, progress } = usePqKeyDiscovery();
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

  const materialFor = (
    mnemonic: string,
    match: DerivedPqKey
  ): RescueKeyMaterial =>
    match.role === "rescue"
      ? deriveRescueKey({
          mnemonic,
          accountIndex: match.accountIndex,
          keyIndex: match.keyIndex,
        })
      : deriveKeyringKey({
          mnemonic,
          accountIndex: match.accountIndex,
          scheme: match.scheme,
          keyIndex: match.keyIndex,
        });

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
      const cache = derivedPqKeysOf(
        store.getState().settings,
        account.seedFingerPrint
      );
      const nameByPublicKey = new Map(
        keyring.keys.map(key => [key.publicKey, key.name])
      );
      const matches = cache.filter(match =>
        nameByPublicKey.has(match.publicKey)
      );
      if (matches.length === 0) {
        throw new Error(
          "This seed does not match any key of this account's keyring."
        );
      }
      let recovered = 0;
      for (const match of matches) {
        const keyName = nameByPublicKey.get(match.publicKey)!;
        const material = materialFor(mnemonic, match);
        const encryptedSecretKey = await encrypt(material.secretKey, password);
        dispatch(
          accountsActions.addKeyringSecretKey({
            networkName: network.name,
            pkh: account.address.pkh,
            keyName,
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
