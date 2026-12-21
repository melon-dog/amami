import { Dialog, Stepper, useDynamicModalContext } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { useRef, useState } from "react";

import { QuantumIcon } from "../../assets/icons";
import { ModalHeader } from "../ModalHeader";
import { type CustomRescueKeyState } from "./CustomRescueKeyField";
import { type RescueKeySource } from "./RescueKeySourceSelector";
import { UpgradeAccountsIntroStep } from "./UpgradeAccountsIntroStep";
import { UpgradeAccountsResultStep } from "./UpgradeAccountsResultStep";
import { UpgradeAccountsRunStep } from "./UpgradeAccountsRunStep";
import { UpgradeAccountsSelectStep } from "./UpgradeAccountsSelectStep";
import type { UpgradeAccountsResults } from "./upgradeAccountsTypes";
import { type RescueKeyMaterial } from "./useUpgradeAccount";

type Step = "intro" | "select" | "run" | "result";

const STEP_INDEX: Record<Step, number> = {
  intro: 0,
  select: 1,
  run: 2,
  result: 3,
};

export const UpgradeAccountsModal = () => {
  const { onClose } = useDynamicModalContext();
  const [step, setStep] = useState<Step>("intro");
  const [rescueKeySource, setRescueKeySource] =
    useState<RescueKeySource>("seed");
  const [customSharedRescueKey, setCustomSharedRescueKey] =
    useState<CustomRescueKeyState>({ enabled: false });
  // Shared across run retries so the same rescue key is reused.
  const sharedRescueKeyRef = useRef<RescueKeyMaterial | undefined>(undefined);
  const [selectedAccounts, setSelectedAccounts] = useState<ImplicitAccount[]>([]);
  const [queue, setQueue] = useState<ImplicitAccount[]>([]);
  const [results, setResults] = useState<UpgradeAccountsResults>({});
  const [runId, setRunId] = useState(0);
  const [selectionError, setSelectionError] = useState<string>();

  const onSelect = (accounts: ImplicitAccount[]) => {
    setSelectionError(undefined);
    if (
      rescueKeySource === "seed" &&
      accounts.some(account => account.type !== "mnemonic")
    ) {
      setSelectionError(
        "Some selected addresses have no seed phrase. Deselect them or choose Random or Specific as the rescue key source."
      );
      return;
    }
    setSelectedAccounts(accounts);
    setQueue(accounts);
    setResults({});
    setStep("run");
  };

  const onRunComplete = (runResults: UpgradeAccountsResults) => {
    setResults(current => ({ ...current, ...runResults }));
    setStep("result");
  };

  const onRetry = (failed: ImplicitAccount[]) => {
    setQueue(failed);
    setRunId(id => id + 1);
    setStep("run");
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content
        className="flex flex-col max-block-[calc(100vh-4rem)] min-block-0"
        size="lg"
      >
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<QuantumIcon className="block-6 inline-6" />}
          subtitle="Make several accounts stateful in one guided run."
          title="Upgrade accounts"
        />
        <Stepper
          className="mbs-4 mbe-4"
          currentStep={STEP_INDEX[step]}
          steps={["Intro", "Select", "Upgrade", "Done"]}
        />
        {step === "intro" && (
          <UpgradeAccountsIntroStep
            customRescueKey={customSharedRescueKey}
            onContinue={() => setStep("select")}
            onCustomRescueKeyChange={setCustomSharedRescueKey}
            onRescueKeySourceChange={source => {
              setRescueKeySource(source);
              if (source !== "custom") {
                setCustomSharedRescueKey({ enabled: false });
              }
            }}
            rescueKeySource={rescueKeySource}
          />
        )}
        {step === "select" && (
          <UpgradeAccountsSelectStep
            error={selectionError}
            onContinue={onSelect}
          />
        )}
        {step === "run" && (
          <UpgradeAccountsRunStep
            accounts={queue}
            key={runId}
            onComplete={onRunComplete}
            rescueKeySource={rescueKeySource}
            sharedRescueKey={
              rescueKeySource === "custom" ? customSharedRescueKey.key : undefined
            }
            sharedRescueKeyRef={sharedRescueKeyRef}
          />
        )}
        {step === "result" && (
          <UpgradeAccountsResultStep
            accounts={selectedAccounts}
            onDone={onClose}
            onRetry={onRetry}
            requiresBackup={
              rescueKeySource !== "seed" ||
              selectedAccounts.some(account => account.type !== "mnemonic")
            }
            results={results}
          />
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
