import { useDynamicModalActions } from "@amami/components";
import { type Account, getAccountGroupLabel } from "@amami/core";
import {
  usePendingTzaAccounts,
  useSelectedNetwork,
  useSyncAccountKeyringsOnMount,
  useVisibleAccounts,
  useVisibleImplicitAccounts,
} from "@amami/state";

import { compact, groupBy } from "@amami/utils";
import { useMemo } from "react";

import { AccountGroup } from "./AccountGroup";
import { AccountListActionButton } from "./AccountListActionButton";
import { AddAccountIcon, KeyIcon, WarningIcon } from "../../assets/icons";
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
  const upgradableAccounts = useMemo(
    () => getUpgradableAccounts(implicitAccounts, network),
    [implicitAccounts, network]
  );
  const pendingKeyringChecks = useSyncAccountKeyringsOnMount(
    upgradableAccounts,
    network
  );
  const upgradableCount = upgradableAccounts.filter(
    account => !pendingKeyringChecks.has(account.address.pkh)
  ).length;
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
        pendingKeyringChecks={pendingKeyringChecks}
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
            {upgradableCount > 1 && (
              <AccountListActionButton
                description={`${upgradableCount} of your accounts have insecure signing keys.`}
                icon={
                  <WarningIcon
                    className="shrink-0 block-4 inline-4"
                    stroke="currentcolor"
                  />
                }
                label="Batch Upgrade"
                onClick={() =>
                  openWith(<UpgradeAccountsModal />, { size: "lg" })
                }
                testId="upgrade-accounts-button"
                tone="warning"
              />
            )}
            <AccountListActionButton
              icon={
                <AddAccountIcon
                  className="shrink-0 block-3.5 inline-3.5"
                  stroke="currentcolor"
                />
              }
              label="Add Account"
              onClick={onOpen}
            />
            <AccountListActionButton
              icon={
                <KeyIcon
                  className="shrink-0 block-3.5 inline-3.5"
                  stroke="currentcolor"
                />
              }
              label="Create New Multisig"
              onClick={() => openWith(<ChooseMultisigType />)}
            />
          </div>
        </NestedScroll>
      </div>
      {modalElement}
    </>
  );
};
