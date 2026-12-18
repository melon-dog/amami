import { Button, Field } from "@amami/components";
import {
  type TzaAccountMaterial,
  generateTzaAccountMaterial,
  prepareTzaAccount,
  useAsyncActionHandler,
  useGetNextAvailableAccountLabels,
  useSavePreparedTzaAccount,
  useSelectedNetwork,
  useValidateMasterPassword,
} from "@amami/state";
import { submitInitAccountOperation } from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { CopyableText } from "../CopyableText";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalContentWrapper } from "../Onboarding/ModalContentWrapper";
import { PasswordInput } from "../PasswordInput";

const TZA_ACCOUNT_LABEL = "tza Account";

export const CreateTzaAccount = ({ onClose }: { onClose: () => void }) => {
  const network = useSelectedNetwork();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const savePreparedTzaAccount = useSavePreparedTzaAccount();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [material, setMaterial] = useState<TzaAccountMaterial>();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onGenerate = () =>
    handleAsyncAction(async () => {
      setMaterial(await generateTzaAccountMaterial());
    });

  const onSubmit = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      if (!material) {
        return;
      }
      await validateMasterPassword?.(password);
      const toolkit = new TezosToolkit(network.rpcUrl);
      await submitInitAccountOperation({
        rpc: toolkit.rpc,
        keys: material.keys,
        salt: material.salt,
      });
      const label = getNextAvailableAccountLabels(TZA_ACCOUNT_LABEL)[0];
      const prepared = await prepareTzaAccount({ material, label, password });
      await savePreparedTzaAccount(prepared);
      toast({ description: "tza account created!", status: "success" });
      onClose();
    });

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Experimental Vienna account. It needs an on-chain Init_account signed by its keyring."
      title="Create tza Account"
    >
      {!material ? (
        <div className="flex flex-col gap-4 inline-full">
          <p className="text-sm text-gray-400">
            A fresh keyring with an ML-DSA-44 default key and the mandatory SLH-DSA
            rescue key will be generated locally.
          </p>
          <Button
            className="inline-full"
            data-testid="generate-tza-material"
            loading={isLoading}
            onClick={onGenerate}
            size="lg"
          >
            Generate tza address
          </Button>
        </div>
      ) : (
        <FormProvider {...form}>
          <form
            className="flex flex-col gap-4 inline-full"
            onSubmit={handleSubmit(onSubmit)}
          >
            <p className="text-sm text-gray-400">
              Send tez to this counterfactual address to fund its Init_account, then
              initialize it with your password. The faucet can fund a tza address
              directly on Vienna testnets; otherwise send from a funded account. Keep
              this window open until initialized: the salt and keys exist only in memory
              until then.
            </p>
            <p className="mbe-1 text-xs text-gray-450">Counterfactual tza address</p>
            <div
              className="rounded-md border border-gray-600 bg-gray-800 p-3"
              data-testid="tza-address"
            >
              <CopyableText
                displayText={material.address}
                copyValue={material.address}
                copyAriaLabel="Copy tza address"
                textClassName="font-mono text-xs break-all"
              />
            </div>
            <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="tza-key-list">
              {material.keys.map(key => (
                <li
                  key={key.name}
                  className="text-xs text-gray-400"
                  data-testid={`tza-key-${key.name}`}
                >
                  {key.name} — {key.scheme}
                </li>
              ))}
            </ul>
            <Field.Root invalid={!!errors.password}>
              <PasswordInput
                data-testid="password"
                inputName="password"
                placeholder="Enter your password"
              />
              {errors.password && (
                <FormErrorMessage>{errors.password.message}</FormErrorMessage>
              )}
            </Field.Root>
            <Button
              className="inline-full"
              data-testid="initialize-tza-account"
              disabled={!isValid || isLoading}
              loading={isLoading}
              size="lg"
              type="submit"
            >
              Initialize account
            </Button>
          </form>
        </FormProvider>
      )}
    </ModalContentWrapper>
  );
};
