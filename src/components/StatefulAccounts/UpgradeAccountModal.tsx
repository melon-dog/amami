import { Button, Dialog, Field, useDynamicModalContext } from "@amami/components";
import {
  type ImplicitAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
} from "@amami/core";
import {
  generateViennaKeyMaterial,
  useAsyncActionHandler,
  useGetSecretKey,
  usePendingKeyringSecret,
  useSaveAccountKeyring,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useValidateMasterPassword,
} from "@amami/state";
import {
  type ViennaKeyScheme,
  getRpcChainId,
  getSchemeFromPublicKey,
  submitUpgradeAccountOperation,
  upgradeAcknowledgmentStatement,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { ReloadIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { withKeyringBackupNotice } from "./keyringBackupNotice";

export const UpgradeAccountModal = ({ account }: { account: ImplicitAccount }) => {
  const { onClose } = useDynamicModalContext();
  const network = useSelectedNetwork();
  const getSecretKey = useGetSecretKey();
  const pendingSecret = usePendingKeyringSecret();
  const saveAccountKeyring = useSaveAccountKeyring();
  const syncAccountKeyring = useSyncAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [upgradeMaterial, setUpgradeMaterial] = useState<{
    rescueKey: Awaited<ReturnType<typeof generateViennaKeyMaterial>>;
    chainId: string;
  }>();
  const [materialError, setMaterialError] = useState<string>();
  const [materialAttempt, setMaterialAttempt] = useState(0);

  useEffect(() => {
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
  }, [network.rpcUrl, materialAttempt]);

  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      if (account.type !== "mnemonic" && account.type !== "secret_key") {
        throw new CustomError("Only mnemonic and secret-key accounts can be upgraded.");
      }
      const scheme = getSchemeFromPublicKey(account.pk);
      if (!scheme || scheme === "bls48") {
        throw new CustomError("Unsupported account key scheme for Vienna.");
      }
      await validateMasterPassword?.(password);
      const synced = await syncAccountKeyring(account, network);
      if (synced.status === "synced") {
        throw new CustomError(
          "This account is already a stateful account on the selected network."
        );
      }
      if (!upgradeMaterial) {
        throw new CustomError(
          "The upgrade material is not ready. Retry once the node responds."
        );
      }
      const { rescueKey } = upgradeMaterial;
      const secretKey = await getSecretKey(
        account as MnemonicAccount | SecretKeyAccount,
        password
      );
      const interimKeyring = {
        keys: [
          {
            name: "default",
            scheme,
            publicKey: account.pk,
          },
          {
            name: "rescue_key",
            scheme: rescueKey.scheme,
            publicKey: rescueKey.publicKey,
          },
        ],
      };
      const toolkit = new TezosToolkit(network.rpcUrl);
      await pendingSecret.run(
        {
          pkh: account.address.pkh,
          keyName: "rescue_key",
          publicKey: rescueKey.publicKey,
          secretKey: rescueKey.secretKey,
          password,
        },
        () =>
          submitUpgradeAccountOperation({
            rpc: toolkit.rpc,
            account: account.address.pkh,
            publicKey: account.pk,
            rescueKey: {
              publicKey: rescueKey.publicKey,
              secretKey: rescueKey.secretKey,
            },
            acknowledgmentKey: {
              scheme: scheme as ViennaKeyScheme,
              secretKey,
            },
          }),
        submitted => waitForViennaOperation(toolkit.rpc, submitted.opHash)
      );
      await saveAccountKeyring({
        pkh: account.address.pkh,
        keyring: interimKeyring,
        password,
      });
      await syncAccountKeyring(account, network).catch(() => undefined);
      toast({
        description: withKeyringBackupNotice(
          "Account upgraded to a stateful Vienna account with an SLH-DSA rescue key."
        ),
        status: "success",
      });
      onClose();
    });

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            icon={<ReloadIcon className="block-6 inline-6" />}
            subtitle="Calls the Vienna upgrader contract with a new SLH-DSA rescue key and keeps your current key as the default. You can rotate the default key later from Manage keyring."
            title="Upgrade to stateful account"
          />
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.Body className="mbs-6 overflow-y-auto min-block-0">
              <p className="text-sm text-gray-400">
                This experimental flow needs a Vienna-capable node (currently available on
                experimental networks only).
              </p>
              <p
                className="mbs-3 text-xs text-gray-400"
                data-testid="upgrade-backup-reminder"
              >
                This upgrade creates a new SLH-DSA rescue key. Download a new Amami
                backup afterward so the new rescue key is included.
              </p>
              {upgradeMaterial ? (
                <div
                  className="
                    mbs-4 rounded-md border border-gray-600 bg-gray-800 p-3
                  "
                  data-testid="upgrade-acknowledgment"
                >
                  <p className="mbe-1 text-xs text-gray-400">
                    You will sign this exact acknowledgment statement:
                  </p>
                  <p className="
                    m-0 font-mono text-xs wrap-break-word text-gray-200
                  ">
                    {upgradeAcknowledgmentStatement({
                      account: account.address.pkh,
                      chainId: upgradeMaterial.chainId,
                      rescuePublicKey: upgradeMaterial.rescueKey.publicKey,
                    })}
                  </p>
                </div>
              ) : materialError ? (
                <div
                  className="
                    mbs-4 flex items-center justify-between gap-2 rounded-md
                    border border-orange/50 bg-gray-800 p-3
                  "
                  data-testid="upgrade-material-error"
                >
                  <p className="m-0 text-xs text-orange-light">
                    Unable to prepare the upgrade: {materialError}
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
              ) : (
                <p
                  className="mbs-4 text-xs text-gray-400"
                  data-testid="upgrade-material-loading"
                >
                  Preparing the rescue key and chain id…
                </p>
              )}
              <Field.Root className="mbs-4" invalid={!!errors.password}>
                <PasswordInput
                  data-testid="password"
                  inputName="password"
                  placeholder="Enter your password"
                />
                {errors.password && (
                  <FormErrorMessage>{errors.password.message}</FormErrorMessage>
                )}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer className="mbs-4">
              <Button
                className="inline-full"
                data-testid="upgrade-account-submit"
                disabled={!isValid || isLoading || !upgradeMaterial}
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Upgrade account
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
