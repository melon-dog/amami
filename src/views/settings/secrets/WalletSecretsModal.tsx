import { Button, Dialog, Field, PASSWORD_MODAL_SIZE, cn } from "@amami/components";
import { type MnemonicAccount } from "@amami/core";
import {
  useAppSelector,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useValidateMasterPassword,
} from "@amami/state";
import { useEffect, useMemo, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { LockIcon } from "../../../assets/icons";
import { PqScanProgress } from "../../../components/StatefulAccounts/PqScanProgress";
import { KEYS_PER_ACCOUNT, usePqKeyDiscovery } from "../../../components/StatefulAccounts/usePqKeyDiscovery";
import { useSeedKeyRecovery } from "../../../components/StatefulAccounts/useSeedKeyRecovery";
import { FormErrorMessage } from "../../../components/FormErrorMessage";
import { ModalHeader } from "../../../components/ModalHeader";
import { PasswordInput } from "../../../components/PasswordInput";
import { useHasOverflowY } from "../../../hooks/useHasOverflowY";
import { type WalletSecretEntry, useWalletSecrets } from "./useWalletSecrets";
import { WalletSecretsList } from "./WalletSecretsList";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * Lists every secret stored by the wallet and decrypts them one at a time on
 * demand. The password stays in this component's state: it is never dispatched
 * to the store, logged or persisted.
 */
export const WalletSecretsModal = () => {
  const liveEntries = useWalletSecrets();
  const validateMasterPassword = useValidateMasterPassword();
  const accounts = useAppSelector(state => state.accounts.items);
  const network = useSelectedNetwork();
  const syncAccountKeyring = useSyncAccountKeyring();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const { scan, cancel, clearProgress, progress } = usePqKeyDiscovery();
  const recoverMatchedKeys = useSeedKeyRecovery();
  const [password, setPassword] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [seedIndex, setSeedIndex] = useState<number>();
  const [scanSummary, setScanSummary] = useState<string>();
  const [isScanAll, setIsScanAll] = useState(false);
  // Keep the list stable while the scan stores secrets, then refresh once.
  const [frozenEntries, setFrozenEntries] = useState<WalletSecretEntry[]>();
  const entries = frozenEntries ?? liveEntries;
  const { hasOverflow, setNode } = useHasOverflowY<HTMLDivElement>(entries);
  const cancelRef = useRef(cancel);
  cancelRef.current = cancel;

  useEffect(
    () => () => {
      cancelRef.current();
    },
    []
  );
  const mnemonicAccounts = useMemo(
    () =>
      accounts.filter(
        (account): account is MnemonicAccount => account.type === "mnemonic"
      ),
    [accounts]
  );
  const seeds = useMemo(
    () => [...new Set(mnemonicAccounts.map(a => a.seedFingerPrint))],
    [mnemonicAccounts]
  );
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onScanAll = async () => {
    if (!password) {
      return;
    }
    setScanSummary(undefined);
    setFrozenEntries(liveEntries);
    setIsScanAll(true);
    let matched = 0;
    let recovered = 0;
    let elapsedMs = 0;
    // One bar for every account of every seed, not one per seed.
    const progressTotalKeys = mnemonicAccounts.length * KEYS_PER_ACCOUNT;
    let progressBase = { keyIndex: 0, derived: 0, matched: 0 };
    try {
      for (let index = 0; index < seeds.length; index++) {
        const seed = seeds[index];
        const account = mnemonicAccounts.find(a => a.seedFingerPrint === seed);
        if (!account) {
          continue;
        }
        const seedAccounts = mnemonicAccounts.filter(
          candidate => candidate.seedFingerPrint === seed
        );
        setSeedIndex(index);
        try {
          // The matching is scoped to the selected network, so refresh the
          // keyrings of the seed first (best effort, like Manage keyring).
          for (const groupAccount of seedAccounts) {
            await syncAccountKeyring(groupAccount, network).catch(
              () => undefined
            );
          }
          const mnemonic = await getDecryptedMnemonic(account, password);
          const result = await scan({
            mnemonic,
            seedFingerPrint: seed,
            progressBase,
            progressTotalKeys,
          });
          progressBase = {
            keyIndex:
              progressBase.keyIndex + seedAccounts.length * KEYS_PER_ACCOUNT,
            derived: progressBase.derived + result.derived,
            matched: progressBase.matched + result.matched,
          };
          matched += result.matched;
          elapsedMs += result.elapsedMs;
          const recovery = await recoverMatchedKeys({
            mnemonic,
            seedFingerPrint: seed,
            password,
          });
          recovered += recovery.recovered;
        } catch {
          // A seed which cannot be decrypted is skipped.
        }
      }
      setSeedIndex(undefined);
      setIsScanAll(false);
      setScanSummary(
        `${matched} key(s) matched · ${recovered} recovered across ${seeds.length} seed(s) in ${(elapsedMs / 1000).toFixed(1)} s.`
      );
    } finally {
      setFrozenEntries(undefined);
      clearProgress();
    }
  };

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
            mbs-6 flex min-block-0 flex-1 flex-col overflow-hidden ps-5 pe-6
          ">
            <div
              className={cn(
                `
                  min-block-0 flex-1 overflow-x-hidden overflow-y-auto pbe-4
                  ease-out motion-safe:transition-[padding-inline-end]
                  motion-safe:duration-150
                `,
                hasOverflow && "pe-6"
              )}
              data-testid="wallet-secrets-scroll"
              ref={setNode}
            >
              <WalletSecretsList entries={entries} password={password} />
            </div>
            <div
              className="
                flex shrink-0 flex-col gap-3 border-bs border-gray-800 pbs-4
              "
              data-testid="wallet-secrets-scan-section"
            >
              <p className="
                m-0 text-xs font-semibold tracking-[0.08em] text-gray-450
                uppercase
              ">
                Seed key scan on {network.name}
              </p>
              {isScanAll ? (
                <>
                  <PqScanProgress progress={progress} />
                  <p
                    className="m-0 font-mono text-xs text-gray-450"
                    data-testid="wallet-secrets-scan-seed"
                  >
                    Seed {(seedIndex ?? 0) + 1} of {seeds.length}
                  </p>
                </>
              ) : (
                <>
                  {scanSummary && (
                    <p
                      className="m-0 text-xs text-gray-400"
                      data-testid="wallet-secrets-scan-summary"
                    >
                      {scanSummary}
                    </p>
                  )}
                  <Button
                    data-testid="wallet-secrets-scan"
                    disabled={seeds.length === 0}
                    onClick={() => void onScanAll()}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Scan keys from seed
                  </Button>
                </>
              )}
            </div>
          </Dialog.Body>
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
