import {
  DEFAULT_ADDRESS_LABEL,
  type MnemonicAccount,
  shortSeedFingerprint,
} from "@amami/core";
import {
  MAX_DERIVE_ACCOUNTS,
  useAsyncActionHandler,
  useDeriveMnemonicAccounts,
  useImplicitAccounts,
} from "@amami/state";
import { Dialog, Field, Input } from "@amami/components";
import { isValidTzaPkh } from "@amami/tezos";

import { useState } from "react";

import { EnterPassword } from "../../components/Onboarding/masterPassword/password/EnterPassword";
import { useDeriveTzaAccounts } from "../../components/StatefulAccounts/useDeriveTzaAccounts";
import { useDiscoverPqKeys } from "../../components/StatefulAccounts/useDiscoverPqKeys";
import { NameAccountDisplay } from "../../components/Onboarding/nameAccount/NameAccountDisplay";
import { useToast } from "../../hooks/useToast";

export const DeriveMnemonicAccountModal = ({
  onDone,
  fingerPrint,
}: {
  onDone: () => void;
  fingerPrint: string;
}) => {
  const [name, setName] = useState<string | undefined>();
  const [count, setCount] = useState(1);
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const deriveMnemonicAccounts = useDeriveMnemonicAccounts();
  const deriveTzaAccounts = useDeriveTzaAccounts();
  const discoverPqKeys = useDiscoverPqKeys();
  const implicitAccounts = useImplicitAccounts();
  // A group whose first account is a tza keeps deriving tza accounts.
  const baseAccount = implicitAccounts.find(
    (account): account is MnemonicAccount =>
      account.type === "mnemonic" && account.seedFingerPrint === fingerPrint
  );
  const isTzaGroup = baseAccount ? isValidTzaPkh(baseAccount.address.pkh) : false;

  const handleSubmit = ({ name, password }: { name: string; password: string }) =>
    handleAsyncAction(
      async () => {
        const label = name.trim() || DEFAULT_ADDRESS_LABEL;
        if (baseAccount && isTzaGroup) {
          await deriveTzaAccounts({
            account: baseAccount,
            password,
            label,
            count,
          });
        } else {
          const created = await deriveMnemonicAccounts({
            fingerPrint,
            password,
            label,
            count,
          });
          await discoverPqKeys({ accounts: created, password });
        }
        onDone();

        toast({
          description:
            count > 1
              ? `${count} new ${isTzaGroup ? "tza " : ""}accounts created! Successfully derived from ${shortSeedFingerprint(fingerPrint)}`
              : `New ${isTzaGroup ? "tza " : ""}account created! Successfully derived account from ${shortSeedFingerprint(fingerPrint)}`,
          status: "success",
        });
      },
      { title: "Failed to derive new account" }
    );

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        {name !== undefined ? (
          <EnterPassword
            isLoading={isLoading}
            onSubmit={password => handleSubmit({ name, password })}
          />
        ) : (
          <NameAccountDisplay
            extra={
              <Field.Root className="mbs-4">
                <label className="
                  mbe-3 block text-base font-semibold text-white
                " htmlFor="derive-count">
                  How many addresses?
                </label>
                <Input
                  data-testid="derive-count"
                  id="derive-count"
                  max={MAX_DERIVE_ACCOUNTS}
                  min={1}
                  onChange={event => {
                    const next = Number(event.target.value);
                    if (!Number.isNaN(next)) {
                      setCount(
                        Math.min(MAX_DERIVE_ACCOUNTS, Math.max(1, Math.trunc(next)))
                      );
                    }
                  }}
                  type="number"
                  value={count}
                />
              </Field.Root>
            }
            onSubmit={p => setName(p.accountName)}
            subtitle={`Name the new account derived from ${shortSeedFingerprint(fingerPrint)}`}
          />
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
