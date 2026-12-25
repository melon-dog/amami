import { Button, Checkbox } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  useSelectedNetwork,
  useSyncAccountKeyring,
  useVisibleImplicitAccounts,
} from "@amami/state";
import { mapWithConcurrency, truncateMiddle } from "@amami/tezos";
import { useEffect, useMemo, useRef, useState } from "react";

import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import {
  getUpgradableAccounts,
  hasInsecureSigningKey,
} from "./upgradeEligibility";

/** Max concurrent keyring syncs while checking the accounts. */
const SYNC_CONCURRENCY = 4;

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
  const [checked, setChecked] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Keyring syncs update the accounts store, which recomputes `upgradable`.
  // Key the effect on the address list so a sync cannot restart the check.
  const upgradableRef = useRef(upgradable);
  upgradableRef.current = upgradable;
  const upgradableKey = useMemo(
    () => upgradable.map(account => account.address.pkh).join(","),
    [upgradable]
  );

  useEffect(() => {
    let cancelled = false;
    setAvailable(undefined);
    setChecked(0);
    void mapWithConcurrency(
      upgradableRef.current,
      SYNC_CONCURRENCY,
      async account => {
        try {
          const result = await syncAccountKeyring(account, network);
          return result.status === "synced" &&
            !hasInsecureSigningKey({ ...account, keyring: result.keyring })
            ? undefined
            : account;
        } catch {
          return account;
        } finally {
          if (!cancelled) {
            setChecked(count => count + 1);
          }
        }
      }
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
  }, [upgradableKey, network, syncAccountKeyring]);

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
        <p className="text-sm text-text-muted" data-testid="upgrade-accounts-checking">
          Checking your accounts…{" "}
          <span className="ms-2 font-mono">
            {checked} / {upgradable.length}
          </span>
        </p>
      </UpgradeAccountsStepLayout>
    );
  }
  if (available.length === 0) {
    return (
      <UpgradeAccountsStepLayout>
        <p className="text-sm text-text-muted" data-testid="upgrade-accounts-empty">
          All your accounts are already upgraded.
        </p>
      </UpgradeAccountsStepLayout>
    );
  }

  return (
    <UpgradeAccountsStepLayout
      footer={
        <>
          <p className="mbe-4 text-sm text-text-muted">
            Select the accounts to upgrade. Each one keeps its address and
            current signing key, and gets its own rescue key.
          </p>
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
        </>
      }
    >
      <div className="flex flex-col gap-2" data-testid="upgrade-accounts-list">
        {available.map(account => (
          <Checkbox.Root
            checked={selected.has(account.address.pkh)}
            className="
              items-center gap-3 rounded-lg border border-border
              bg-surface/40 px-3 py-2.5 transition-colors inline-full
              hover:border-border
              data-[state=checked]:border-primary/40
              data-[state=checked]:bg-primary/5
            "
            key={account.address.pkh}
            onCheckedChange={() => toggle(account.address.pkh)}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Label>{account.label}</Checkbox.Label>
            <span className="ms-auto font-mono text-xs text-text-subtle">
              {truncateMiddle(account.address.pkh, 13)}
            </span>
          </Checkbox.Root>
        ))}
      </div>
    </UpgradeAccountsStepLayout>
  );
};
