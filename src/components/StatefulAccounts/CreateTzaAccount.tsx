import { Stepper } from "@amami/components";
import {
  useRemoveTzaDraft,
  useSelectedNetwork,
  useTzaDraft,
} from "@amami/state";
import { minimumTzaInitBalanceMutez } from "@amami/tezos";
import { useEffect, useMemo, useState } from "react";

import { KeyIcon } from "../../assets/icons";
import { ModalContentWrapper } from "../Onboarding/ModalContentWrapper";
import { CreateTzaKeysStep } from "./CreateTzaKeysStep";
import { FundTzaStep } from "./FundTzaStep";
import { InitializeTzaStep } from "./InitializeTzaStep";
import { useTzaBalance } from "./useTzaBalance";

type TzaWizardStep = "checking" | "keys" | "fund" | "initialize";

const STEP_INDEX: Record<TzaWizardStep, number> = {
  keys: 0,
  checking: 1,
  fund: 1,
  initialize: 2,
};

export const CreateTzaAccount = ({ onClose }: { onClose: () => void }) => {
  const network = useSelectedNetwork();
  const draft = useTzaDraft();
  const discardDraft = useRemoveTzaDraft();
  const [step, setStep] = useState<TzaWizardStep>(draft ? "checking" : "keys");
  const { balance, error, isLoading, refresh } = useTzaBalance(
    draft?.account.address.pkh,
    network
  );
  const minimumMutez = useMemo(
    () =>
      draft?.account.keyring
        ? minimumTzaInitBalanceMutez({
            keys: draft.account.keyring.keys.map(({ name, publicKey }) => ({
              name,
              publicKey,
            })),
          })
        : undefined,
    [draft]
  );

  useEffect(() => {
    if (!draft) {
      setStep("keys");
      return;
    }
    if (
      step !== "checking" ||
      balance === undefined ||
      minimumMutez === undefined
    ) {
      return;
    }
    setStep(balance >= minimumMutez ? "initialize" : "fund");
  }, [draft, step, balance, minimumMutez]);

  const onDiscard = () => {
    discardDraft();
    setStep("keys");
  };

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Generate a tza address, fund it and initialize it on-chain without leaving this wizard."
      title="Create tza Address"
    >
      <div className="flex flex-col inline-full">
        <Stepper
          className="mbe-5"
          currentStep={STEP_INDEX[step]}
          steps={["Keys", "Fund", "Initialize"]}
        />
        {step === "checking" && (
          <p className="text-sm text-gray-400">Checking the saved draft…</p>
        )}
        {step === "keys" && (
          <CreateTzaKeysStep onCreated={() => setStep("fund")} />
        )}
        {step === "fund" && draft && minimumMutez !== undefined && (
          <FundTzaStep
            balance={balance}
            balanceError={error}
            isBalanceLoading={isLoading}
            minimumMutez={minimumMutez}
            onContinue={() => setStep("initialize")}
            onDiscard={onDiscard}
            onRefreshBalance={refresh}
            tzaPkh={draft.account.address.pkh}
          />
        )}
        {step === "initialize" && draft && minimumMutez !== undefined && (
          <InitializeTzaStep
            balance={balance}
            draft={draft}
            minimumMutez={minimumMutez}
            onAddFunds={() => setStep("fund")}
            onClose={onClose}
          />
        )}
      </div>
    </ModalContentWrapper>
  );
};
