import {
  type ImplicitAccount,
  type LedgerAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
} from "@amami/core";
import {
  useAsyncActionHandler,
  useGetImplicitAccountSafe,
  useGetKeyringSecretKey,
  useGetSecretKey,
  useSelectedNetwork,
  useSyncAccountKeyring,
} from "@amami/state";
import {
  type Network,
  SIGNER_MISMATCH_ERROR,
  type SignerConfig,
  type StatefulSignerConfig,
  type ViennaKeyScheme,
  assertSignerPkh,
  bytesToHex,
  keyringAuthenticatorHash,
  makeToolkit,
} from "@amami/tezos";
import { Accordion, Button, Field, useDialogCloseGuard } from "@amami/components";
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
  signingKeyName,
  onSigningKeyChange,
  isReestimating = false,
}: {
  onSubmit: (tezosToolkit: TezosToolkit) => Promise<BatchWalletOperation | void>;
  signer: ImplicitAccount;
  isLoading?: boolean;
  isDisabled?: boolean;
  text?: string; // TODO: after FillStep migration change to the header value from SignPage
  network?: Network;
  signingKeyName?: string;
  onSigningKeyChange?: (keyName: string) => void;
  isReestimating?: boolean;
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

  const isButtonDisabled =
    isDisabled || !isPasswordValid || !isOuterFormValid || isReestimating;

  const getSecretKey = useGetSecretKey();
  const getKeyringSecretKey = useGetKeyringSecretKey();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const syncAccountKeyring = useSyncAccountKeyring();
  const liveSigner = getImplicitAccount(signer.address.pkh) ?? signer;
  const [localKeyName, setLocalKeyName] = useState("default");
  const selectedKeyName = signingKeyName ?? localKeyName;
  const setSelectedKeyName = (keyName: string) => {
    if (signingKeyName === undefined) {
      setLocalKeyName(keyName);
    }
    onSigningKeyChange?.(keyName);
  };
  const toast = useToast();
  const { isLoading: internalIsLoading, handleAsyncAction } = useAsyncActionHandler();
  const isLoading = internalIsLoading || externalIsLoading;
  const setCloseBlocked = useDialogCloseGuard();

  const isStatefulSigning =
    !!liveSigner.keyring &&
    (liveSigner.type === "mnemonic" || liveSigner.type === "secret_key");
  const signableKeys =
    isStatefulSigning && liveSigner.keyring
      ? liveSigner.keyring.keys.filter(key => key.name !== "rescue_key")
      : [];
  const selectedKey = signableKeys.find(key => key.name === selectedKeyName) ??
    signableKeys.find(key => key.name === "default");
  const keyLabel = (key: { name: string; scheme: string }) =>
    key.name === key.scheme ? key.name : `${key.name} (${key.scheme})`;
  const keySelectorOptions = signableKeys.map(key => ({
    label: keyLabel(key),
    value: key.name,
  }));

  useEffect(() => {
    if (signingKeyName === undefined) {
      setLocalKeyName("default");
    }
  }, [signer.address.pkh, signingKeyName]);

  const getVerifiedSigner = async (): Promise<ImplicitAccount> => {
    const synced = await syncAccountKeyring(liveSigner, network);
    const freshSigner = synced.account;
    const estimatedHash = signer.keyring
      ? bytesToHex(
          keyringAuthenticatorHash(
            signer.keyring.keys.map(({ name, publicKey }) => ({
              name,
              publicKey,
            }))
          )
        )
      : undefined;
    const freshHash = freshSigner.keyring
      ? bytesToHex(
          keyringAuthenticatorHash(
            freshSigner.keyring.keys.map(({ name, publicKey }) => ({
              name,
              publicKey,
            }))
          )
        )
      : undefined;
    if (estimatedHash !== freshHash) {
      throw new CustomError(
        "The account keyring changed on-chain. Review and estimate the operation again."
      );
    }
    return freshSigner;
  };

  const statefulSigningConfig = (
    freshSigner: ImplicitAccount
  ): StatefulSignerConfig | undefined =>
    freshSigner.keyring &&
    (freshSigner.type === "mnemonic" || freshSigner.type === "secret_key") &&
    selectedKey
      ? {
          accountPkh: freshSigner.address.pkh,
          accountPublicKey: freshSigner.pk,
          keyring: freshSigner.keyring,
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

  const getSigningSecretKey = async (
    freshSigner: ImplicitAccount,
    password: string
  ) => {
    if (freshSigner.keyring && selectedKey) {
      return getKeyringSecretKey(freshSigner, selectedKey.name, password);
    }
    return getSecretKey(freshSigner as MnemonicAccount | SecretKeyAccount, password);
  };

  const onMnemonicSign = ({ password }: { password: string }) =>
    runSigningAction(() =>
      handleAsyncAction(async () => {
        const freshSigner = await getVerifiedSigner();
        const secretKey = await getSigningSecretKey(freshSigner, password);
        const stateful = statefulSigningConfig(freshSigner);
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
        const freshSigner = await getVerifiedSigner();
        const secretKey = await getSigningSecretKey(freshSigner, password);
        const stateful = statefulSigningConfig(freshSigner);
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
          const freshSigner = await getVerifiedSigner();
          if (freshSigner.keyring) {
            const defaultKey = freshSigner.keyring.keys.find(key => key.name === "default");
            if (defaultKey?.publicKey !== freshSigner.pk) {
              throw new CustomError(
                "Ledger named-key signing is not supported after the default key was rotated."
              );
            }
          }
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
            {isStatefulSigning && selectedKey && signableKeys.length > 1 && (
              <Accordion.Root className="mbs-4" collapsible>
                <Accordion.Item className="border-bs border-gray-700" value="advanced">
                  <Accordion.ItemTrigger
                    className="px-0 py-2"
                    data-testid="vienna-key-advanced-toggle"
                  >
                    <span className="
                      flex-1 font-mono text-xs font-medium text-gray-400
                    ">
                      Advanced
                    </span>
                    <span
                      className="me-2 font-mono text-xs text-gray-450"
                      data-testid="vienna-key-selected-summary"
                    >
                      {keyLabel(selectedKey)}
                    </span>
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent unmountOnClose>
                    <Accordion.ItemBody className="pbs-1 pbe-3">
                      <Field.Root data-testid="vienna-key-field">
                        <label
                          className="
                            mbe-3 block text-base font-semibold text-white
                          "
                          htmlFor="vienna-signing-key"
                        >
                          Signing key
                        </label>
                        <Select
                          onChange={setSelectedKeyName}
                          options={keySelectorOptions}
                          selected={{
                            label: keyLabel(selectedKey),
                            value: selectedKey.name,
                          }}
                          testId="vienna-key-select"
                        />
                      </Field.Root>
                    </Accordion.ItemBody>
                  </Accordion.ItemContent>
                </Accordion.Item>
              </Accordion.Root>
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
