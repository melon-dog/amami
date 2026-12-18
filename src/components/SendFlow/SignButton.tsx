import {
  type ImplicitAccount,
  type LedgerAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
} from "@amami/core";
import {
  useAsyncActionHandler,
  useGetKeyringSecretKey,
  useGetSecretKey,
  useSelectedNetwork,
} from "@amami/state";
import {
  type Network,
  SIGNER_MISMATCH_ERROR,
  type SignerConfig,
  type StatefulSignerConfig,
  type ViennaKeyScheme,
  assertSignerPkh,
  makeToolkit,
} from "@amami/tezos";
import { Button, Field, useDialogCloseGuard } from "@amami/components";
import { CustomError } from "@amami/utils";

import { type TezosToolkit } from "@taquito/taquito";
import type { BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";
import { useEffect, useState } from "react";
import { FormProvider, useForm, useFormContext, useFormState } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { useToast } from "../../hooks/useToast";
import { PasswordInput } from "../PasswordInput";
import { Select } from "../Select";

export const SignButton = ({
  signer,
  onSubmit,
  isLoading: externalIsLoading,
  isDisabled,
  text,
  network: preferredNetwork,
}: {
  onSubmit: (tezosToolkit: TezosToolkit) => Promise<BatchWalletOperation | void>;
  signer: ImplicitAccount;
  isLoading?: boolean;
  isDisabled?: boolean;
  text?: string; // TODO: after FillStep migration change to the header value from SignPage
  network?: Network;
}) => {
  const form = useForm<{ password: string }>({ mode: "onTouched", defaultValues: { password: "" } });
  const {
    handleSubmit,
    formState: { errors, isValid: isPasswordValid },
  } = form;
  let network = useSelectedNetwork();
  if (preferredNetwork) {
    network = preferredNetwork;
  }

  const { control: outerControl } = useFormContext();
  const { isValid: isOuterFormValid } = useFormState({ control: outerControl });

  const isButtonDisabled = isDisabled || !isPasswordValid || !isOuterFormValid;

  const getSecretKey = useGetSecretKey();
  const getKeyringSecretKey = useGetKeyringSecretKey();
  const [selectedKeyName, setSelectedKeyName] = useState("default");
  const toast = useToast();
  const { isLoading: internalIsLoading, handleAsyncAction } = useAsyncActionHandler();
  const isLoading = internalIsLoading || externalIsLoading;
  const setCloseBlocked = useDialogCloseGuard();

  const isStatefulSigning =
    !!signer.keyring &&
    (signer.type === "mnemonic" || signer.type === "secret_key");
  const signableKeys =
    isStatefulSigning && signer.keyring
      ? signer.keyring.keys.filter(key => key.name !== "rescue_key")
      : [];
  const selectedKey = signableKeys.find(key => key.name === selectedKeyName) ??
    signableKeys.find(key => key.name === "default");
  const keySelectorOptions = signableKeys.map(key => ({
    label: `${key.name} (${key.scheme})`,
    value: key.name,
  }));

  useEffect(() => {
    setSelectedKeyName("default");
  }, [signer.address.pkh]);

  const statefulSigningConfig = (): StatefulSignerConfig | undefined =>
    isStatefulSigning && selectedKey && signer.keyring
      ? {
          accountPkh: signer.address.pkh,
          accountPublicKey: signer.pk,
          keyring: signer.keyring,
          keyName: selectedKey.name,
          scheme: selectedKey.scheme as ViennaKeyScheme,
          keyPublicKey: selectedKey.publicKey,
        }
      : undefined;

  const runSigningAction = async <T,>(action: () => Promise<T>): Promise<T | void> => {
    setCloseBlocked(true);

    try {
      return await action();
    } finally {
      setCloseBlocked(false);
    }
  };

  const makeVerifiedToolkit = async (config: SignerConfig) => {
    const tezosToolkit = await makeToolkit(config);
    if (config.stateful) {
      const publicKey = await tezosToolkit.signer.publicKey();
      if (publicKey !== config.stateful.keyPublicKey) {
        throw new CustomError(SIGNER_MISMATCH_ERROR);
      }
    } else {
      await assertSignerPkh(tezosToolkit.signer, signer.address.pkh);
    }

    return tezosToolkit;
  };

  const getSigningSecretKey = async (password: string) => {
    if (isStatefulSigning && selectedKey) {
      return getKeyringSecretKey(signer, selectedKey.name, password);
    }
    return getSecretKey(signer as MnemonicAccount | SecretKeyAccount, password);
  };

  const onMnemonicSign = ({ password }: { password: string }) =>
    runSigningAction(() =>
      handleAsyncAction(async () => {
        const secretKey = await getSigningSecretKey(password);
        const stateful = statefulSigningConfig();
        return onSubmit(
          await makeVerifiedToolkit({
            type: "mnemonic",
            secretKey,
            network,
            ...(stateful ? { stateful } : {}),
          })
        );
      })
    );

  const onSecretKeySign = ({ password }: { password: string }) =>
    runSigningAction(() =>
      handleAsyncAction(async () => {
        const secretKey = await getSigningSecretKey(password);
        const stateful = statefulSigningConfig();
        return onSubmit(
          await makeVerifiedToolkit({
            type: "secret_key",
            secretKey,
            network,
            ...(stateful ? { stateful } : {}),
          })
        );
      })
    );

  const onLedgerSign = () =>
    runSigningAction(() =>
      handleAsyncAction(
        async () => {
          toast({
            id: "ledger-sign-toast",
            description: "Please approve the operation on your Ledger",
            status: "info",
            duration: 60000,
            isClosable: true,
          });
          return onSubmit(
            await makeVerifiedToolkit({
              type: "ledger",
              account: signer as LedgerAccount,
              network,
            })
          );
        },
        (error: any) => ({
          description:
            error.message === SIGNER_MISMATCH_ERROR
              ? error.message
              : `${error.message} Please connect your ledger, open Tezos app and try submitting transaction again`,
          status: "error",
        })
      ).finally(() => toast.close("ledger-sign-toast"))
    );

  switch (signer.type) {
    case "secret_key":
    case "mnemonic":
      return (
        <div className="inline-full">
          <FormProvider {...form}>
            {isStatefulSigning && selectedKey && (
              <Field.Root className="my-4" data-testid="vienna-key-field">
                <label
                  className="mbe-3 block text-base font-semibold text-white"
                  htmlFor="vienna-signing-key"
                >
                  Signing key
                </label>
                <Select
                  onChange={setSelectedKeyName}
                  options={keySelectorOptions}
                  selected={{
                    label: `${selectedKey.name} (${selectedKey.scheme})`,
                    value: selectedKey.name,
                  }}
                  testId="vienna-key-select"
                />
              </Field.Root>
            )}
            <Field.Root className="my-4" invalid={!!errors.password}>
              <PasswordInput data-testid="password" inputName="password" />
              {errors.password && <FormErrorMessage>{errors.password.message}</FormErrorMessage>}
            </Field.Root>
            <Button
              className="mbs-2 inline-full"
              disabled={isButtonDisabled}
              loading={isLoading}
              onClick={handleSubmit(signer.type === "mnemonic" ? onMnemonicSign : onSecretKeySign)}
              size="lg"
              type="submit"
            >
              {text || "Submit Transaction"}
            </Button>
          </FormProvider>
        </div>
      );

    case "ledger":
      return (
        <Button
          className="inline-full"
          disabled={isDisabled}
          loading={isLoading}
          onClick={onLedgerSign}
          size="lg"
        >
          {text || "Sign with Ledger"}
        </Button>
      );
  }
};
