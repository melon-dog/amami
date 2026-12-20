import { Button, Dialog, Field, useDynamicModalContext } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  generateViennaKeyMaterial,
  useAsyncActionHandler,
  useSelectedNetwork,
} from "@amami/state";
import { getRpcChainId, upgradeAcknowledgmentStatement } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { QuantumIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { NetworkLabel } from "../SendFlow/FormPageHeader";
import { CustomRescueKeyField, type CustomRescueKeyState } from "./CustomRescueKeyField";
import { UpgradeSuccessModal } from "./UpgradeSuccessModal";
import { UpgradeSummary } from "./UpgradeSummary";
import { useUpgradeAccount } from "./useUpgradeAccount";

export const UpgradeAccountModal = ({ account }: { account: ImplicitAccount }) => {
  const { openWith } = useDynamicModalContext();
  const network = useSelectedNetwork();
  const upgradeAccount = useUpgradeAccount();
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
  const rescueKey = customRescueKey.key ?? upgradeMaterial?.rescueKey;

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
      if (!rescueKey) {
        throw new CustomError(
          "The upgrade material is not ready. Retry once the node responds."
        );
      }
      const updatedAccount = await upgradeAccount({
        account,
        password,
        rescueKey,
      });
      await openWith(<UpgradeSuccessModal account={updatedAccount} />, {
        size: "md",
      });
    });

  const statement =
    upgradeMaterial && rescueKey
      ? upgradeAcknowledgmentStatement({
        account: account.address.pkh,
        chainId: upgradeMaterial.chainId,
        rescuePublicKey: rescueKey.publicKey,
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
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.Body className="mbs-2 overflow-y-auto min-block-0">
              <div className="mbe-4">
                <NetworkLabel network={network} />
              </div>
              <UpgradeSummary
                account={account}
                rescuePublicKey={rescueKey?.publicKey}
                statement={statement}
              />
              {!upgradeMaterial && !materialError && (
                <p
                  className="mbs-4 text-xs text-gray-400"
                  data-testid="upgrade-material-loading"
                >
                  Preparing your rescue key…
                </p>
              )}
              {materialError && (
                <div
                  className="
                    mbs-4 flex items-center justify-between gap-2 rounded-md
                    border border-orange/50 bg-gray-800 p-3
                  "
                  data-testid="upgrade-material-error"
                >
                  <p className="m-0 text-xs text-orange-light">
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
              <div className="mbs-4">
                <CustomRescueKeyField onChange={setCustomRescueKey} />
              </div>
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
                disabled={
                  !isValid ||
                  isLoading ||
                  !upgradeMaterial ||
                  (customRescueKey.enabled && !customRescueKey.key)
                }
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
