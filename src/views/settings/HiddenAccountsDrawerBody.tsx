import { Button } from "@amami/components";
import { accountsActions, useAllAccounts, useAppDispatch, useHiddenAccounts } from "@amami/state";
import { type RawPkh } from "@amami/tezos";
import { useMemo } from "react";

import { useToast } from "../../hooks/useToast";
import { EyeIcon } from "../../assets/icons";
import { ProfileCard } from "../../components/ProfileCard/ProfileCard";

export const HiddenAccountsDrawerBody = () => {
  const allAccounts = useAllAccounts();
  const hiddenAccounts = useHiddenAccounts();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const accounts = useMemo(() => {
    const hidden = new Set(hiddenAccounts);

    return allAccounts.filter(account => hidden.has(account.address.pkh));
  }, [allAccounts, hiddenAccounts]);

  const unhideAccount = (pkh: RawPkh) => {
    dispatch(accountsActions.setAccountHidden({ pkh, hidden: false }));
    toast({
      description: "The account is visible again.",
      status: "success",
      title: "Account unhidden",
    });
  };

  return (
    <div className="flex flex-col block-full">
      <p className="mbe-4 text-sm text-text-muted select-none">
        Hidden accounts are not shown anywhere in the wallet. Unhide one to use it again.
      </p>
      {accounts.length === 0 ? (
        <p className="text-sm text-text-muted select-none">No hidden accounts.</p>
      ) : (
        <div className="flex flex-col gap-4" data-testid="hidden-accounts-list">
          {accounts.map(account => (
            <ProfileCard
              key={account.address.pkh}
              name={account.label}
              pkh={account.address.pkh}
              rightElement={
                <Button
                  className="min-inline-15"
                  onClick={() => unhideAccount(account.address.pkh)}
                  variant="specialCTA"
                >
                  <EyeIcon className="block-4 inline-4" />
                  <p className="text-sm font-medium">Unhide</p>
                </Button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
