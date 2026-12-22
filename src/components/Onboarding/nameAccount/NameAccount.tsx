import { DEFAULT_ADDRESS_LABEL } from "@amami/core";
import { useGetNextAvailableAccountLabels } from "@amami/state";

import { NameAccountDisplay } from "./NameAccountDisplay";
import { type NameAccountStep, type OnboardingStep } from "../OnboardingStep";

/**
 * This component is used to add a label to a newly created account.
 *
 * The step is used for creating
 *   - ledger accounts
 *   - secret key accounts
 *   - generated tz4 accounts
 *   - mnemonic account groups
 *
 * If the label is not provided by the user, the default name will be used.
 *
 * @param goToStep - function to go to the next step.
 * @param account - account to be named.
 * @returns NameAccount component to be rendered.
 */
export const NameAccount = ({
  goToStep,
  account,
}: {
  goToStep: (step: OnboardingStep) => void;
  account: NameAccountStep["account"];
}) => {
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const onSubmit = (p: { accountName: string }) => {
    const trimmedName = p.accountName.trim();
    const isAutomaticName = trimmedName.length === 0;
    const baseLabel = isAutomaticName ? DEFAULT_ADDRESS_LABEL : trimmedName;
    const uniqueLabel = getNextAvailableAccountLabels(baseLabel, 1, {
      numbered: isAutomaticName,
    })[0];

    switch (account.type) {
      case "secret_key":
      case "generated_tz4":
        return goToStep({
          type: "masterPassword",
          account: { ...account, label: uniqueLabel },
        });
      case "ledger":
        return goToStep({
          type: "derivationPath",
          account: { ...account, label: uniqueLabel },
        });
      case "mnemonic":
        if (account.isNewSeed) {
          return goToStep({
            type: "newAccountType",
            account: {
              mnemonic: account.mnemonic,
              label: uniqueLabel,
              mode: "create",
            },
          });
        }
        // A restored seed can hold classic accounts and seed-derived tza
        // accounts, so the kind is chosen before deriving anything.
        return goToStep({
          type: "newAccountType",
          account: {
            mnemonic: account.mnemonic,
            label: baseLabel,
            mode: "restore",
          },
        });
    }
  };

  return (
    <NameAccountDisplay
      onSubmit={onSubmit}
      subtitle="Please choose a name for your first account. You can edit your account name later."
    />
  );
};
