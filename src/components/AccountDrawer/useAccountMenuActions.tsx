import { useDynamicModalActions } from "@amami/components";
import { type Account, isNativeMultisigAccount } from "@amami/core";
import {
  accountsActions,
  useAppDispatch,
  useImplicitAccounts,
  useRemoveAccount,
  useRemoveNativeMultisigAccount,
  useSelectedNetwork,
  useVisibleAccounts,
} from "@amami/state";
import { useNavigate } from "react-router";

import { useNativeMultisigActions } from "./useNativeMultisigActions";
import { ConfirmationModal } from "../ConfirmationModal";
import { KeyringManagerModal } from "../StatefulAccounts/KeyringManagerModal";
import { UpgradeAccountModal } from "../StatefulAccounts/UpgradeAccountModal";
import { canUpgradeAccount } from "../StatefulAccounts/upgradeEligibility";
import { AccountInfoModal } from "./AccountInfo/AccountInfoModal";
import { RenameAccountModal } from "./RenameAccountModal";
import { NAV_PATHS } from "../navigation";
import { useToast } from "../../hooks/useToast";
import { getOffboardingRemovalDescription } from "../../utils/accountRemovalDescription";
import { offboardKeepingSettings } from "../../utils/offboard";
import { openExternalUrl } from "../../utils/open-external-url";

/** Actions wired to the account drawer's three-dot menu. */
export const useAccountMenuActions = ({
  account,
  isKeyringCheckPending,
  isPending,
  onCloseDrawer,
}: {
  account: Account;
  isKeyringCheckPending: boolean;
  isPending: boolean;
  onCloseDrawer?: () => void;
}) => {
  const { openWith } = useDynamicModalActions();
  const network = useSelectedNetwork();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const implicitAccounts = useImplicitAccounts();
  const isLastImplicitAccount = implicitAccounts.length === 1;
  const visibleAccounts = useVisibleAccounts();
  const isLastVisibleAccount =
    visibleAccounts.length === 1 && visibleAccounts[0].address.pkh === account.address.pkh;
  const removeAccount = useRemoveAccount();
  const removeNativeMultisigAccount = useRemoveNativeMultisigAccount();
  const implicitAccount = account.type === "multisig" ? undefined : account;
  const nativeActions = useNativeMultisigActions(account);

  const onShowAccountInfo = () => openWith(<AccountInfoModal account={account} />);
  const onViewOnTzkt = () => openExternalUrl(`${network.tzktExplorerUrl}/${account.address.pkh}`);
  const onRename = () => openWith(<RenameAccountModal account={account} />);
  const onManageKeyring =
    !isPending && implicitAccount?.keyring
      ? () =>
        openWith(<KeyringManagerModal account={implicitAccount} />, {
          size: "md",
        })
      : undefined;
  const canUpgradeToStateful =
    !isPending &&
    !isKeyringCheckPending &&
    !!implicitAccount &&
    canUpgradeAccount(implicitAccount, network);
  const onUpgradeToStateful = canUpgradeToStateful
    ? () =>
      openWith(<UpgradeAccountModal account={implicitAccount} />, {
        size: "lg",
      })
    : undefined;

  const onHide = isLastVisibleAccount
    ? undefined
    : () => {
      dispatch(accountsActions.setAccountHidden({ pkh: account.address.pkh, hidden: true }));
      toast({
        description: "You can unhide it from Settings > Hidden accounts.",
        status: "success",
        title: "Account hidden",
      });
      if (onCloseDrawer) {
        onCloseDrawer();
      } else {
        void navigate(NAV_PATHS.home);
      }
    };

  const title = "Remove Account";
  let description = "Are you sure you want to remove this account?";
  let buttonLabel = "Remove Account";

  if (
    isLastImplicitAccount &&
    (account.type === "secret_key" || account.type === "ledger")
  ) {
    description = getOffboardingRemovalDescription(account.type, "single");
    buttonLabel = "Remove & Off-board";
  }

  let onRemove = undefined;
  switch (account.type) {
    case "secret_key":
    case "ledger":
      onRemove = () =>
        openWith(
          <ConfirmationModal
            buttonLabel={buttonLabel}
            description={description}
            onSubmit={async () => {
              removeAccount(account);

              if (isLastImplicitAccount) {
                await offboardKeepingSettings();
                return;
              }

              void navigate(NAV_PATHS.home);
            }}
            title={title}
          />
        );
      break;
    case "mnemonic":
      break;
    case "multisig":
      if (isNativeMultisigAccount(account)) {
        onRemove = () =>
          openWith(
            <ConfirmationModal
              buttonLabel={buttonLabel}
              description={description}
              onSubmit={() => {
                removeNativeMultisigAccount(account);
                void navigate(NAV_PATHS.home);
              }}
              title={title}
            />
          );
      }
  }

  return {
    ...nativeActions,
    onHide,
    onManageKeyring,
    onRemove,
    onRename,
    onShowAccountInfo,
    onUpgradeToStateful,
    onViewOnTzkt,
  };
};
