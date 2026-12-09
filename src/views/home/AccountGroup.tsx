import { useDynamicModalActions } from "@amami/components";
import { type Account, getAccountGroupDisplayLabel, shortSeedFingerprint } from "@amami/core";
import { useImplicitAccounts, useRemoveMnemonic, useRemoveNonMnemonic } from "@amami/state";
import { CustomError } from "@amami/utils";

import { AccountGroupPopover } from "./AccountGroupPopover";
import { DeriveMnemonicAccountModal } from "./DeriveMnemonicAccountModal";
import { AccountTile } from "../../components/AccountTile/AccountTile";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { GoogleIcon, TwitterIcon } from "../../assets/icons";

export const AccountGroup = ({
  groupLabel,
  accounts,
  selectedAccountPkh,
  onSelectAccount,
}: {
  accounts: Account[];
  groupLabel: string;
  selectedAccountPkh?: string | null;
  onSelectAccount?: (account: Account) => void;
}) => {
  const first = accounts[0];
  const isMultisig = first.type === "multisig";
  const isMnemonic = first.type === "mnemonic";
  const socialMnemonic = first.type === "mnemonic" && first.socialProvider ? first : undefined;
  const displayLabel = socialMnemonic
    ? `Seedphrase ${shortSeedFingerprint(socialMnemonic.seedFingerPrint)}`
    : getAccountGroupDisplayLabel(first);
  const { openWith, close: closeModal } = useDynamicModalActions();
  const removeMnemonic = useRemoveMnemonic();
  const removeNonMnemonic = useRemoveNonMnemonic();
  const isLastImplicitAccounts = useImplicitAccounts().length === accounts.length;

  const title = "Remove All Accounts";
  let description: string;
  let buttonLabel = "Remove All";

  const label = getAccountGroupDisplayLabel(first);
  if (isLastImplicitAccounts) {
    description =
      "Removing all your accounts will off-board you from Amami. " +
      "This will remove or reset all customized settings to their defaults. " +
      "Personal data (including saved contacts, master password and accounts) won't be affected.";
    buttonLabel = "Remove & Off-board";
  } else if (isMnemonic) {
    description = `Are you sure you want to remove all accounts derived from ${label}?`;
  } else {
    description = `Are you sure you want to remove all of your ${label}?`;
  }

  const onRemove = () =>
    openWith(
      <ConfirmationModal
        buttonLabel={buttonLabel}
        description={description}
        onSubmit={() => {
          if (isMnemonic) {
            removeMnemonic(first.seedFingerPrint);
          } else if (!isMultisig) {
            removeNonMnemonic(first.type);
          }
          closeModal();
        }}
        title={title}
      />
    );

  const onDerive = () => {
    if (!isMnemonic) {
      throw new CustomError("Can't derive a non mnemonic account!");
    }
    return openWith(
      <DeriveMnemonicAccountModal fingerPrint={first.seedFingerPrint} onDone={closeModal} />
    );
  };

  return (
    <div data-testid={`account-group-${groupLabel}`}>
      <div className="mbs-6 mbe-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {socialMnemonic?.socialProvider === "google" && (
            <GoogleIcon aria-hidden="true" className="shrink-0 block-4 inline-4" />
          )}
          {socialMnemonic?.socialProvider === "twitter" && (
            <TwitterIcon
              aria-hidden="true"
              className="shrink-0 block-4 inline-4"
              fill="currentColor"
            />
          )}
          <h2
            aria-label={label}
            className="text-base font-semibold"
            data-testid="group-title"
          >
            {displayLabel}
          </h2>
        </div>

        {!isMultisig && (
          <AccountGroupPopover onCreate={isMnemonic ? onDerive : undefined} onRemove={onRemove} />
        )}
      </div>

      {accounts.map(account => (
        <div className="mbe-4" key={account.address.pkh}>
          <AccountTile
            account={account}
            isSelected={selectedAccountPkh === account.address.pkh}
            onSelect={onSelectAccount}
          />
        </div>
      ))}
    </div>
  );
};
