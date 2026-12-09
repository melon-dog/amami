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
import { VerifySeedphrase } from "./verifySeedphrase/VerifySeedphrase";
import { VerifySocialPassphrase } from "./verifySocialPassphrase/VerifySocialPassphrase";

export const useOnboardingModal = (onModalClose?: () => void) => {
  const { open, onOpen, onClose } = useDisclosure();
  const hasAccounts = useImplicitAccounts().length !== 0;
  const history = useStepHistory<OnboardingStep>({
    type: hasAccounts ? "connectOrCreate" : "eula",
  });
  const { currentStep, goToStep } = history;
  const validatedMasterPassword = useRef<string | undefined>(undefined);

  const closeModal = () => {
    validatedMasterPassword.current = undefined;
    history.reset();
    if (onModalClose) {
      onModalClose();
    }
    onClose();
  };

  const onMasterPasswordValidated = (password: string) => {
    validatedMasterPassword.current = password;
  };

  const getStepPage = () => {
    switch (currentStep.type) {
      case "eula":
        return <Eula goToStep={goToStep} />;
      case "connectOrCreate":
        return <ConnectOrCreate goToStep={goToStep} />;
      case "connectOptions":
        return <ConnectOptions goToStep={goToStep} />;
      case "notice":
        return <Notice goToStep={goToStep} />;
      case "restoreMnemonic":
        return <RestoreMnemonic goToStep={goToStep} />;
      case "restoreBackup":
        return <RestoreBackupFile />;
      case "showSeedphrase":
        return <ShowSeedphrase goToStep={goToStep} {...currentStep} />;
      case "verifySeedphrase":
        return <VerifySeedphrase goToStep={goToStep} {...currentStep} />;
      case "verifySocialPassphrase":
        return (
          <VerifySocialPassphrase
            goToStep={goToStep}
            onClose={closeModal}
            validatedMasterPassword={validatedMasterPassword.current}
            {...currentStep}
          />
        );
      case "socialPassphrase":
        return (
          <SocialPassphrase
            goToStep={goToStep}
            onMasterPasswordValidated={onMasterPasswordValidated}
            {...currentStep}
          />
        );
      case "nameAccount":
        return <NameAccount goToStep={goToStep} {...currentStep} />;
      case "derivationPath":
        return <DerivationPath goToStep={goToStep} {...currentStep} />;
      case "restoreLedger":
        return <RestoreLedger closeModal={closeModal} {...currentStep} />;
      case "masterPassword":
        return <MasterPassword onClose={closeModal} {...currentStep} />;
      case "fakeAccount":
        return <FakeAccount onClose={onClose} />;
      case "restoreSecretKey":
        return <RestoreSecretKey goToStep={goToStep} />;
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

    onOpen,
  };
};
