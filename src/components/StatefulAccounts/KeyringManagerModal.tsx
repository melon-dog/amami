import { Button, Dialog, cn } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  KEYRING_FULL_ERROR,
  type Keyring,
  MAX_KEYRING_ENTRIES,
} from "@amami/pq-crypto";
import {
  useAsyncActionHandler,
  useValidateMasterPassword,
} from "@amami/state";
import { CustomError } from "@amami/utils";
import { useState } from "react";

import { KeyIcon } from "../../assets/icons";
import { useHasOverflowY } from "../../hooks/useHasOverflowY";
import { useToast } from "../../hooks/useToast";
import { ModalHeader } from "../ModalHeader";
import { getKeyringActionCopy } from "./keyringActionCopy";
import { type KeyringListAction } from "./keyringActions";
import { withKeyringBackupNotice } from "./keyringBackupNotice";
import { KeyringPasswordModal } from "./KeyringPasswordModal";
import {
  type SigningKeySource,
  SigningKeySourceSelector,
  type SpecificSigningKeyState,
} from "./SigningKeySourceSelector";
import { KeyringRecoverKeysModal } from "./KeyringRecoverKeysModal";
import { type RescueKeySource, RescueKeySourceSelector } from "./RescueKeySourceSelector";
import { KeyringRestoreKeyModal } from "./KeyringRestoreKeyModal";
import { type CustomRescueKeyState } from "./CustomRescueKeyField";import { KeyringSchemeList } from "./KeyringSchemeList";
import { KeyringSyncStatusBanners } from "./KeyringSyncStatus";
import { isPqScheme } from "./parseSigningKey";
import { type RescueKeyChoice, useKeyringMutations } from "./useKeyringMutations";
import { useKeyringSync } from "./useKeyringSync";

