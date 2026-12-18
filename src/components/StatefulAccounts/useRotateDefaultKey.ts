import { type ImplicitAccount } from "@amami/core";
import { type AccountKeyScheme, type Keyring } from "@amami/pq-crypto";
import {
  generateViennaKeyMaterial,
  useGetKeyringSecretKey,
  usePendingKeyringSecret,
  useSaveAccountKeyring,
  useSelectedNetwork,
} from "@amami/state";
import {
  type KeyringSecretEntry,
  type ViennaKeyScheme,
  submitKeyringChangeOperation,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";

export const ROTATE_DEFAULT_KEY_SCHEMES = [
  "ml-dsa-44",
  "slh-dsa-sha2-128s",
] as const satisfies readonly AccountKeyScheme[];

export type RotateDefaultKeyScheme = (typeof ROTATE_DEFAULT_KEY_SCHEMES)[number];

export const useRotateDefaultKey = () => {
  const network = useSelectedNetwork();
  const getKeyringSecretKey = useGetKeyringSecretKey();
  const pendingSecret = usePendingKeyringSecret();
  const saveAccountKeyring = useSaveAccountKeyring();

  return async ({
    account,
    keyring,
    password,
    scheme = "ml-dsa-44",
    secrets,
  }: {
    account: ImplicitAccount;
    keyring: Keyring;
    password: string;
    scheme?: RotateDefaultKeyScheme;
    secrets?: Record<string, string>;
  }): Promise<Keyring> => {
    const defaultEntry = keyring.keys.find(key => key.name === "default");
    if (!defaultEntry) {
      throw new CustomError('The keyring has no "default" key.');
    }
    const previousDefaultSecret =
      secrets?.default ??
      (await getKeyringSecretKey(account, "default", password));
    const newDefault = await generateViennaKeyMaterial("default", scheme);
    const toolkit = new TezosToolkit(network.rpcUrl);
    await pendingSecret.run(
      {
        pkh: account.address.pkh,
        keyName: "default",
        publicKey: newDefault.publicKey,
        secretKey: newDefault.secretKey,
        password,
      },
      async () => {
        const entries: KeyringSecretEntry[] = [];
        for (const key of keyring.keys) {
          if (key.name === "default") {
            entries.push({
              name: "default",
              scheme: newDefault.scheme as ViennaKeyScheme,
              publicKey: newDefault.publicKey,
              secretKey: newDefault.secretKey,
            });
          } else {
            entries.push({
              name: key.name,
              scheme: key.scheme as ViennaKeyScheme,
              publicKey: key.publicKey,
              secretKey:
                secrets?.[key.name] ??
                (await getKeyringSecretKey(account, key.name, password)),
            });
          }
        }
        return submitKeyringChangeOperation({
          rpc: toolkit.rpc,
          source: account.address.pkh,
          keyring,
          signer: {
            keyName: "default",
            scheme: defaultEntry.scheme as ViennaKeyScheme,
            secretKey: previousDefaultSecret,
          },
          change: { kind: "set_keys", keys: entries },
        });
      },
      submitted => waitForViennaOperation(toolkit.rpc, submitted.opHash)
    );

    const updatedKeyring: Keyring = {
      keys: keyring.keys.map(key =>
        key.name === "default"
          ? {
              name: "default",
              scheme: newDefault.scheme,
              publicKey: newDefault.publicKey,
            }
          : key
      ),
    };
    await saveAccountKeyring({
      pkh: account.address.pkh,
      keyring: updatedKeyring,
      password,
    });
    return updatedKeyring;
  };
};
