import { Button } from "@amami/components";
import { accountsActions, useAllAccounts, useAppDispatch, useHiddenAccounts } from "@amami/state";
import { type RawPkh } from "@amami/tezos";
import { useMemo } from "react";

import { useToast } from "../../hooks/useToast";
import { EyeIcon } from "../../assets/icons";
import { AddressTile } from "../../components/AddressTile/AddressTile";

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
      <h2 className="mbe-6 text-xl font-semibold">Hidden accounts</h2>
      <p className="mbe-6 text-sm text-gray-400">
        Hidden accounts are not shown anywhere in the wallet. Unhide one to use it again.
      </p>
      {accounts.length === 0 ? (
        <p className="text-sm text-gray-400">No hidden accounts.</p>
      ) : (
        <div className="flex flex-col gap-2" data-testid="hidden-accounts-list">
          {accounts.map(account => (
            <AddressTile
              address={account.address}
              hideBalance
              key={account.address.pkh}
              rightElement={
                <Button
                  className="ms-2.5 shrink-0"
                  onClick={() => unhideAccount(account.address.pkh)}
                  variant="specialCTA"
                >
                  <EyeIcon className="block-4 inline-4" />
                  Unhide
                </Button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