export const KeyringManagerModal = ({
  account,
}: {
  account: ImplicitAccount;
}) => {
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [keyring, setKeyring] = useState<Keyring>(
    account.keyring ?? { keys: [] }
  );
  const [pendingAction, setPendingAction] = useState<KeyringListAction>();
  const [customRescueKey, setCustomRescueKey] = useState<CustomRescueKeyState>({
    enabled: false,
  });
  const [rescueKeySource, setRescueKeySource] = useState<RescueKeySource>(
    account.type === "mnemonic" ? "seed" : "random"
  );
  const [signingKeySource, setSigningKeySource] =
    useState<SigningKeySource>("random");
  const [specificSigningKey, setSpecificSigningKey] =
    useState<SpecificSigningKeyState>({});
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [recoverOpen, setRecoverOpen] = useState(false);
  const { syncStatus, syncError, refreshKeyring } = useKeyringSync({
    account,
    setKeyring,
  });
  const mutations = useKeyringMutations({ account, keyring });
  const { hasOverflow, setNode } = useHasOverflowY<HTMLDivElement>(
    `${keyring.keys.length}:${syncStatus}`
  );

  const isSynced = syncStatus === "synced";
  const isReadOnly = account.type === "ledger";
  const isDisabled = !isSynced || isReadOnly;
  const actionCopy = getKeyringActionCopy(pendingAction);
  // A key derived from the seed needs no extra backup: the seed regenerates it.
  const isSeedSource =
    (pendingAction?.type === "add" && signingKeySource === "seed") ||
    (pendingAction?.type === "rotateRescue" && rescueKeySource === "seed");
  const requiresBackup = !!actionCopy?.requiresBackup && !isSeedSource;

  const onConfirmAction = (password: string) =>
    handleAsyncAction(async () => {
      if (!pendingAction) {
        return;
      }
      if (!isSynced) {
        throw new CustomError(
          "The on-chain keyring is not synchronized. Retry the sync before changing keys."
        );
      }
      if (
        pendingAction.type === "add" &&
        keyring.keys.length >= MAX_KEYRING_ENTRIES
      ) {
        throw new CustomError(KEYRING_FULL_ERROR);
      }
      await validateMasterPassword?.(password);
      let updated: Keyring;
      let message: string;
      switch (pendingAction.type) {
        case "add": {
          if (signingKeySource === "specific" && !specificSigningKey.key) {
            throw new CustomError("Paste the private key to add.");
          }
          updated = await mutations.addKey(pendingAction.scheme, password,
            signingKeySource === "specific"
              ? { source: "specific", key: specificSigningKey.key! }
              : { source: signingKeySource });
          message = `${pendingAction.scheme} key added to keyring.`;
          break;
        }
        case "remove":
          updated = await mutations.removeKey(pendingAction.keyName, password);
          message = "Key removed from keyring.";
          break;
        case "setDefault":
          updated = await mutations.setDefaultKey(
            pendingAction.keyName,
            password
          );
          message = "Key set as default.";
          break;
        case "rotateRescue": {
          const choice: RescueKeyChoice =
            rescueKeySource === "custom"
              ? { source: "custom", customKey: customRescueKey.key! }
              : { source: rescueKeySource };
          updated = await mutations.rotateRescueKey(password, choice);
          message = "Rescue key rotated.";
          break;
        }
      }
      setKeyring(updated);
      setPendingAction(undefined);
      setCustomRescueKey({ enabled: false });
      setRescueKeySource(account.type === "mnemonic" ? "seed" : "random");
      setSigningKeySource("random");
      setSpecificSigningKey({});
      await refreshKeyring(false).catch(() => undefined);
      toast({
        description: requiresBackup ? withKeyringBackupNotice(message) : message,
        status: "success",
      });
    });

  return (
    <>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            icon={<KeyIcon className="block-6 inline-6" />}
            subtitle={`Stateful account keyring for ${account.label}`}
            title="Manage keyring"
          />
          <Dialog.Body
            className={cn(
              `
                mbs-6 overflow-y-auto min-block-0
                motion-safe:transition-[padding-inline-end]
                motion-safe:duration-150
              `,
              hasOverflow && "pe-6"
            )}
            ref={setNode}
          >
            <div className="flex flex-col gap-5">
              <KeyringSyncStatusBanners
                hasCachedKeyring={keyring.keys.length > 0}
                isReadOnly={isReadOnly}
                onRetry={() =>
                  void refreshKeyring().catch(() => undefined)
                }
                syncError={syncError}
                syncStatus={syncStatus}
              />
              <KeyringSchemeList
                disabled={isDisabled || isLoading}
                keyring={keyring}
                onAction={action => {
                  if (isDisabled) {
                    return;
                  }
                  setRescueKeySource(
                    account.type === "mnemonic" ? "seed" : "random"
                  );
                  setCustomRescueKey({ enabled: false });
                  setSigningKeySource(
                    action.type === "add" &&
                      isPqScheme(action.scheme) &&
                      account.type === "mnemonic"
                      ? "seed"
                      : "random"
                  );
                  setSpecificSigningKey({});
                  setPendingAction(action);
                }}
              />
              <div className="flex flex-col gap-2">
                <Button
                  className="inline-full"
                  data-testid="restore-keyring-key"
                  disabled={isDisabled || isLoading}
                  onClick={() => setRestoreOpen(true)}
                  size="sm"
                  variant="outline"
                >
                  Restore missing key
                </Button>
                {account.type === "mnemonic" && (
                  <>
                    <Button
                      className="inline-full"
                      data-testid="recover-keys-from-seed"
                      disabled={isDisabled || isLoading}
                      onClick={() => setRecoverOpen(true)}
                      size="sm"
                      variant="outline"
                    >
                      Recover keys from seed
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Positioner>
      {actionCopy && (
        <KeyringPasswordModal
          confirmLabel={actionCopy.confirmLabel}
          isConfirmDisabled={
            (pendingAction?.type === "rotateRescue" &&
              rescueKeySource === "custom" &&
              !customRescueKey.key) ||
            (pendingAction?.type === "add" &&
              signingKeySource === "specific" &&
              !specificSigningKey.key)
          }
          isLoading={isLoading}
          key={actionCopy.testId}
          onCancel={() => {
            setPendingAction(undefined);
            setCustomRescueKey({ enabled: false });
            setSigningKeySource("random");
            setSpecificSigningKey({});
          }}
          onConfirm={onConfirmAction}
          requiresBackup={requiresBackup}
          subtitle={actionCopy.subtitle}
          testId={actionCopy.testId}
          title={actionCopy.title}
          tone={actionCopy.tone}
        >
          {pendingAction?.type === "rotateRescue" && (
            <div className="mbe-4">
              <RescueKeySourceSelector
                hasSeed={account.type === "mnemonic"}
                onChange={setRescueKeySource}
                onCustomRescueKeyChange={setCustomRescueKey}
                value={rescueKeySource}
              />
            </div>
          )}
          {pendingAction?.type === "add" && (
            <div className="mbe-4">
              <SigningKeySourceSelector
                hasSeed={account.type === "mnemonic"}
                onChange={setSigningKeySource}
                onSpecificKeyChange={setSpecificSigningKey}
                scheme={pendingAction.scheme}
                specificKey={specificSigningKey}
                value={signingKeySource}
              />
            </div>
          )}
        </KeyringPasswordModal>
      )}
      {restoreOpen && (
        <KeyringRestoreKeyModal
          account={account}
          keyring={keyring}
          onClose={() => setRestoreOpen(false)}
        />
      )}
      {recoverOpen && (
        <KeyringRecoverKeysModal
          account={account}
          keyring={keyring}
          onClose={() => setRecoverOpen(false)}
        />
      )}
    </>
  );
};
