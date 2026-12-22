import { Dialog, Stepper, useDynamicModalActions } from "@amami/components";
import { type MnemonicAccount } from "@amami/core";
import {
  useIsTzaInitializedAnywhere,
  usePendingTzaAccount,
  useRemovePendingTzaAccount,
  useSelectedNetwork,
} from "@amami/state";
import { minimumTzaInitBalanceMutez } from "@amami/tezos";
import { useEffect, useMemo, useState } from "react";

import { KeyIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { ModalContentWrapper } from "../Onboarding/ModalContentWrapper";
import { FundTzaStep } from "./FundTzaStep";
import { InitializeTzaStep } from "./InitializeTzaStep";
import { useTzaBalance } from "./useTzaBalance";

type TzaInitStep = "checking" | "fund" | "initialize";

const STEP_INDEX: Record<TzaInitStep, number> = {
  checking: 0,
  fund: 0,
  initialize: 1,
};

/**
 * Funding and `Init_account` wizard for a pending `tza` account, opened from
 * the Pending tab of its drawer.
 */
export const InitializeTzaAccountModal = ({
  account,
}: {
  account: MnemonicAccount;
}) => {
  const network = useSelectedNetwork();
  const pending = usePendingTzaAccount(account.address.pkh);
  const removePendingAccount = useRemovePendingTzaAccount();
  const initializedAnywhere = useIsTzaInitializedAnywhere(account.address.pkh);
  const toast = useToast();
  const { close } = useDynamicModalActions();
  const { balance, error, isLoading, refresh } = useTzaBalance(
    account.address.pkh,
    network
  );
  const [step, setStep] = useState<TzaInitStep>("checking");
  const minimumMutez = useMemo(
    () =>
      pending?.account.keyring
        ? minimumTzaInitBalanceMutez({
          keys: pending.account.keyring.keys.map(({ name, publicKey }) => ({
            name,
            publicKey,
          })),
        })
        : undefined,
    [pending]
  );

  useEffect(() => {
    if (
      step !== "checking" ||
      balance === undefined ||
      minimumMutez === undefined
    ) {
      return;
    }
    setStep(balance >= minimumMutez ? "initialize" : "fund");
  }, [step, balance, minimumMutez]);

  const onDiscard = () => {
    if (!pending) {
      return;
    }
    if (initializedAnywhere) {
      toast({
        description:
          "This account is already initialized on another network, so it cannot be discarded here.",
        status: "error",
      });
      return;
    }
    void removePendingAccount(pending.account);
    close();
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalContentWrapper
          icon={<KeyIcon className="block-6 inline-6" />}
          subtitle="Fund the counterfactual address, then initialize it on-chain."
          title="Initialize tza Account"
        >
          <div className="flex flex-col inline-full">
            <Stepper
              className="mbe-5"
              currentStep={STEP_INDEX[step]}
              steps={["Fund", "Initialize"]}
            />
            {step === "checking" && (
              <p className="text-sm text-gray-400">Checking the address…</p>
            )}
            {step === "fund" && pending && minimumMutez !== undefined && (
              <FundTzaStep
                balance={balance}
                balanceError={error}
                isBalanceLoading={isLoading}
                minimumMutez={minimumMutez}
                onContinue={() => setStep("initialize")}
                onDiscard={onDiscard}
                onRefreshBalance={refresh}
                tzaPkh={account.address.pkh}
              />
            )}
            {step === "initialize" && pending?.prepared && minimumMutez !== undefined && (
              <InitializeTzaStep
                balance={balance}
                draft={pending.prepared}
                minimumMutez={minimumMutez}
                onAddFunds={() => setStep("fund")}
                onClose={close}
              />
            )}
          </div>
        </ModalContentWrapper>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
