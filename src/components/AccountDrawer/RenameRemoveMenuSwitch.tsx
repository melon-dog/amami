import { type Account } from "@amami/core";

import { useAccountMenuActions } from "./useAccountMenuActions";
import { RenameRemoveMenu } from "../RenameRemoveMenu";

export const RenameRemoveMenuSwitch = ({
  account,
  isKeyringCheckPending = false,
  isPending = false,
  onCloseDrawer,
}: {
  account: Account;
  isKeyringCheckPending?: boolean;
  /** Pending tza account: its keyring is managed by the initialization flow. */
  isPending?: boolean;
  onCloseDrawer?: () => void;
}) => {
  const actions = useAccountMenuActions({
    account,
    isKeyringCheckPending,
    isPending,
    onCloseDrawer,
  });

  return <RenameRemoveMenu {...actions} />;
};
