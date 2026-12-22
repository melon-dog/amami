import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, getAccountGroupLabel } from "@amami/core";
import {
  usePendingTzaAccounts,
  useSelectedNetwork,
  useVisibleAccounts,
  useVisibleImplicitAccounts,
} from "@amami/state";

import { compact, groupBy } from "@amami/utils";

import { AccountGroup } from "./AccountGroup";
import { AddAccountIcon, KeyIcon } from "../../assets/icons";
import { NestedScroll } from "../../components/NestedScroll";
import { useOnboardingModal } from "../../components/Onboarding/useOnboardingModal";
import { ChooseMultisigType } from "../../components/SendFlow/MultisigAccount/ChooseMultisigType";
import { UpgradeAccountsModal } from "../../components/StatefulAccounts/UpgradeAccountsModal";
import { getUpgradableAccounts } from "../../components/StatefulAccounts/upgradeEligibility";

export const AccountsList = ({
  selectedAccountPkh,
  onSelectAccount,
}: {
  selectedAccountPkh?: string | null;
  onSelectAccount?: (account: Account) => void;
}) => {
  const accounts = useVisibleAccounts();
  const implicitAccounts = useVisibleImplicitAccounts();
  const pendingAccounts = usePendingTzaAccounts().map(entry => entry.account);
  const network = useSelectedNetwork();
  const upgradableCount = getUpgradableAccounts(implicitAccounts, network).length;
  // Pending tza accounts stay out of the visible account hooks (they cannot
  // sign yet) but are listed inside their seedphrase group like any account.
  const accountsByKind = groupBy(
    [...accounts, ...pendingAccounts],
    getAccountGroupLabel
  );
  const { openWith } = useDynamicModalActions();
  const { onOpen, modalElement } = useOnboardingModal();

  const entries = Object.entries(accountsByKind);
  const isNormalGroup = (group: Account[]) =>
    group[0].type === "mnemonic" || group[0].type === "secret_key";
  const orderedEntries = [
    ...entries.filter(([, group]) => isNormalGroup(group)),
    ...entries.filter(([, group]) => group[0].type === "ledger"),
    ...entries.filter(([, group]) => group[0].type === "multisig"),
  ];

  const accountTiles = orderedEntries.map(([accountGroupLabel, accountsByType]) => {
    const groupSelectedAccountPkh = accountsByType.some(
      account => account.address.pkh === selectedAccountPkh
    )
      ? selectedAccountPkh
      : null;

    return (
      <AccountGroup
        key={accountGroupLabel}
        accounts={accountsByType}
        groupLabel={accountGroupLabel}
        onSelectAccount={onSelectAccount}
        selectedAccountPkh={groupSelectedAccountPkh}
      />
    );
  });

  return (
    <>
      <div className="me-0 block-full">
        <NestedScroll>
          {compact(accountTiles)}
          <div className="mbs-4 flex flex-col gap-2">
            <Button
              className="
                border border-dashed border-gray-500 bg-black block-22.5
                inline-full
              "
              onClick={onOpen}
              variant="outline"
            >
              <p className="
                flex items-center gap-1 text-sm font-normal text-gray-400
              ">
                <AddAccountIcon
                  className="shrink-0 block-3.5 inline-3.5"
                  stroke="currentcolor"
                />
                Add Account
              </p>
            </Button>
            <Button
              className="
                border border-dashed border-gray-500 bg-black block-22.5
                inline-full
              "
              onClick={() => openWith(<ChooseMultisigType />)}
              variant="outline"
            >
              <p className="
                flex items-center gap-1 text-sm font-normal text-gray-400
              ">
                <KeyIcon className="shrink-0 block-3.5 inline-3.5" stroke="currentcolor" />
                Create New Multisig
              </p>
            </Button>
            {upgradableCount > 0 && (
              <Button
                className="
                  border border-dashed border-gray-500 bg-black block-22.5
                  inline-full
                "
                data-testid="upgrade-accounts-button"
                onClick={() =>
                  openWith(<UpgradeAccountsModal />, { size: "lg" })
                }
                variant="outline"
              >
                <p className="
                  flex items-center gap-1 text-sm font-normal text-gray-400
                ">
                  <KeyIcon
                    className="shrink-0 block-3.5 inline-3.5"
                    stroke="currentcolor"
                  />
                  Upgrade accounts ({upgradableCount})
                </p>
              </Button>
            )}
          </div>
        </NestedScroll>
      </div>
      {modalElement}
    </>
  );
};
