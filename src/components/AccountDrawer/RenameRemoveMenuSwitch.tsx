import { useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useImplicitAccounts, useRemoveAccount } from "@amami/state";
import { useNavigate } from "react-router";

import { RenameAccountModal } from "./RenameAccountModal";
import { ConfirmationModal } from "../ConfirmationModal";
import { RenameRemoveMenu } from "../RenameRemoveMenu";

export const RenameRemoveMenuSwitch = ({ account }: { account: Account }) => {
  const { openWith, close: closeModal } = useDynamicModalActions();
  const navigate = useNavigate();
  const isLastImplicitAccount = useImplicitAccounts().length === 1;
  const removeAccount = useRemoveAccount();

  let onRemove = undefined;
  switch (account.type) {
    case "secret_key":
    case "ledger":
    case "social":
      onRemove = () =>
        openWith(
          <ConfirmationModal
            buttonLabel={buttonLabel}
            description={description}
            onSubmit={() => {
              removeAccount(account);
              void closeModal();
              void navigate("/");
            }}
            title={title}
          />
        );
      break;
    case "mnemonic":
    case "multisig":
  }

  const title = "Remove Account";
  let description = "Are you sure you want to remove this account?";
  let buttonLabel = "Remove Account";

  if (isLastImplicitAccount) {
    description =
      "Removing your last account will off-board you from Amami. " +
      "This will remove or reset all customized settings to their defaults. " +
      "Personal data (including saved contacts, password and accounts) won't be affected.";
    buttonLabel = "Remove & Off-board";
  }

  return (
    <RenameRemoveMenu
      onRemove={onRemove}
      onRename={() => openWith(<RenameAccountModal account={account} />)}
    />
  );
};
