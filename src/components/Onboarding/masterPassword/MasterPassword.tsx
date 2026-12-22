import {
  prepareBlsAccount,
  useAsyncActionHandler,
  useIsPasswordSet,
  useRestoreFromMnemonic,
  useRestoreFromSecretKey,
  useSaveImportedTzaAccounts,
  useSaveMnemonicTzaAccount,
  useValidateMasterPassword,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { useEffect, useRef } from "react";

import { useToast } from "../../../hooks/useToast";
import { type MasterPasswordStep, type OnboardingStep } from "../OnboardingStep";
import { useDiscoverPqKeys } from "../../StatefulAccounts/useDiscoverPqKeys";
import { EnterAndConfirmPassword } from "./password/EnterAndConfirmPassword";
import { EnterPassword } from "./password/EnterPassword";

export const MasterPassword = ({
  account,
  onClose,
  onVerify,
  goToStep,
}: {
  account?: MasterPasswordStep["account"];
  onClose?: () => void;
  onVerify?: (password: string) => void | Promise<void>;
  goToStep?: (step: OnboardingStep) => void;
}) => {
  const restoreFromMnemonic = useRestoreFromMnemonic();
  const restoreFromSecretKey = useRestoreFromSecretKey();
  const saveMnemonicTzaAccount = useSaveMnemonicTzaAccount();
  const saveImportedTzaAccounts = useSaveImportedTzaAccounts();
  const discoverPqKeys = useDiscoverPqKeys();
  const checkPassword = useValidateMasterPassword();
  const passwordHasBeenSet = useIsPasswordSet();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();

  const handleSubmit = (password: string) =>
    handleAsyncAction(async () => {
      await checkPassword?.(password);

      if (onVerify) {
        return onVerify(password);
      }

      if (!account) {
        throw new CustomError("No account data provided.");
      }

      if (account.type === "generated_tz4") {
        if (!goToStep) {
          throw new CustomError("Cannot continue without onboarding navigation.");
        }
        const prepared = await prepareBlsAccount({
          label: account.label,
          password,
        });
        if (!isMountedRef.current) {
          return;
        }
        goToStep({
          type: "showTz4Backup",
          secretKey: prepared.secretKey,
          account: prepared.account,
          encryptedSecretKey: prepared.encryptedSecretKey,
        });
        return;
      }

      if (account.type === "generated_tza") {
        await saveMnemonicTzaAccount({ ...account, password });
        toast({ description: "Account successfully created!", status: "success" });
        onClose?.();
        return;
      }

      if (account.type === "import_tza") {
        await saveImportedTzaAccounts({
          mnemonic: account.mnemonic,
          seedFingerPrint: account.seedFingerPrint,
          accounts: account.accounts,
          password,
        });
        toast({ description: "Accounts successfully imported!", status: "success" });
        onClose?.();
        return;
      }

      switch (account.type) {
        case "secret_key":
          await restoreFromSecretKey(account.secretKey, password, account.label);
          break;
        case "mnemonic": {
          const restored = await restoreFromMnemonic({
            ...account,
            password,
            curve: account.curve,
          });
          await discoverPqKeys({ accounts: restored, password });
          break;
        }
      }
      toast({ description: "Account successfully created!", status: "success" });
      onClose?.();
    });

  if (passwordHasBeenSet) {
    return <EnterPassword isLoading={isLoading} onSubmit={handleSubmit} />;
  }
  return <EnterAndConfirmPassword isLoading={isLoading} onSubmit={handleSubmit} />;
};
