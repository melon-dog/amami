import { type ImplicitAccount } from "@amami/core";
import { decrypt } from "@amami/crypto";
import {
  type RootState,
  useGetSecretKey,
  usePendingKeyringSecret,
  useSaveAccountKeyring,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useValidateMasterPassword,
} from "@amami/state";
import {
  type KeyringSecretEntry,
  type ViennaKeyScheme,
  submitKeyringChangeOperation,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";
import { useStore } from "react-redux";

import { persistor } from "../../utils/persistor";

/**
 * Replaces the keyring default with the given post-quantum key and drops the
 * previous default. The operation is signed by the current default key.
 */
export const useRotateDefaultKey = () => {
  const network = useSelectedNetwork();
  const getSecretKey = useGetSecretKey();
  const store = useStore<RootState>();
  const pendingSecret = usePendingKeyringSecret(() => persistor.flush());
  const saveAccountKeyring = useSaveAccountKeyring();
  const syncAccountKeyring = useSyncAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();

  return async ({
    account,
    password,
    tz5Key,
  }: {
    account: ImplicitAccount;
    password: string;
    tz5Key: { publicKey: string; secretKey: string };
  }) => {
    if (account.type !== "mnemonic" && account.type !== "secret_key") {
      throw new CustomError(
        "Only mnemonic and secret-key accounts can rotate their default key."
      );
    }
    const pkh = account.address.pkh;
    await validateMasterPassword?.(password);
    const synced = await syncAccountKeyring(account, network);
    if (synced.status !== "synced") {
      throw new CustomError(
        "The account is not a stateful account on the selected network."
      );
    }
    // Read the latest store state: the keyring was installed by the upgrade
    // which just ran, before React re-rendered this hook.
    const latest = store.getState().accounts;
    const keyring = latest.keyrings[network.name]?.[pkh]?.keyring ?? synced.keyring;
    const currentDefault = keyring.keys.find(key => key.name === "default");
    const rescueEntry = keyring.keys.find(key => key.name === "rescue_key");
    if (!currentDefault || !rescueEntry) {
      throw new CustomError("The keyring is missing its default or rescue key.");
    }
    const decryptKeyringSecret = async (keyName: string) => {
      const encrypted =
        latest.keyringSecretKeys[network.name]?.[pkh]?.[keyName];
      if (!encrypted) {
        throw new CustomError(`Missing secret for keyring key "${keyName}".`);
      }
      return decrypt(encrypted, password);
    };
    const rescueSecretKey = await decryptKeyringSecret("rescue_key");
    // After an upgrade the default is the address key, but a previous
    // rotation may have left another key there.
    const signerSecretKey =
      currentDefault.publicKey === account.pk
        ? await getSecretKey(account, password)
        : await decryptKeyringSecret("default");
    const entries: KeyringSecretEntry[] = [
      {
        name: "default",
        scheme: "ml-dsa-44",
        publicKey: tz5Key.publicKey,
        secretKey: tz5Key.secretKey,
      },
      {
        name: "rescue_key",
        scheme: rescueEntry.scheme as ViennaKeyScheme,
        publicKey: rescueEntry.publicKey,
        secretKey: rescueSecretKey,
      },
    ];
    const finalKeyring = {
      keys: [
        { name: "default", scheme: "ml-dsa-44" as const, publicKey: tz5Key.publicKey },
        rescueEntry,
      ],
    };
    const toolkit = new TezosToolkit(network.rpcUrl);
    await pendingSecret.runMany(
      [
        {
          pkh,
          keyName: "default",
          publicKey: tz5Key.publicKey,
          secretKey: tz5Key.secretKey,
          password,
        },
      ],
      () =>
        submitKeyringChangeOperation({
          rpc: toolkit.rpc,
          source: pkh,
          keyring,
          signer: {
            keyName: "default",
            scheme: currentDefault.scheme as ViennaKeyScheme,
            secretKey: signerSecretKey,
          },
          change: { kind: "set_keys", keys: entries },
        }),
      submitted => waitForViennaOperation(toolkit.rpc, submitted.opHash)
    );
    await saveAccountKeyring({
      pkh,
      keyring: finalKeyring,
      password,
      addedSecrets: { default: tz5Key.secretKey },
    });
    await syncAccountKeyring(account, network).catch(() => undefined);

    return finalKeyring;
  };
};
