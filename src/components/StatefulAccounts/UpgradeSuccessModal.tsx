import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { useNavigate } from "react-router";

import { CheckmarkIcon, QuantumIcon } from "../../assets/icons";
import { ModalHeader } from "../ModalHeader";
import { WalletSecretsModal } from "../../views/settings/secrets/WalletSecretsModal";
import { KeyringManagerModal } from "./KeyringManagerModal";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import { UpgradeSuccessSecretsNotice } from "./UpgradeSuccessSecretsNotice";

const SUCCESS_CHECKLIST = [
  "Your address stays the same.",
  "Your post-quantum recovery key is ready.",
  "You can change your signing keys anytime in Manage keyring.",
];

export const UpgradeSuccessModal = ({ account }: { account: ImplicitAccount }) => {
  const { onClose, openWith } = useDynamicModalContext();
  const navigate = useNavigate();
  const onInspectSecrets = () => {
    onClose();
    void navigate("/settings");
    void openWith(<WalletSecretsModal />);
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content size="md">
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<QuantumIcon className="block-6 inline-6" />}
          subtitle="Your account is upgraded and your recovery key is ready."
          title="Account upgraded"
        />
        <Dialog.Body className="mbs-6">
          <ul
            className="m-0 flex list-none flex-col gap-2.5 p-0"
            data-testid="upgrade-success-checklist"
          >
            {SUCCESS_CHECKLIST.map(item => (
              <li
                className="flex items-start gap-2 text-sm text-gray-300"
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
          <p
            className="
              mbs-4 mbe-0 rounded-md border border-gray-700 bg-gray-800/60 p-3
              text-sm text-gray-300
            "
            data-testid="upgrade-success-backup-reminder"
          >
            {KEYRING_BACKUP_NOTICE}
          </p>
          <UpgradeSuccessSecretsNotice onInspect={onInspectSecrets} />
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
