import { Button, Dialog, Field, Input } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  type Keyring,
  type SchemeId,
  decodeSecretKey,
  encodePublicKey,
} from "@amami/pq-crypto";
import {
  accountsActions,
  useAppDispatch,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import { getPublicKeyPairFromSk } from "@amami/tezos";
import { encrypt } from "@amami/crypto";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { findDerivedRescueKey } from "./rescueKeyDerivation";
import { useToast } from "../../hooks/useToast";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const pqSchemeOf = (secretKey: string): SchemeId | undefined => {
  if (secretKey.startsWith("mdsk")) {
    return "ml-dsa-44";
  }
  if (secretKey.startsWith("SLsk")) {
    return "slh-dsa-sha2-128s";
  }
  return undefined;
};

/** Public key encoded by a stored private key, for any supported scheme. */
const publicKeyOf = async (secretKey: string): Promise<string> => {
  const scheme = pqSchemeOf(secretKey);
  if (!scheme) {
    const { pk } = await getPublicKeyPairFromSk(secretKey);
    return pk;
  }
  const { pk } = decodeSecretKey(scheme, secretKey);
  return encodePublicKey(scheme, pk);
};

/**
 * Re-attaches a written-down private key to an existing on-chain keyring entry
 * (no chain operation). Only the encrypted secret is stored locally.
 */
export const KeyringRestoreKeyModal = ({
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
  const validateMasterPassword = useValidateMasterPassword();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();
  const form = useForm<{ secretKey: string; password: string }>({
    mode: "onTouched",
    defaultValues: { secretKey: "", password: "" },
  });
  const {
    handleSubmit,
    register,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({
    secretKey,
    password,
  }: {
    secretKey: string;
    password: string;
  }) => {
    setIsLoading(true);
    setError(undefined);
    try {
      await validateMasterPassword?.(password);
      const publicKey = await publicKeyOf(secretKey.trim());
      const entry = keyring.keys.find(key => key.publicKey === publicKey);
      if (!entry) {
        throw new Error(
          "This key does not belong to this account's keyring."
        );
      }
      const encryptedSecretKey = await encrypt(secretKey.trim(), password);
      dispatch(
        accountsActions.addKeyringSecretKey({
          networkName: network.name,
          pkh: account.address.pkh,
          keyName: entry.name,
          encryptedSecretKey,
        })
      );
      toast({
        description: `Secret for "${entry.name}" restored on this device.`,
        status: "success",
      });
      onClose();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setIsLoading(false);
    }
  };

  const onDeriveFromSeed = async () => {
    if (account.type !== "mnemonic") {
      return;
    }
    const password = form.getValues("password");
    if (!password) {
      setError("Enter your password to derive the rescue key.");
      return;
    }
    setIsLoading(true);
    setError(undefined);
    try {
      const mnemonic = await getDecryptedMnemonic(account, password);
      const derived = findDerivedRescueKey({
        mnemonic,
        accountPkh: account.address.pkh,
        publicKeys: keyring.keys.map(key => key.publicKey),
      });
      if (!derived) {
        throw new Error(
          "This seed does not match any key of this account's keyring."
        );
      }
      const entry = keyring.keys.find(
        key => key.publicKey === derived.publicKey
      );
      if (!entry) {
        throw new Error("This key does not belong to this account's keyring.");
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
      toast({
        description: `Secret for "${entry.name}" derived and stored on this device.`,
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
          <Dialog.Content data-testid="keyring-restore-key-modal" size="md">
            <Dialog.CloseTrigger aria-label="Close" />
            <form onSubmit={handleSubmit(onSubmit)}>
              <ModalHeader
                className="mbe-6"
                icon={<KeyIcon className="block-6 inline-6" />}
                subtitle="Paste a private key that belongs to this account's keyring to store it on this device."
                title="Restore key"
              />
              <Dialog.Body>
                <Field.Root invalid={!!errors.secretKey}>
                  <Input
                    autoComplete="off"
                    placeholder="Private key"
                    type="password"
                    {...register("secretKey", {
                      required: "Private key is required",
                    })}
                  />
                  {errors.secretKey && (
                    <FormErrorMessage>{errors.secretKey.message}</FormErrorMessage>
                  )}
                </Field.Root>
                <Field.Root className="mbs-4" invalid={!!errors.password}>
                  <PasswordInput
                    data-testid="keyring-restore-password"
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
                    data-testid="keyring-restore-error"
                  >
                    {error}
                  </p>
                )}
                {account.type === "mnemonic" && (
                  <Button
                    className="mbs-3 inline-full"
                    data-testid="derive-rescue-key"
                    disabled={isLoading}
                    onClick={onDeriveFromSeed}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Derive rescue key from seed
                  </Button>
                )}
              </Dialog.Body>
              <Dialog.Footer>
                <Button
                  className="inline-full"
                  data-testid="keyring-restore-submit"
                  disabled={!isValid || isLoading}
                  loading={isLoading}
                  size="lg"
                  type="submit"
                >
                  Restore key
                </Button>
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    </FormProvider>
  );
};
