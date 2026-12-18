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
  useSaveAccountKeyring,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import {
  type ViennaKeyScheme,
  getSchemeFromPublicKey,
  submitUpgradeAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";
import { FormProvider, useForm } from "react-hook-form";

import { ReloadIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { PasswordInput } from "../PasswordInput";
import { useRotateDefaultKey } from "./useRotateDefaultKey";

export const UpgradeAccountModal = ({ account }: { account: ImplicitAccount }) => {
  const { onClose } = useDynamicModalContext();
  const network = useSelectedNetwork();
  const getSecretKey = useGetSecretKey();
  const saveAccountKeyring = useSaveAccountKeyring();
  const rotateDefaultKey = useRotateDefaultKey();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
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
      const secretKey = await getSecretKey(
        account as MnemonicAccount | SecretKeyAccount,
        password
      );
      const rescueKey = await generateViennaKeyMaterial(
        "rescue_key",
        "slh-dsa-sha2-128s"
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
      const upgrade = await submitUpgradeAccountOperation({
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
      });
      await waitForViennaOperation(toolkit.rpc, upgrade.opHash);
      await saveAccountKeyring({
        pkh: account.address.pkh,
        keyring: interimKeyring,
        password,
        addedSecrets: { rescue_key: rescueKey.secretKey },
      });

      try {
        await rotateDefaultKey({
          account: { ...account, keyring: interimKeyring },
          keyring: interimKeyring,
          password,
          secrets: {
            default: secretKey,
            rescue_key: rescueKey.secretKey,
          },
        });
        toast({
          description:
            "Account upgraded to a stateful Vienna account with an SLH-DSA default key.",
          status: "success",
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        toast({
          description: `Account upgraded, but rotating the default key failed: ${message}. Use Manage keyring to rotate the default key later.`,
          status: "error",
          isClosable: true,
          duration: 15000,
        });
      }
      onClose();
    });

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            icon={<ReloadIcon className="block-6 inline-6" />}
            subtitle="Calls the Vienna upgrader contract with a new SLH-DSA rescue key and then rotates the default signing key to SLH-DSA."
            title="Upgrade to stateful account"
          />
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.Body className="mbs-6 overflow-y-auto min-block-0">
              <p className="text-sm text-gray-400">
                This experimental flow needs a Vienna-capable node (currently available on
                experimental networks only).
              </p>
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
                disabled={!isValid || isLoading}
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
