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
import { AccountsListActions } from "./AccountsListActions";
import { NestedScroll } from "../../components/NestedScroll";
import { useOnboardingModal } from "../../components/Onboarding/useOnboardingModal";
import { ChooseMultisigType } from "../../components/SendFlow/MultisigAccount/ChooseMultisigType";
import { UpgradeAccountsModal } from "../../components/StatefulAccounts/UpgradeAccountsModal";
import { getUpgradableAccounts } from "../../components/StatefulAccounts/upgradeEligibility";

const isNormalGroup = (group: Account[]) =>
  group[0].type === "mnemonic" || group[0].type === "secret_key";

export const AccountsList = ({
  selectedAccountPkh,
  onSelectAccount,
}: {
  selectedAccountPkh?: string | null;
  onSelectAccount?: (account: Account) => void;
}) => {
  const accounts = useVisibleAccounts();
  const implicitAccounts = useVisibleImplicitAccounts();
  const pendingEntries = usePendingTzaAccounts();
  const pendingAccounts = useMemo(
    () => pendingEntries.map(entry => entry.account),
    [pendingEntries]
  );
  const network = useSelectedNetwork();
  const upgradableAccounts = useMemo(
    () => getUpgradableAccounts(implicitAccounts, network),
    [implicitAccounts, network]
  );
  const pendingKeyringChecks = useSyncAccountKeyringsOnMount(
    upgradableAccounts,
    network
  );
  const upgradableCount = useMemo(
    () =>
      upgradableAccounts.filter(
        account => !pendingKeyringChecks.has(account.address.pkh)
      ).length,
    [pendingKeyringChecks, upgradableAccounts]
  );
  // Pending tza accounts stay out of the visible account hooks (they cannot
  // sign yet) but are listed inside their seedphrase group like any account.
  const orderedEntries = useMemo(() => {
    const accountsByKind = groupBy(
      [...accounts, ...pendingAccounts],
      getAccountGroupLabel
    );
    const entries = Object.entries(accountsByKind);

    return [
      ...entries.filter(([, group]) => isNormalGroup(group)),
      ...entries.filter(([, group]) => group[0].type === "ledger"),
      ...entries.filter(([, group]) => group[0].type === "multisig"),
    ];
  }, [accounts, pendingAccounts]);
  const { openWith } = useDynamicModalActions();
  const { onOpen, modalElement } = useOnboardingModal();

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
          <AccountsListActions
            onCreateMultisig={() => openWith(<ChooseMultisigType />)}
            onOpenAddAccount={onOpen}
            onOpenUpgrade={() => openWith(<UpgradeAccountsModal />, { size: "lg" })}
            upgradableCount={upgradableCount}
          />
        </NestedScroll>
      </div>
      {modalElement}
    </>
  );
};
