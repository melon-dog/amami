import { Button, Dialog, Field, PASSWORD_MODAL_SIZE } from "@amami/components";
import { useValidateMasterPassword } from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { LockIcon } from "../../../assets/icons";
import { FormErrorMessage } from "../../../components/FormErrorMessage";
import { ModalHeader } from "../../../components/ModalHeader";
import { PasswordInput } from "../../../components/PasswordInput";
import { useWalletSecrets } from "./useWalletSecrets";
import { WalletSecretsList } from "./WalletSecretsList";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * Lists every secret stored by the wallet and decrypts them one at a time on
 * demand. The password stays in this component's state: it is never dispatched
 * to the store, logged or persisted.
 */
export const WalletSecretsModal = () => {
  const entries = useWalletSecrets();
  const validateMasterPassword = useValidateMasterPassword();
  const [password, setPassword] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({ password: value }: { password: string }) => {
    try {
      await validateMasterPassword?.(value);
      setPassword(value);
      setPasswordError(undefined);
    } catch (error) {
      setPasswordError(messageOf(error));
    }
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content
        className="flex flex-col max-block-[calc(100vh-4rem)]"
        size={password === undefined ? PASSWORD_MODAL_SIZE : "lg"}
      >
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<LockIcon className="block-6 inline-6" />}
          subtitle="Every secret stored in this wallet. Anyone with them can take your funds."
          title="Wallet secrets"
        />
        {password === undefined ? (
          <FormProvider {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
              <Dialog.Body className="mbs-2">
                <Field.Root invalid={!!errors.password || !!passwordError}>
                  <PasswordInput
                    data-testid="wallet-secrets-password"
                    inputName="password"
                    placeholder="Enter your wallet password"
                  />
                  {(errors.password || passwordError) && (
                    <FormErrorMessage>
                      {errors.password?.message ?? passwordError}
                    </FormErrorMessage>
                  )}
                </Field.Root>
              </Dialog.Body>
              <Dialog.Footer>
                <Button
                  className="inline-full"
                  data-testid="wallet-secrets-unlock"
                  disabled={!isValid}
                  size="lg"
                  type="submit"
                >
                  Unlock secrets
                </Button>
              </Dialog.Footer>
            </form>
          </FormProvider>
        ) : (
          <Dialog.Body className="
            mbs-6 overflow-x-hidden overflow-y-auto ps-5 pe-6 min-block-0
          ">
            <WalletSecretsList entries={entries} password={password} />
          </Dialog.Body>
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
