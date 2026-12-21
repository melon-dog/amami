import { Button, Dialog, Field } from "@amami/components";
import { type MnemonicAccount } from "@amami/core";
import { useGetDecryptedMnemonic } from "@amami/state";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { type PqScanResult, usePqKeyDiscovery } from "./usePqKeyDiscovery";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * Derives every TZIP key of an account seed and caches them, showing the
 * progress of the scan.
 */
export const KeyringScanModal = ({
  account,
  onClose,
}: {
  account: MnemonicAccount;
  onClose: () => void;
}) => {
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const { scan, cancel, isScanning, progress } = usePqKeyDiscovery();
  const [result, setResult] = useState<PqScanResult>();
  const [error, setError] = useState<string>();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onStart = async ({ password }: { password: string }) => {
    setError(undefined);
    try {
      const mnemonic = await getDecryptedMnemonic(account, password);
      setResult(
        await scan({ mnemonic, seedFingerPrint: account.seedFingerPrint })
      );
    } catch (caught) {
      setError(messageOf(caught));
    }
  };

  return (
    <FormProvider {...form}>
      <Dialog.Root open onOpenChange={({ open }) => !open && !isScanning && onClose()}>
        <Dialog.Positioner>
          <Dialog.Content data-testid="keyring-scan-modal" size="md">
            <Dialog.CloseTrigger aria-label="Close" disabled={isScanning} />
            <ModalHeader
              className="mbe-6"
              icon={<KeyIcon className="block-6 inline-6" />}
              subtitle="Derives every post-quantum key of this seed and caches them to speed up future discovery."
              title="Scan keys from seed"
            />
            {(isScanning || progress) && (
              <Dialog.Body>
                <div
                  className="
                    relative overflow-hidden rounded-full bg-gray-800 block-1
                    inline-full
                  "
                  data-testid="scan-progress-bar"
                >
                  <div
                    className="
                      rounded-full bg-green transition-[width] block-full
                    "
                    style={{
                      width: `${progress ? (progress.keyIndex / progress.keysPerAccount) * 100 : 0}%`,
                    }}
                  />
                </div>
                <p
                  className="mbs-3 font-mono text-xs text-gray-400"
                  data-testid="scan-progress-text"
                >
                  {progress
                    ? `Account ${progress.accountIndex} · ${progress.keyIndex} of ${progress.keysPerAccount}`
                    : "Preparing…"}
                </p>
                <p className="m-0 font-mono text-xs text-gray-450">
                  {progress?.derived ?? 0} derived · {progress?.matched ?? 0} matched
                </p>
                <Button
                  className="mbs-4 inline-full"
                  data-testid="scan-cancel"
                  onClick={cancel}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  Cancel
                </Button>
              </Dialog.Body>
            )}
            {result && (
              <Dialog.Body data-testid="scan-result">
                <p className="m-0 text-sm text-gray-200">
                  {result.derived} keys derived · {result.matched} matched
                </p>
                <p className="mbs-1 text-xs text-gray-400">
                  {result.accounts} account(s) scanned in{" "}
                  {(result.elapsedMs / 1000).toFixed(1)} s.
                </p>
                <Button
                  className="mbs-4 inline-full"
                  data-testid="scan-close"
                  onClick={onClose}
                  size="lg"
                  type="button"
                >
                  Close
                </Button>
              </Dialog.Body>
            )}
            {!isScanning && !progress && !result && (
              <form onSubmit={handleSubmit(onStart)}>
                <Dialog.Body>
                  <Field.Root invalid={!!errors.password}>
                    <PasswordInput
                      data-testid="scan-password"
                      inputName="password"
                      placeholder="Enter your password"
                    />
                    {errors.password && (
                      <FormErrorMessage>
                        {errors.password.message}
                      </FormErrorMessage>
                    )}
                  </Field.Root>
                  {error && (
                    <p className="mbs-3 text-xs text-orange-light" data-testid="scan-error">
                      {error}
                    </p>
                  )}
                </Dialog.Body>
                <Dialog.Footer>
                  <Button
                    className="inline-full"
                    data-testid="scan-start"
                    disabled={!isValid}
                    size="lg"
                    type="submit"
                  >
                    Start scan
                  </Button>
                </Dialog.Footer>
              </form>
            )}
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    </FormProvider>
  );
};
