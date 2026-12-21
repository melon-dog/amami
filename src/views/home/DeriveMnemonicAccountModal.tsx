import { DEFAULT_ADDRESS_LABEL, shortSeedFingerprint } from "@amami/core";
import { useAsyncActionHandler, useDeriveMnemonicAccount } from "@amami/state";
import { Dialog } from "@amami/components";

import { useState } from "react";

import { EnterPassword } from "../../components/Onboarding/masterPassword/password/EnterPassword";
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
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const deriveMnemonicAccount = useDeriveMnemonicAccount();
  const discoverPqKeys = useDiscoverPqKeys();

  const handleSubmit = ({ name, password }: { name: string; password: string }) =>
    handleAsyncAction(
      async () => {
        const created = await deriveMnemonicAccount({
          fingerPrint,
          password,
          label: name.trim() || DEFAULT_ADDRESS_LABEL,
        });
        await discoverPqKeys({ accounts: [created], password });
        onDone();

        toast({
          description: `New account created! Successfully derived account from ${shortSeedFingerprint(fingerPrint)}`,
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
            onSubmit={p => setName(p.accountName)}
            subtitle={`Name the new account derived from ${shortSeedFingerprint(fingerPrint)}`}
          />
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
