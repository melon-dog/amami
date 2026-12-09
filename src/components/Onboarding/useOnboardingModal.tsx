import { Dialog, Portal, useDisclosure, useStepHistory } from "@amami/components";
import { useImplicitAccounts } from "@amami/state";
import { useRef } from "react";

import { ModalBackButton } from "../ModalBackButton";
import { ConnectOptions } from "./connectOptions/ConnectOptions";
import { ConnectOrCreate } from "./connectOrCreate/ConnectOrCreate";
import { DerivationPath } from "./derivationPath/DerivationPath";
import { Eula } from "./eula/Eula";
import { FakeAccount } from "./FakeAccount";
import { MasterPassword } from "./masterPassword/MasterPassword";
import { NameAccount } from "./nameAccount/NameAccount";
import { Notice } from "./notice/Notice";
import { type OnboardingStep } from "./OnboardingStep";
import { RestoreBackupFile } from "./restoreBackupFile/RestoreBackupFile";
import { RestoreLedger } from "./restoreLedger/RestoreLedger";
import { RestoreMnemonic } from "./restoreMnemonic/RestoreMnemonic";
import { RestoreSecretKey } from "./restoreSecretKey/RestoreSecretKey";
import { ShowSeedphrase } from "./showSeedphrase/ShowSeedphrase";
import { SocialPassphrase } from "./socialPassphrase/SocialPassphrase";
import { useFinishSocialOnboarding } from "./useFinishSocialOnboarding";
import { VerifySeedphrase } from "./verifySeedphrase/VerifySeedphrase";

export const useOnboardingModal = (onModalClose?: () => void) => {
  const { open, onOpen, onClose } = useDisclosure();
  const hasAccounts = useImplicitAccounts().length !== 0;
  const history = useStepHistory<OnboardingStep>({
    type: hasAccounts ? "connectOrCreate" : "eula",
  });
  const { currentStep, goToStep } = history;
  const validatedMasterPassword = useRef<string | undefined>(undefined);
  const sessionId = useRef(0);

  const closeModal = () => {
    sessionId.current += 1;
    validatedMasterPassword.current = undefined;
    history.reset();
    if (onModalClose) {
      onModalClose();
    }
    onClose();
  };

  const openModal = () => {
    sessionId.current += 1;
    history.reset();
    onOpen();
  };

  const finishSocialOnboarding = useFinishSocialOnboarding({
    validatedMasterPassword,
    goToStep,
    closeModal,
  });

  const onMasterPasswordValidated = (password: string) => {
    validatedMasterPassword.current = password;
  };

  const getStepPage = () => {
    const currentSessionId = sessionId.current;
    const safeGoToStep = (step: OnboardingStep) => {
      if (sessionId.current === currentSessionId) {
        goToStep(step);
      }
    };

    switch (currentStep.type) {
      case "eula":
        return <Eula goToStep={safeGoToStep} />;
      case "connectOrCreate":
        return <ConnectOrCreate goToStep={safeGoToStep} />;
      case "connectOptions":
        return <ConnectOptions goToStep={safeGoToStep} />;
      case "notice":
        return <Notice goToStep={safeGoToStep} />;
      case "restoreMnemonic":
        return <RestoreMnemonic goToStep={safeGoToStep} />;
      case "restoreBackup":
        return <RestoreBackupFile />;
      case "showSeedphrase":
        return (
          <ShowSeedphrase
            goToStep={safeGoToStep}
            isSocialContinueLoading={finishSocialOnboarding.isLoading}
            onSocialContinue={finishSocialOnboarding.handleSocialSeedRecorded}
            {...currentStep}
          />
        );
      case "verifySeedphrase":
        return <VerifySeedphrase goToStep={safeGoToStep} {...currentStep} />;
      case "socialPassphrase":
        return (
          <SocialPassphrase
            goToStep={safeGoToStep}
            onMasterPasswordValidated={onMasterPasswordValidated}
            {...currentStep}
          />
        );
      case "nameAccount":
        return <NameAccount goToStep={safeGoToStep} {...currentStep} />;
      case "derivationPath":
        return <DerivationPath goToStep={safeGoToStep} {...currentStep} />;
      case "restoreLedger":
        return <RestoreLedger closeModal={closeModal} {...currentStep} />;
      case "masterPassword":
        return <MasterPassword onClose={closeModal} {...currentStep} />;
      case "fakeAccount":
        return <FakeAccount onClose={onClose} />;
      case "restoreSecretKey":
        return <RestoreSecretKey goToStep={safeGoToStep} />;
    }
  };

  return {
    modalElement: (
      <Dialog.Root
        closeOnInteractOutside={false}
        onOpenChange={e => {
          if (!e.open) {
            closeModal();
          }
        }}
        open={open}
        placement="center"
      >
        <Portal>
          {hasAccounts && <Dialog.Backdrop />}
          <Dialog.Positioner>
            <Dialog.Content>
              {!history.atInitialStep && <ModalBackButton onClick={history.goBack} />}
              <Dialog.CloseTrigger aria-label="Close" onClick={closeModal} />
              {getStepPage()}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    ),

    onOpen: openModal,
  };
};
