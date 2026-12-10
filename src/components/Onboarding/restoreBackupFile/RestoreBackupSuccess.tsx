import { Button, Dialog } from "@amami/components";

import { CheckmarkIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";

export const RestoreBackupSuccess = ({ onOpenWallet }: { onOpenWallet: () => void }) => (
  <ModalContentWrapper
    icon={<CheckmarkIcon className="block-6 inline-6" />}
    subtitle="Your wallet has been restored from the backup."
    title="Wallet restored"
  >
    <Dialog.Body>
      <Button className="inline-full" onClick={onOpenWallet} size="lg">
        Open wallet
      </Button>
    </Dialog.Body>
  </ModalContentWrapper>
);
