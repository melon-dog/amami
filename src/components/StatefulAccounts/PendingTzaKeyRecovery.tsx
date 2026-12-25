import { Button, Field } from "@amami/components";
import { type MnemonicAccount } from "@amami/core";
import { encrypt } from "@amami/crypto";
import {
  accountsActions,
  keyringEntriesFromGenerated,
  useAppDispatch,
  useAppSelector,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import { CustomError } from "@amami/utils";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../hooks/useToast";
import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";
import {
  MAX_ACCOUNT_INDEX_SCAN,
  deriveTzaMaterial,
  recordTzaDerivation,
  recordTzaDerivedKeys,
} from "./deriveTzaMaterial";

/**
 * Rebuilds the keyring keys of a pending `tza` account from its seed phrase
 * when the encrypted cache was lost. The derived address must match, so a
 * wrong seed or index can never overwrite the account with other keys.
 */
export const PendingTzaKeyRecovery = ({
  account,
}: {
  account: MnemonicAccount;
}) => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const validateMasterPassword = useValidateMasterPassword();
  const storedIndex = useAppSelector(
    state =>
      state.settings.slip28AccountIndices[account.seedFingerPrint]?.[
        account.address.pkh
      ]
  );
  const toast = useToast();
  const [error, setError] = useState<string>();
  const [isRecovering, setIsRecovering] = useState(false);
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({ password }: { password: string }) => {
    setIsRecovering(true);
    setError(undefined);
    try {
      await validateMasterPassword?.(password);
      const mnemonic = await getDecryptedMnemonic(account, password);
      const candidates =
        storedIndex !== undefined
          ? [storedIndex]
          : Array.from({ length: MAX_ACCOUNT_INDEX_SCAN }, (_, index) => index);
      const material = candidates
        .map(accountIndex => deriveTzaMaterial({ mnemonic, accountIndex }))
        .find(candidate => candidate.address === account.address.pkh);
      if (!material) {
        throw new CustomError(
          "The keys derived from this seed do not match the pending address."
        );
      }
      const pkh = account.address.pkh;
      dispatch(
        accountsActions.setAccountKeyring({
          networkName: network.name,
          pkh,
          keyring: { keys: keyringEntriesFromGenerated(material.keys) },
        })
      );
      for (const key of material.keys) {
        dispatch(
          accountsActions.addKeyringSecretKey({
            networkName: network.name,
            pkh,
            keyName: key.name,
            encryptedSecretKey: await encrypt(key.secretKey, password),
          })
        );
      }
      // The salt may have been dropped after initializing on another network:
      // store it again so the initialization wizard can rebuild the address.
      dispatch(
        accountsActions.upsertAccount({
          ...account,
          pendingInit: { salt: material.salt },
        })
      );
      recordTzaDerivation({
        dispatch,
        seedFingerPrint: account.seedFingerPrint,
        pkh,
        accountIndex: material.accountIndex,
      });
      recordTzaDerivedKeys({
        dispatch,
        seedFingerPrint: account.seedFingerPrint,
        material,
      });
      toast({ description: "Keyring keys restored from the seed.", status: "success" });
    } catch (recoveryError) {
      setError(
        recoveryError instanceof Error ? recoveryError.message : String(recoveryError)
      );
    } finally {
      setIsRecovering(false);
    }
  };

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-3 inline-full"
        onSubmit={handleSubmit(onSubmit)}
      >
        <Field.Root invalid={!!errors.password}>
          <PasswordInput
            data-testid="pending-recovery-password"
            inputName="password"
            placeholder="Wallet password"
          />
          {errors.password && (
            <FormErrorMessage>{errors.password.message}</FormErrorMessage>
          )}
        </Field.Root>
        {error && (
          <p className="text-xs text-danger-light" data-testid="pending-recovery-error">
            {error}
          </p>
        )}
        <Button
          className="inline-full"
          data-testid="recover-pending-keys"
          disabled={!isValid || isRecovering}
          loading={isRecovering}
          size="lg"
          type="submit"
        >
          Restore keys from seed
        </Button>
      </form>
    </FormProvider>
  );
};
