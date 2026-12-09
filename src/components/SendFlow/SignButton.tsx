import {
  type ImplicitAccount,
  type LedgerAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
  type SocialAccount,
} from "@amami/core";
import * as Auth from "@amami/social-auth";
import { useAsyncActionHandler, useGetSecretKey, useSelectedNetwork } from "@amami/state";
import { type Network, makeToolkit } from "@amami/tezos";
import { Button, Field } from "@amami/components";

import { type TezosToolkit } from "@taquito/taquito";
import type { BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";
import { FormProvider, useForm, useFormContext, useFormState } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { useToast } from "../../hooks/useToast";
import { PasswordInput } from "../PasswordInput";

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
  const toast = useToast();
  const { isLoading: internalIsLoading, handleAsyncAction } = useAsyncActionHandler();
  const isLoading = internalIsLoading || externalIsLoading;

  const onMnemonicSign = async ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      const secretKey = await getSecretKey(signer as MnemonicAccount, password);
      return onSubmit(await makeToolkit({ type: "mnemonic", secretKey, network }));
    });

  const onSecretKeySign = async ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      const secretKey = await getSecretKey(signer as SecretKeyAccount, password);
      return onSubmit(await makeToolkit({ type: "secret_key", secretKey, network }));
    });

  const onSocialSign = async () =>
    handleAsyncAction(async () => {
      Auth.assertSocialLoginEnabled();

      const { secretKey } = await Auth.forIDP((signer as SocialAccount).idp).getCredentials();
      return onSubmit(await makeToolkit({ type: "social", secretKey, network }));
    });

  const onLedgerSign = async () =>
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
          await makeToolkit({
            type: "ledger",
            account: signer as LedgerAccount,
            network,
          })
        );
      },
      (error: any) => ({
        description: `${error.message} Please connect your ledger, open Tezos app and try submitting transaction again`,
        status: "error",
      })
    ).finally(() => toast.close("ledger-sign-toast"));

  switch (signer.type) {
    case "secret_key":
    case "mnemonic":
      return (
        <div className="inline-full">
          <FormProvider {...form}>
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

    case "social":
      return (
        <Button
          className="inline-full"
          disabled={isDisabled}
          loading={isLoading}
          onClick={onSocialSign}
          size="lg"
        >
          {text || "Sign with social"}
        </Button>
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
