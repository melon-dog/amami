import { Button, Dialog, Field, useDynamicModalContext } from "@amami/components";
import { useAsyncActionHandler, useRevealSocialPassphrase, useValidateMasterPassword } from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../../hooks/useToast";
import { FormErrorMessage } from "../../../components/FormErrorMessage";
import { PasswordInput } from "../../../components/PasswordInput";

export const RevealSocialPassphrase = () => {
  const { onClose } = useDynamicModalContext();
  const revealSocialPassphrase = useRevealSocialPassphrase();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [passphrase, setPassphrase] = useState<string>();
  const form = useForm<{ password: string }>({ mode: "onTouched" });
  const {
    handleSubmit,
    formState: { errors },
  } = form;

  const onSubmit = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      await validateMasterPassword?.(password);
      setPassphrase(await revealSocialPassphrase(password));
    });

  const copy = () => {
    if (!passphrase) {
      return;
    }
    window.electronAPI.clipboardWriteText(passphrase);
    setTimeout(() => window.electronAPI.clipboardClear(), 30_000);
    toast({ description: "Social passphrase copied to clipboard", status: "success" });
  };

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.CloseTrigger aria-label="Close" />
            <Dialog.Header>
              <h2 className="font-semibold">Reveal Social Passphrase</h2>
            </Dialog.Header>
            <Dialog.Body>
              <p className="mbe-4 text-sm text-gray-400">
                Enter your master password to reveal the passphrase used to recover your social
                accounts.
              </p>
              {passphrase ? (
                <>
                  <p className="
                    rounded-sm border border-gray-500 bg-gray-900 p-3 font-mono
                    text-sm break-all
                  ">
                    {passphrase}
                  </p>
                  <Button
                    className="mbs-4 inline-full"
                    onClick={copy}
                    type="button"
                    variant="outline"
                  >
                    Copy to clipboard
                  </Button>
                </>
              ) : (
                <Field.Root invalid={!!errors.password}>
                  <PasswordInput
                    data-testid="social-passphrase-master-password"
                    inputName="password"
                    label="Master Password"
                    placeholder="Enter your master password"
                  />
                  {errors.password && (
                    <FormErrorMessage>{errors.password.message}</FormErrorMessage>
                  )}
                </Field.Root>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              {passphrase ? (
                <Button className="inline-full" onClick={onClose} size="lg" type="button">
                  Done
                </Button>
              ) : (
                <Button className="inline-full" loading={isLoading} size="lg" type="submit">
                  Reveal
                </Button>
              )}
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
