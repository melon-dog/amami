import { type Account } from "@amami/core";
import { useAllAccounts } from "@amami/state";
import { Button, Menu } from "@amami/components";

import { differenceBy } from "@amami/utils";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { AccountListDisplay } from "./AccountSelector/AccountListDisplay";
import { AddressPill } from "./AddressPill/AddressPill";
import { ChevronDownIcon } from "../assets/icons";

export const useAccountsFilter = () => {
  const allAccounts = useAllAccounts();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedAddresses = searchParams.getAll("accounts");
  const [isEmpty, setIsEmpty] = useState(selectedAddresses.length === 0);
  const [selectedAccounts, setSelectedAccounts] = useState<Account[]>(
    allAccounts.filter(acc => selectedAddresses.includes(acc.address.pkh))
  );
  const selectableAccounts = differenceBy(allAccounts, selectedAccounts, acc => acc.address.pkh);
  const alreadySelectedAll = selectedAccounts.length === allAccounts.length;

  useEffect(() => {
    setSearchParams(searchParams => ({
      ...searchParams,
      accounts: selectedAccounts.map(acc => acc.address.pkh),
    }));
  }, [selectedAccounts, setSearchParams]);

  return {
    selectedAccounts: isEmpty ? allAccounts : selectedAccounts,
    accountsFilter: (
      <div className="flex items-center justify-center">
        <div className="self-start">
          <Menu.Root closeOnSelect={false}>
            <Menu.Trigger asChild>
              <Button
                className="
                  my-4 bg-transparent! ps-0 font-normal! max-block-6.5
                  hover:cursor-pointer hover:bg-none
                  active:bg-none
                "
                data-testid="account-filter"

                disabled={alreadySelectedAll}
                variant="ghost"
              >
                Filter by Account
                <ChevronDownIcon />
              </Button>
            </Menu.Trigger>
            <AccountListDisplay
              accounts={selectableAccounts}
              onSelect={account => {
                setIsEmpty(false);
                setSelectedAccounts(accounts => [...accounts, account]);
              }}
            />
          </Menu.Root>
        </div>
        <div className="flex flex-wrap gap-2 inline-full">
          {selectedAccounts.map(account => (
            <AddressPill
              key={account.address.pkh}
              address={account.address}
              data-testid="account-pill"
              onRemove={() => {
                // it's about to get empty
                setIsEmpty(selectedAccounts.length === 1);
                setSelectedAccounts(accounts =>
                  accounts.filter(acc => acc.address.pkh !== account.address.pkh)
                );
              }}
            />
          ))}
        </div>
      </div>
    ),
  };
};
