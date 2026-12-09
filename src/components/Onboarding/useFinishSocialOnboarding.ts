import { useAsyncActionHandler, useRestoreSocialAccount } from "@amami/state";
import { defaultDerivationPathTemplate } from "@amami/tezos";

import { type OnboardingStep, type ShowSeedphraseStep } from "./OnboardingStep";
import { useToast } from "../../hooks/useToast";

export const useFinishSocialOnboarding = ({
  validatedMasterPassword,
  goToStep,
  closeModal,
}: {
  validatedMasterPassword: { current: string | undefined };
  goToStep: (step: OnboardingStep) => void;
  closeModal: () => void;
}) => {
  const restoreSocialAccount = useRestoreSocialAccount();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();

  const handleSocialSeedRecorded = (account: ShowSeedphraseStep["account"]) =>
    handleAsyncAction(async () => {
      if (!account.social) {
        return;
      }

      const password = validatedMasterPassword.current;
      if (password) {
        await restoreSocialAccount({
          mnemonic: account.mnemonic,
          password,
          label: account.social.label,
          provider: account.social.provider,
          socialId: account.social.socialId,
          passphrase: account.social.socialPassphrase,
        });
        toast({ description: "Account successfully created!", status: "success" });
        closeModal();
        return;
      }

      goToStep({
        type: "masterPassword",
        account: {
          type: "mnemonic",
          mnemonic: account.mnemonic,
          label: account.social.label,
          derivationPathTemplate: defaultDerivationPathTemplate,
          social: account.social,
        },
      });
    });

  return { handleSocialSeedRecorded, isLoading };
};
