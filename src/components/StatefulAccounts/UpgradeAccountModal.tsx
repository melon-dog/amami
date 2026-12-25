import {
  Button,
  Checkbox,
  Dialog,
  Field,
  cn,
  useDynamicModalContext,
} from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  generateViennaKeyMaterial,
  useAsyncActionHandler,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import {
  formatTezAmount,
  getManagerKey,
  getRpcAccountStates,
  getRpcChainId,
  upgradeAcknowledgmentStatement,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { QuantumIcon } from "../../assets/icons";
import { useHasOverflowY } from "../../hooks/useHasOverflowY";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { NetworkLabel } from "../SendFlow/FormPageHeader";
import { type CustomRescueKeyState } from "./CustomRescueKeyField";
import { type RescueKeyMaterial } from "./rescueKeyInput";
import { type RescueKeySource, RescueKeySourceSelector } from "./RescueKeySourceSelector";
import { usePqKeyDerivation } from "./usePqKeyDerivation";
import { hasInsecureSigningKey } from "./upgradeEligibility";
import { minimumUpgradeBalanceMutez } from "./upgradeFunding";
import { useRotateDefaultKey } from "./useRotateDefaultKey";
import { UpgradeSuccessModal } from "./UpgradeSuccessModal";
import { UpgradeSummary } from "./UpgradeSummary";
import { useUpgradeAccount } from "./useUpgradeAccount";

export const UpgradeAccountModal = ({ account }: { account: ImplicitAccount }) => {
  const { onClose, openWith } = useDynamicModalContext();
  const network = useSelectedNetwork();
  const upgradeAccount = useUpgradeAccount();
  const validateMasterPassword = useValidateMasterPassword();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const rescueKeyDerivation = usePqKeyDerivation();
  const rotateDefaultKey = useRotateDefaultKey();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();


  const [upgradeMaterial, setUpgradeMaterial] = useState<{
    rescueKey: Awaited<ReturnType<typeof generateViennaKeyMaterial>>;
    chainId: string;
  }>();
  const [materialError, setMaterialError] = useState<string>();
  const [materialAttempt, setMaterialAttempt] = useState(0);
  const [customRescueKey, setCustomRescueKey] = useState<CustomRescueKeyState>({
    enabled: false,
  });
  const [rescueKeySource, setRescueKeySource] = useState<RescueKeySource>(
    account.type === "mnemonic" ? "seed" : "random"
  );
  const [password, setPassword] = useState<string>();
  const [preparedRescueKey, setPreparedRescueKey] = useState<RescueKeyMaterial>();
  const [randomTz5Accepted, setRandomTz5Accepted] = useState(false);
  const [balance, setBalance] = useState<number>();
  const [managerKey, setManagerKey] = useState<string>();
  // The synced keyring cache decides whether only the final rotation is
  // left. The submit path re-checks on-chain, so a stale cache is safe.
  const mode: "full" | "rotate" | "secure" = !account.keyring
    ? "full"
    : hasInsecureSigningKey(account)
      ? "rotate"
      : "secure";

  const minimumMutez = useMemo(() => {
    if (mode === "rotate") {
      return minimumUpgradeBalanceMutez({
        account,
        needsReveal: false,
        mode: "rotate",
      });
    }
    if (!preparedRescueKey) {
      return undefined;
    }

    return minimumUpgradeBalanceMutez({
      account,
      rescuePublicKey: preparedRescueKey.publicKey,
      needsReveal: managerKey === undefined,
    });
  }, [account, managerKey, mode, preparedRescueKey]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getRpcAccountStates([account.address.pkh], network),
      getManagerKey(account.address.pkh, network),
    ])
      .then(([states, manager]) => {
        if (!cancelled) {
          setBalance(states[0].balance);
          setManagerKey(manager);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [account.address.pkh, network]);

  const hasSeed = account.type === "mnemonic";


  useEffect(() => {
    if (mode !== "full") {
      return;
    }
    let cancelled = false;
    setUpgradeMaterial(undefined);
    setMaterialError(undefined);
    void Promise.all([
      generateViennaKeyMaterial("rescue_key", "slh-dsa-sha2-128s"),
      getRpcChainId(network.rpcUrl),
    ])
      .then(([rescueKey, chainId]) => {
        if (!cancelled) {
          setUpgradeMaterial({ rescueKey, chainId });
        }
      })
      .catch(error => {
        if (!cancelled) {
          setMaterialError(
            error instanceof Error ? error.message : String(error)
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mode, network.rpcUrl, materialAttempt]);

  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const isReview = password !== undefined;
  const { hasOverflow, setNode } = useHasOverflowY<HTMLDivElement>(
    `${rescueKeySource}:${isReview}`
  );

  const onPrepare = ({ password: value }: { password: string }) =>
    handleAsyncAction(async () => {
      await validateMasterPassword?.(value);
      if (mode === "rotate") {
        setPassword(value);
        return;
      }
      let next: RescueKeyMaterial | undefined;
      switch (rescueKeySource) {
        case "seed": {
          const mnemonicAccount = account as Extract<
            ImplicitAccount,
            { type: "mnemonic" }
          >;
          next = rescueKeyDerivation.deriveNextRescueKey({
            mnemonic: await getDecryptedMnemonic(mnemonicAccount, value),
            seedFingerPrint: mnemonicAccount.seedFingerPrint,
            pkh: mnemonicAccount.address.pkh,
          });
          break;
        }
        case "random":
          next = upgradeMaterial?.rescueKey;
          break;
        case "custom":
          next = customRescueKey.key;
          break;
      }
      if (!next) {
        throw new CustomError(
          "The upgrade material is not ready. Retry once the node responds."
        );
      }
      setPreparedRescueKey(next);
      setPassword(value);
    });

  const onSubmit = () =>
    handleAsyncAction(async () => {
      if (!password || (mode === "full" && !preparedRescueKey)) {
        throw new CustomError(
          "The upgrade material is not ready. Retry once the node responds."
        );
      }
      if (!hasSeed && !randomTz5Accepted) {
        throw new CustomError(
          "This account has no seed phrase: accept generating a random tz5 key to upgrade it."
        );
      }
      const tz5Key = hasSeed
        ? rescueKeyDerivation.deriveNextKeyringKey({
          mnemonic: await getDecryptedMnemonic(account, password),
          seedFingerPrint: account.seedFingerPrint,
          pkh: account.address.pkh,
          scheme: "ml-dsa-44",
        })
        : await generateViennaKeyMaterial("default", "ml-dsa-44");
      const result = await upgradeAccount({
        account,
        password,
        rescueKey: preparedRescueKey,
        tz5Key,
      });
      await openWith(
        <UpgradeSuccessModal
          account={result.account}
          onRetryRotation={
            result.rotation === "failed"
              ? () =>
                rotateDefaultKey({
                  account: result.account,
                  password,
                  tz5Key,
                }).then(() => undefined)
              : undefined
          }
          requiresBackup={rescueKeySource !== "seed" || !hasSeed}
          rotationError={result.error}
        />,
        { size: "md" }
      );
    });

  const statement =
    upgradeMaterial && preparedRescueKey
      ? upgradeAcknowledgmentStatement({
          account: account.address.pkh,
          chainId: upgradeMaterial.chainId,
          rescuePublicKey: preparedRescueKey.publicKey,
        })
      : undefined;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content
          className="flex flex-col max-block-[calc(100vh-4rem)]"
          size="lg"
        >
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            icon={<QuantumIcon className="block-6 inline-6" />}
            subtitle="Future-proof your account without changing your address."
            title="Upgrade your account"
          />
          <Dialog.Body
            className={cn(
              `
                mbs-2 overflow-y-auto ease-out min-block-0
                motion-safe:transition-[padding-inline-end]
                motion-safe:duration-150
              `,
              hasOverflow && "pe-6"
            )}
            ref={setNode}
          >
            <div className="mbe-4">
              <NetworkLabel network={network} />
            </div>
            {mode === "secure" && (
              <div
                className="
                  mbs-4 rounded-md border border-border bg-surface-raised p-3
                "
                data-testid="upgrade-already-secure"
              >
                <p className="m-0 text-sm text-text">
                  This account already signs with a post-quantum key.
                </p>
              </div>
            )}
            {(mode === "full" || mode === "rotate") && (
              <>
            <UpgradeSummary
              account={account}
              rescuePublicKey={isReview ? preparedRescueKey?.publicKey : undefined}
              statement={isReview ? statement : undefined}
            />
            {mode === "rotate" && (
              <p className="mbs-4 text-sm text-text-muted" data-testid="upgrade-rotate-only">
                This account is already stateful. Only its insecure signing
                key will be replaced by a post-quantum one; the rescue key is
                kept.
              </p>
            )}
            {mode === "full" && !upgradeMaterial && !materialError && (
              <p
                className="mbs-4 text-xs text-text-muted"
                data-testid="upgrade-material-loading"
              >
                Preparing your rescue key…
              </p>
            )}
            {mode === "full" && materialError && (
              <div
                className="
                  mbs-4 flex items-center justify-between gap-2 rounded-md
                  border border-danger/50 bg-surface-raised p-3
                "
                data-testid="upgrade-material-error"
              >
                <p className="m-0 text-xs text-danger-light">
                  We couldn't prepare your rescue key. Check your connection
                  and try again.
                </p>
                <Button
                  data-testid="retry-upgrade-material"
                  onClick={() => setMaterialAttempt(value => value + 1)}
                  size="xs"
                  variant="outline"
                >
                  Retry
                </Button>
              </div>
            )}
            {!isReview && (
              <>
                {mode === "full" && (
                <div className="mbs-4">
                  <RescueKeySourceSelector
                    hasSeed={account.type === "mnemonic"}
                    onChange={source => {
                      setRescueKeySource(source);
                      if (source !== "custom") {
                        setCustomRescueKey({ enabled: false });
                      }
                    }}
                    onCustomRescueKeyChange={setCustomRescueKey}
                    value={rescueKeySource}
                  />
                </div>
                )}
                <Field.Root className="mbs-4" invalid={!!errors.password}>
                  <PasswordInput
                    data-testid="password"
                    inputName="password"
                    placeholder="Enter your password"
                  />
                  {errors.password && (
                    <FormErrorMessage>
                      {errors.password.message}
                    </FormErrorMessage>
                  )}
                </Field.Root>
                {!hasSeed && (
                  <Checkbox.Root
                    checked={randomTz5Accepted}
                    className="mbs-4 items-start text-sm text-text"
                    data-testid="random-tz5-checkbox"
                    onCheckedChange={({ checked }) =>
                      setRandomTz5Accepted(checked)
                    }
                  >
                    <Checkbox.Control className="mbs-1">
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <Checkbox.Label
                      className="text-text"
                      data-testid="random-tz5-option"
                    >
                      This account has no seed phrase. Generate a random tz5
                      key as the new default; it cannot be recovered from a
                      seed, so download a backup afterwards.
                    </Checkbox.Label>
                  </Checkbox.Root>
                )}
              </>
            )}
            {isReview &&
              balance !== undefined &&
              minimumMutez !== undefined &&
              balance < minimumMutez && (
                <p
                  className="mbs-4 text-sm text-warning-light"
                  data-testid="upgrade-balance-shortfall"
                >
                  This account needs{" "}
                  {formatTezAmount(minimumMutez - balance)} tez more to cover
                  the operations.
                </p>
              )}
              </>
            )}
          </Dialog.Body>
          <Dialog.Footer className="mbs-4">
            {mode === "secure" ? (
              <Button
                className="inline-full"
                data-testid="upgrade-account-close"
                onClick={onClose}
                size="lg"
                type="button"
              >
                Close
              </Button>
            ) : isReview ? (
              <Button
                className="inline-full"
                data-testid="upgrade-account-submit"
                disabled={
                  (mode === "full" && !preparedRescueKey) ||
                  isLoading ||
                  (!hasSeed && !randomTz5Accepted)
                }
                loading={isLoading}
                onClick={onSubmit}
                size="lg"
                type="button"
              >
                Upgrade account
              </Button>
            ) : (
              <Button
                className="inline-full"
                data-testid="upgrade-account-continue"
                disabled={
                  !isValid ||
                  isLoading ||
                  (mode === "full" && !upgradeMaterial) ||
                  (mode === "full" &&
                    rescueKeySource === "custom" &&
                    !customRescueKey.key)
                }
                loading={isLoading}
                onClick={handleSubmit(onPrepare)}
                size="lg"
                type="button"
              >
                Continue
              </Button>
            )}
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
