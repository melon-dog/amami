import { Button, Field } from "@amami/components";
import {
  decryptPreparedTzaAccountKeys,
  generateTzaAccountMaterial,
  prepareTzaAccount,
  useAsyncActionHandler,
  useGetNextAvailableAccountLabels,
  useRemoveTzaDraft,
  useSavePreparedTzaAccount,
  useSaveTzaDraft,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useTzaDraft,
  useValidateMasterPassword,
} from "@amami/state";
import {
  hexToBytes,
  submitInitAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { CopyableText } from "../CopyableText";
import { truncateHash } from "../HashText";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalContentWrapper } from "../Onboarding/ModalContentWrapper";
import { PasswordInput } from "../PasswordInput";
import { withKeyringBackupNotice } from "./keyringBackupNotice";

const TZA_ACCOUNT_LABEL = "tza Account";

export const CreateTzaAccount = ({
  onClose,
}: {
  onClose: () => void;
}) => {
  const network = useSelectedNetwork();
  const draft = useTzaDraft();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const saveDraft = useSaveTzaDraft();
  const removeDraft = useRemoveTzaDraft();
  const savePreparedTzaAccount = useSavePreparedTzaAccount();
  const syncAccountKeyring = useSyncAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = form;

  const onGenerate = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      await validateMasterPassword?.(password);
      const material = await generateTzaAccountMaterial();
      const label = getNextAvailableAccountLabels(TZA_ACCOUNT_LABEL)[0];
      const prepared = await prepareTzaAccount({
        material,
        label,
        password,
      });
      saveDraft(prepared);
      toast({
        description: withKeyringBackupNotice(
          "Encrypted tza draft saved for this network. Fund the address before initializing."
        ),
        status: "success",
      });
    });

  const onInitialize = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      if (!draft) {
        return;
      }
      const saltHex = draft.account.keyringSalt;
      if (!saltHex) {
        throw new CustomError("The tza draft is missing its salt.");
      }
      await validateMasterPassword?.(password);
      const existing = await syncAccountKeyring(draft.account, network);
      if (existing.status === "synced") {
        const draftKeys = draft.account.keyring?.keys ?? [];
        const matches = draftKeys.every(key =>
          existing.keyring.keys.some(
            chainKey =>
              chainKey.name === key.name &&
              chainKey.publicKey === key.publicKey &&
              chainKey.scheme === key.scheme
          )
        );
        if (!matches) {
          throw new CustomError(
            "This tza address is already initialized with a different keyring."
          );
        }
        await savePreparedTzaAccount(draft);
        await syncAccountKeyring(draft.account, network).catch(() => undefined);
        toast({
          description: "Recovered the already initialized tza account.",
          status: "success",
        });
        onClose();
        return;
      }
      const keys = await decryptPreparedTzaAccountKeys(draft, password);
      const toolkit = new TezosToolkit(network.rpcUrl);
      const submitted = await submitInitAccountOperation({
        rpc: toolkit.rpc,
        keys,
        salt: hexToBytes(saltHex),
      });
      await waitForViennaOperation(toolkit.rpc, submitted.opHash);
      await savePreparedTzaAccount(draft);
      await syncAccountKeyring(draft.account, network).catch(() => undefined);
      toast({ description: "tza account created!", status: "success" });
      onClose();
    });

  const onDiscard = () =>
    handleAsyncAction(() => {
      removeDraft();
      reset();
      return Promise.resolve();
    });

  const onSubmit = draft ? onInitialize : onGenerate;
  const keys = draft?.account.keyring?.keys ?? [];

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Experimental Vienna account. It needs an on-chain Init_account signed by its keyring."
      title="Create tza Account"
    >
      <FormProvider {...form}>
        <form
          className="flex flex-col gap-4 inline-full"
          onSubmit={handleSubmit(onSubmit)}
        >
          {!draft ? (
            <p className="text-sm text-gray-400">
              A fresh keyring with an ML-DSA-44 default key and the mandatory SLH-DSA
              rescue key will be generated locally. The encrypted draft is saved to this
              wallet for the selected network before the address is shown, so you can
              close the app and resume after funding it.
            </p>
          ) : (
            <>
              <p className="text-sm text-gray-400">
                Draft saved for {network.name}. Send tez to this counterfactual address,
                then initialize it with your password and wait for inclusion. The Vnet
                faucet can fund a tza address directly; otherwise send from a funded
                account. If you lose this draft or your wallet password after funding,
                the funds are locked forever.
              </p>
              <p
                className="mbs-2 text-xs text-gray-400"
                data-testid="tza-backup-reminder"
              >
                Download a new Amami backup to include this draft and its rescue key.
              </p>
              <p className="mbe-1 text-xs text-gray-450">Counterfactual tza address</p>
              <div
                className="rounded-md border border-gray-600 bg-gray-800 p-3"
                data-testid="tza-address"
              >
                <CopyableText
                  className="inline-full"
                  displayText={truncateHash(draft.account.address.pkh)}
                  copyValue={draft.account.address.pkh}
                  copyAriaLabel="Copy tza address"
                  textClassName="flex-1 truncate font-mono text-xs min-inline-0"
                  title={draft.account.address.pkh}
                />
              </div>
              <ul
                className="m-0 flex list-none flex-col gap-1 p-0"
                data-testid="tza-key-list"
              >
                {keys.map(key => (
                  <li
                    key={key.name}
                    className="text-xs text-gray-400"
                    data-testid={`tza-key-${key.name}`}
                  >
                    {key.name} — {key.scheme}
                  </li>
                ))}
              </ul>
            </>
          )}
          <Field.Root invalid={!!errors.password}>
            <PasswordInput
              data-testid="password"
              inputName="password"
              placeholder={
                draft ? "Enter your password to initialize" : "Wallet password"
              }
            />
            {errors.password && (
              <FormErrorMessage>{errors.password.message}</FormErrorMessage>
            )}
          </Field.Root>
          <Button
            className="inline-full"
            data-testid={draft ? "initialize-tza-account" : "generate-tza-material"}
            disabled={!isValid || isLoading}
            loading={isLoading}
            size="lg"
            type="submit"
          >
            {draft ? "Initialize account" : "Generate tza address"}
          </Button>
          {draft && (
            <Button
              className="inline-full"
              data-testid="discard-tza-draft"
              disabled={isLoading}
              onClick={onDiscard}
              size="sm"
              variant="tertiary"
            >
              Discard saved draft
            </Button>
          )}
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
