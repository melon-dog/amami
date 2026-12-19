import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";

import { CheckmarkIcon } from "../../assets/icons";
import { ModalHeader } from "../ModalHeader";
import { KeyringManagerModal } from "./KeyringManagerModal";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";

export const UpgradeSuccessModal = ({ account }: { account: ImplicitAccount }) => {
  const { onClose, openWith } = useDynamicModalContext();

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<CheckmarkIcon className="block-6 inline-6" />}
          subtitle="Your account now has a recovery key. You can change your signing keys anytime in Manage keyring."
          title="Account upgraded"
        />
        <Dialog.Body className="mbs-4">
          <p
            className="
              m-0 rounded-md border border-gray-700 bg-gray-800/60 p-3 text-sm
              text-gray-300
            "
            data-testid="upgrade-success-backup-reminder"
          >
            {KEYRING_BACKUP_NOTICE}
          </p>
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
          >
            Open Manage keyring
          </Button>
          <Button
            className="inline-full"
            data-testid="upgrade-success-done"
            onClick={onClose}
            size="lg"
            type="button"
            variant="secondary"
          >
            Done
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
