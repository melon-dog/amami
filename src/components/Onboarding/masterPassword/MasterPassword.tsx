import {
  useAsyncActionHandler,
  useIsPasswordSet,
  useRestoreFromMnemonic,
  useRestoreFromSecretKey,
  useRestoreSocialAccount,
  useValidateMasterPassword,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { useToast } from "../../../hooks/useToast";
import { type MasterPasswordStep } from "../OnboardingStep";
import { EnterAndConfirmPassword } from "./password/EnterAndConfirmPassword";
import { EnterPassword } from "./password/EnterPassword";

export const MasterPassword = ({
  account,
  onClose,
  onVerify,
}: {
  account?: MasterPasswordStep["account"];
  onClose?: () => void;
  onVerify?: (password: string) => void | Promise<void>;
}) => {
  const restoreFromMnemonic = useRestoreFromMnemonic();
  const restoreFromSecretKey = useRestoreFromSecretKey();
  const restoreSocialAccount = useRestoreSocialAccount();
  const checkPassword = useValidateMasterPassword();
  const passwordHasBeenSet = useIsPasswordSet();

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

      switch (account.type) {
        case "secret_key":
          await restoreFromSecretKey(account.secretKey, password, account.label);
          break;
        case "mnemonic":
          if (account.social) {
            const { provider, socialId, socialPassphrase } = account.social;
            await restoreSocialAccount({
              mnemonic: account.mnemonic,
              password,
              label: account.label,
              provider,
              socialId,
              passphrase: socialPassphrase,
            });
            break;
          }
          await restoreFromMnemonic({
            ...account,
            password,
            curve: "ed25519", // TODO: add support for other curves
          });
      }
      toast({ description: "Account successfully created!", status: "success" });
      onClose?.();
    });

  if (passwordHasBeenSet) {
    return <EnterPassword isLoading={isLoading} onSubmit={handleSubmit} />;
  }
  return <EnterAndConfirmPassword isLoading={isLoading} onSubmit={handleSubmit} />;
};
