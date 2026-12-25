import { Dialog, PASSWORD_MODAL_SIZE } from "@amami/components";
import { useState } from "react";

import { LockIcon } from "../../../assets/icons";
import { ModalHeader } from "../../../components/ModalHeader";
import { WalletSecretsPasswordForm } from "./WalletSecretsPasswordForm";
import { WalletSecretsUnlockedBody } from "./WalletSecretsUnlockedBody";

/**
 * Lists every secret stored by the wallet and decrypts them one at a time on
 * demand. The password stays in this component's state: it is never dispatched
 * to the store, logged or persisted.
 */
export const WalletSecretsModal = () => {
  const [password, setPassword] = useState<string>();

  return (
    <Dialog.Positioner>
      <Dialog.Content
        className="flex flex-col max-block-[calc(100vh-4rem)]"
        size={password === undefined ? PASSWORD_MODAL_SIZE : "lg"}
      >
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<LockIcon className="block-6 inline-6" />}
          subtitle="Every secret stored in this wallet. Anyone with them can take your funds."
          title="Wallet secrets"
        />
        {password === undefined ? (
          <WalletSecretsPasswordForm onUnlock={setPassword} />
        ) : (
          <WalletSecretsUnlockedBody password={password} />
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
