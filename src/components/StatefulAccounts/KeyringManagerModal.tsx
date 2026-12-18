import { Button, Dialog, Separator } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  KEYRING_FULL_ERROR,
  type Keyring,
  MAX_KEYRING_ENTRIES,
} from "@amami/pq-crypto";
import {
  generateViennaKeyMaterial,
  useAsyncActionHandler,
  useGetKeyringSecretKey,
  useSaveAccountKeyring,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import {
  type KeyringSecretEntry,
  type ViennaKeyScheme,
  submitKeyringChangeOperation,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";
import { useState } from "react";

import { KeyIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { ModalHeader } from "../ModalHeader";
import { AddKeyringKeyForm } from "./AddKeyringKeyForm";
import { KeyringKeyList } from "./KeyringKeyList";
import { KeyringPasswordConfirmation } from "./KeyringPasswordConfirmation";
import { RescueKeyExportSection } from "./RescueKeyExportSection";
import { RotateDefaultKeySection } from "./RotateDefaultKeySection";

export const KeyringManagerModal = ({ account }: { account: ImplicitAccount }) => {
  const network = useSelectedNetwork();
  const getKeyringSecretKey = useGetKeyringSecretKey();
  const saveAccountKeyring = useSaveAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [keyring, setKeyring] = useState<Keyring>(
    account.keyring ?? { keys: [] }
  );
  const [pendingRemove, setPendingRemove] = useState<string>();
  const [isRotatingRescueKey, setIsRotatingRescueKey] = useState(false);
  const defaultEntry = keyring.keys.find(key => key.name === "default");

  const signerConfig = async (password: string) => {
    if (!defaultEntry) {
      throw new CustomError('The keyring has no "default" key.');
    }
    return {
      keyName: "default",
      scheme: defaultEntry.scheme as ViennaKeyScheme,
      secretKey: await getKeyringSecretKey(account, "default", password),
    };
  };

  const onAddKey = ({
    name,
    scheme,
    password,
  }: {
    name: string;
    scheme: Parameters<typeof generateViennaKeyMaterial>[1];
    password: string;
  }) =>
    handleAsyncAction(async () => {
      if (keyring.keys.length >= MAX_KEYRING_ENTRIES) {
        throw new CustomError(KEYRING_FULL_ERROR);
      }
      await validateMasterPassword?.(password);
      const newKey = await generateViennaKeyMaterial(name, scheme);
      const signer = await signerConfig(password);
      const toolkit = new TezosToolkit(network.rpcUrl);
      const submitted = await submitKeyringChangeOperation({
        rpc: toolkit.rpc,
        source: account.address.pkh,
        keyring,
        signer,
        change: { kind: "add_key", key: newKey },
      });
      await waitForViennaOperation(toolkit.rpc, submitted.opHash);
      const updated: Keyring = {
        keys: [
          { name, scheme, publicKey: newKey.publicKey },
          ...keyring.keys,
        ],
      };
      await saveAccountKeyring({
        pkh: account.address.pkh,
        keyring: updated,
        password,
        addedSecrets: { [name]: newKey.secretKey },
      });
      setKeyring(updated);
      toast({ description: "Key added to keyring.", status: "success" });
    });

  const onConfirmRemove = (keyName: string, password: string) =>
    handleAsyncAction(async () => {
      await validateMasterPassword?.(password);
      const signer = await signerConfig(password);
      const toolkit = new TezosToolkit(network.rpcUrl);
      const submitted = await submitKeyringChangeOperation({
        rpc: toolkit.rpc,
        source: account.address.pkh,
        keyring,
        signer,
        change: { kind: "remove_key", keyName },
      });
      await waitForViennaOperation(toolkit.rpc, submitted.opHash);
      const updated: Keyring = {
        keys: keyring.keys.filter(key => key.name !== keyName),
      };
      await saveAccountKeyring({
        pkh: account.address.pkh,
        keyring: updated,
        password,
        removedKeyName: keyName,
      });
      setKeyring(updated);
      setPendingRemove(undefined);
      toast({ description: "Key removed from keyring.", status: "success" });
    });

  const onRotateRescueKey = (password: string) =>
    handleAsyncAction(async () => {
      await validateMasterPassword?.(password);
      if (!defaultEntry) {
        throw new CustomError('The keyring has no "default" key.');
      }
      const newRescueKey = await generateViennaKeyMaterial(
        "rescue_key",
        "slh-dsa-sha2-128s"
      );
      const entries: KeyringSecretEntry[] = [];
      for (const key of keyring.keys) {
        if (key.name === "rescue_key") {
          entries.push({
            name: key.name,
            scheme: key.scheme,
            publicKey: newRescueKey.publicKey,
            secretKey: newRescueKey.secretKey,
          });
        } else {
          entries.push({
            name: key.name,
            scheme: key.scheme,
            publicKey: key.publicKey,
            secretKey: await getKeyringSecretKey(account, key.name, password),
          });
        }
      }
      const defaultSecret = entries.find(entry => entry.name === "default")!.secretKey;
      const toolkit = new TezosToolkit(network.rpcUrl);
      const submitted = await submitKeyringChangeOperation({
        rpc: toolkit.rpc,
        source: account.address.pkh,
        keyring,
        signer: {
          keyName: "default",
          scheme: defaultEntry.scheme as ViennaKeyScheme,
          secretKey: defaultSecret,
        },
        change: { kind: "set_keys", keys: entries },
      });
      await waitForViennaOperation(toolkit.rpc, submitted.opHash);
      const updated: Keyring = {
        keys: keyring.keys.map(key =>
          key.name === "rescue_key"
            ? {
                name: "rescue_key",
                scheme: newRescueKey.scheme,
                publicKey: newRescueKey.publicKey,
              }
            : key
        ),
      };
      await saveAccountKeyring({
        pkh: account.address.pkh,
        keyring: updated,
        password,
        addedSecrets: { rescue_key: newRescueKey.secretKey },
      });
      setKeyring(updated);
      setIsRotatingRescueKey(false);
      toast({ description: "Rescue key rotated.", status: "success" });
    });

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<KeyIcon className="block-6 inline-6" />}
          subtitle={`Stateful account keyring for ${account.label}`}
          title="Manage keyring"
        />
        <Dialog.Body className="mbs-6 overflow-y-auto min-block-0">
          <div className="flex flex-col gap-5">
            <KeyringKeyList
              keyring={keyring}
              onRequestRemove={keyName => setPendingRemove(keyName)}
            />
            {pendingRemove && (
              <KeyringPasswordConfirmation
                confirmLabel="Remove key"
                isLoading={isLoading}
                onCancel={() => setPendingRemove(undefined)}
                onConfirm={password => onConfirmRemove(pendingRemove, password)}
                testId="remove-keyring-key-confirmation"
                title={`Remove key ${pendingRemove} from the on-chain keyring?`}
              />
            )}
            <div className="flex justify-end">
              <Button
                data-testid="rotate-rescue-key"
                onClick={() => {
                  setPendingRemove(undefined);
                  setIsRotatingRescueKey(value => !value);
                }}
                size="sm"
                variant="outline"
              >
                Rotate rescue key
              </Button>
            </div>
            {isRotatingRescueKey && (
              <KeyringPasswordConfirmation
                confirmLabel="Rotate rescue key"
                isLoading={isLoading}
                onCancel={() => setIsRotatingRescueKey(false)}
                onConfirm={onRotateRescueKey}
                testId="rotate-rescue-key-confirmation"
                title="Replace the rescue key using set_keys (provable with all keyring keys)?"
              />
            )}
            <RotateDefaultKeySection
              account={account}
              keyring={keyring}
              onRotated={setKeyring}
            />
            <Separator />
            <AddKeyringKeyForm
              existingNames={keyring.keys.map(key => key.name)}
              isLoading={isLoading}
              onSubmit={onAddKey}
            />
            <Separator />
            <RescueKeyExportSection account={account} keyring={keyring} />
          </div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
