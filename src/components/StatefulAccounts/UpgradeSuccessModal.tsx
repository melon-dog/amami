import { errorMessage } from "@amami/utils";
import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { useState } from "react";

import { CheckmarkIcon, QuantumIcon } from "../../assets/icons";
import { ModalHeader } from "../ModalHeader";
import { KeyringManagerModal } from "./KeyringManagerModal";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import { UpgradeSuccessSecretsNotice } from "./UpgradeSuccessSecretsNotice";
import { UPGRADE_SUCCESS_CHECKLIST } from "./upgradeSuccessCopy";
import { useInspectSecrets } from "./useInspectSecrets";

export const UpgradeSuccessModal = ({
  account,
  requiresBackup = true,
  rotationError,
  onRetryRotation,
}: {
  account: ImplicitAccount;
  requiresBackup?: boolean;
  /** Error of the `set_keys` which installs the post-quantum default. */
  rotationError?: string;
  onRetryRotation?: () => Promise<void>;
}) => {
  const { onClose, openWith } = useDynamicModalContext();
  const onInspectSecrets = useInspectSecrets(onClose);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string>();
  const [rotated, setRotated] = useState(false);
  const showRotation = onRetryRotation !== undefined && !rotated;
  const checklist = showRotation
    ? [
      "Your address stays the same.",
      "Your rescue key is ready.",
      "The post-quantum signing key still has to be set as the default.",
    ]
    : UPGRADE_SUCCESS_CHECKLIST;

  const onRetry = async () => {
    if (!onRetryRotation) {
      return;
    }
    setRetrying(true);
    setRetryError(undefined);
    try {
      await onRetryRotation();
      setRotated(true);
    } catch (error) {
      setRetryError(errorMessage(error));
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content size="md">
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<QuantumIcon className="block-6 inline-6" />}
          subtitle="Your account is upgraded with a post-quantum signing key."
          title="Account upgraded"
        />
        <Dialog.Body className="mbs-6">
          <ul
            className="m-0 flex list-none flex-col gap-2.5 p-0"
            data-testid="upgrade-success-checklist"
          >
            {checklist.map(item => (
              <li
                className="flex items-start gap-2 text-sm text-text"
                key={item}
              >
                <CheckmarkIcon
                  aria-hidden="true"
                  className="mbs-0.5 shrink-0 block-5 inline-5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {showRotation && (
            <div
              className="
                mbs-4 rounded-md border border-warning/50 bg-surface-raised p-3
              "
              data-testid="upgrade-rotation-error"
            >
              <p className="m-0 text-sm text-warning-light">
                Your account is upgraded, but the post-quantum signing key
                could not be set as the default.
                {rotationError ? ` ${rotationError}` : ""}
              </p>
              {retryError && (
                <p className="mbs-2 text-xs text-danger-light">{retryError}</p>
              )}
              <Button
                className="mbs-3 inline-full"
                data-testid="upgrade-rotation-retry"
                disabled={retrying}
                loading={retrying}
                onClick={() => void onRetry()}
                size="sm"
                variant="outline"
              >
                Retry setting the default key
              </Button>
            </div>
          )}
          {requiresBackup && (
            <p
              className="
                mbs-4 mbe-0 rounded-md border border-border bg-surface-raised/60
                p-3 text-sm text-text
              "
              data-testid="upgrade-success-backup-reminder"
            >
              {KEYRING_BACKUP_NOTICE}
            </p>
          )}
          {requiresBackup && (
            <UpgradeSuccessSecretsNotice onInspect={onInspectSecrets} />
          )}
        </Dialog.Body>
        <Dialog.Footer className="mbs-4 flex flex-col gap-2">
          <Button
            className="inline-full"
            data-testid="upgrade-success-manage-keyring"
            onClick={() =>
              void openWith(<KeyringManagerModal account={account} />, {
                size: "md",
              })
            }
            size="lg"
            type="button"
            variant="secondary"
          >
            Open Manage keyring
          </Button>
          <Button
            className="inline-full"
            data-testid="upgrade-success-done"
            onClick={onClose}
            size="lg"
            type="button"
          >
            Done
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
