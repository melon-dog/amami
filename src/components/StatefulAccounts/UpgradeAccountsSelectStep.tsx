import { Button, Checkbox } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  useSelectedNetwork,
  useSyncAccountKeyring,
  useVisibleImplicitAccounts,
} from "@amami/state";
import { truncateMiddle } from "@amami/tezos";
import { useEffect, useMemo, useState } from "react";

import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import { getUpgradableAccounts } from "./upgradeEligibility";

export const UpgradeAccountsSelectStep = ({
  onContinue,
}: {
  onContinue: (accounts: ImplicitAccount[]) => void;
}) => {
  const network = useSelectedNetwork();
  const accounts = useVisibleImplicitAccounts();
  const syncAccountKeyring = useSyncAccountKeyring();
  const upgradable = useMemo(
    () => getUpgradableAccounts(accounts, network),
    [accounts, network]
  );
  const [available, setAvailable] = useState<ImplicitAccount[]>();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setAvailable(undefined);
    void Promise.all(
      upgradable.map(account =>
        syncAccountKeyring(account, network)
          .then(result => (result.status === "synced" ? undefined : account))
          .catch(() => account)
      )
    ).then(results => {
      if (cancelled) {
        return;
      }
      const filtered = results.filter(
        (account): account is ImplicitAccount => !!account
      );
      setAvailable(filtered);
      setSelected(new Set(filtered.map(account => account.address.pkh)));
    });
    return () => {
      cancelled = true;
    };
  }, [upgradable, network, syncAccountKeyring]);

  const toggle = (pkh: string) =>
    setSelected(current => {
      const next = new Set(current);
      if (next.has(pkh)) {
        next.delete(pkh);
      } else {
        next.add(pkh);
      }
      return next;
    });

  if (available === undefined) {
    return (
      <UpgradeAccountsStepLayout>
        <p className="text-sm text-gray-400" data-testid="upgrade-accounts-checking">
          Checking your accounts…
        </p>
      </UpgradeAccountsStepLayout>
    );
  }
  if (available.length === 0) {
    return (
      <UpgradeAccountsStepLayout>
        <p className="text-sm text-gray-400" data-testid="upgrade-accounts-empty">
          All your accounts are already upgraded.
        </p>
      </UpgradeAccountsStepLayout>
    );
  }

  return (
    <UpgradeAccountsStepLayout
      footer={
        <Button
          className="inline-full"
          data-testid="upgrade-accounts-continue"
          disabled={selected.size === 0}
          onClick={() =>
            onContinue(
              available.filter(account =>
                selected.has(account.address.pkh)
              )
            )
          }
          size="lg"
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-4 inline-full">
        <p className="text-sm text-gray-400">
          Select the accounts to upgrade. Each one keeps its address and current
          signing key, and gets its own recovery key.
        </p>
        <div className="flex flex-col gap-3" data-testid="upgrade-accounts-list">
          {available.map(account => (
            <div
              className="
                flex items-center justify-between gap-3 border-be
                border-gray-800 pbe-3
              "
              key={account.address.pkh}
            >
              <Checkbox.Root
                checked={selected.has(account.address.pkh)}
                onCheckedChange={() => toggle(account.address.pkh)}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>{account.label}</Checkbox.Label>
              </Checkbox.Root>
              <span className="font-mono text-xs text-gray-450">
                {truncateMiddle(account.address.pkh, 13)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </UpgradeAccountsStepLayout>
  );
};
