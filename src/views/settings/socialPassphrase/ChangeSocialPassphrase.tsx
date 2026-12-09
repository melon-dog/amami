import { useDynamicModalContext } from "@amami/components";
import { generateSocialPassphrase } from "@amami/social-auth";
import {
  useAsyncActionHandler,
  useReconstructSocialAccounts,
  useValidateMasterPassword,
} from "@amami/state";
import { useState } from "react";

import { useToast } from "../../../hooks/useToast";
import { ChangeSocialPassphraseConfirmation } from "./ChangeSocialPassphraseConfirmation";
import { ChangeSocialPassphraseWarnings } from "./ChangeSocialPassphraseWarnings";

export const ChangeSocialPassphrase = () => {
  const { onClose } = useDynamicModalContext();
  const reconstructSocialAccounts = useReconstructSocialAccounts();
  const checkPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [step, setStep] = useState<"warnings" | "passphrase">("warnings");
  const [newPassphrase] = useState(() => generateSocialPassphrase());
  const [masterPassword, setMasterPassword] = useState("");

  const onWarningsSubmit = (password: string) =>
    handleAsyncAction(async () => {
      await checkPassword?.(password);
      setMasterPassword(password);
      setStep("passphrase");
    });

  const onChangePassphrase = () =>
    handleAsyncAction(async () => {
      const accounts = await reconstructSocialAccounts({
        newPassphrase,
        masterPassword,
      });
      toast({
        description: `Social passphrase updated. ${accounts.length} account(s) rebuilt.`,
        status: "success",
      });
      onClose();
    });

  if (step === "passphrase") {
    return (
      <ChangeSocialPassphraseConfirmation
        isLoading={isLoading}
        onContinue={onChangePassphrase}
        passphrase={newPassphrase}
      />
    );
  }

  return <ChangeSocialPassphraseWarnings isLoading={isLoading} onSubmit={onWarningsSubmit} />;
};
