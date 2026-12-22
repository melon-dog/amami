import { type ImplicitAccount } from "@amami/core";
import {
  type AccountKeyScheme,
  KEYRING_FULL_ERROR,
  type Keyring,
  MAX_KEYRING_ENTRIES,
} from "@amami/pq-crypto";
import {
  generateViennaKeyMaterial,
  useGetDecryptedMnemonic,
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

import { persistor } from "../../utils/persistor";
import { pickSigningKey } from "./pickSigningKey";
import { usePqKeyDerivation } from "./usePqKeyDerivation";
import { isPqScheme } from "./parseSigningKey";
import { type RescueKeyMaterial } from "./rescueKeyInput";

export type AddKeyChoice =
  | { source: "seed" }
  | { source: "random" }
  | { source: "specific"; key: KeyringSecretEntry };

export type RescueKeyChoice =
  | { source: "seed" }
  | { source: "random" }
  | { source: "custom"; customKey: RescueKeyMaterial };

export const useKeyringMutations = ({
  account,
  keyring,
}: {
  account: ImplicitAccount;
  keyring: Keyring;
}) => {
  const network = useSelectedNetwork();
  const getKeyringSecretKey = useGetKeyringSecretKey();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const pqKeyDerivation = usePqKeyDerivation();
  const pendingSecret = usePendingKeyringSecret(() => persistor.flush());
  const saveAccountKeyring = useSaveAccountKeyring();
  const pkh = account.address.pkh;
  const defaultEntry = keyring.keys.find(key => key.name === "default");

  const assertMutable = () => {
    if (account.type === "ledger") {
      throw new CustomError(
        "Keyring changes are not available for Ledger accounts."
      );
    }
    if (!defaultEntry) {
      throw new CustomError('The keyring has no "default" key.');
    }
  };

  const signerConfig = async (password: string) => {
    if (!defaultEntry) {
      throw new CustomError('The keyring has no "default" key.');
    }
    // Any keyring key may authorize add_key/remove_key. Try the default first
    // and transparently fall back to another key whose secret is stored here.
    const candidates = [
      defaultEntry,
      ...keyring.keys.filter(
        key => key.name !== "default" && key.name !== "rescue_key"
      ),
    ];
    const { candidate, secret } = await pickSigningKey(candidates, entry =>
      getKeyringSecretKey(account, entry.name, password)
    );
    return {
      keyName: candidate.name,
      scheme: candidate.scheme as ViennaKeyScheme,
      secretKey: secret,
    };
  };

  const wait = (toolkit: TezosToolkit, submitted: { opHash: string }) =>
    waitForViennaOperation(toolkit.rpc, submitted.opHash);

  const addKey = async (
    scheme: AccountKeyScheme,
    password: string,
    choice: AddKeyChoice
  ): Promise<Keyring> => {
    assertMutable();
    if (!isPqScheme(scheme)) {
      throw new CustomError("Only post-quantum signing keys can be added.");
    }
    if (keyring.keys.length >= MAX_KEYRING_ENTRIES) {
      throw new CustomError(KEYRING_FULL_ERROR);
    }
    if (keyring.keys.some(key => key.name === scheme)) {
      throw new CustomError(`A key named "${scheme}" already exists.`);
    }
    let newKey: KeyringSecretEntry & { secretKey: string };
    switch (choice.source) {
      case "seed":
        if (account.type !== "mnemonic" || !isPqScheme(scheme)) {
          throw new CustomError("This key cannot be derived from your seed.");
        }
        newKey = pqKeyDerivation.deriveNextKeyringKey({
          mnemonic: await getDecryptedMnemonic(account, password),
          seedFingerPrint: account.seedFingerPrint,
          pkh,
          scheme,
        });
        break;
      case "specific":
        if (typeof choice.key.secretKey !== "string") {
          throw new CustomError("Only text-encoded private keys are supported.");
        }
        newKey = {
          ...choice.key,
          name: scheme,
          secretKey: choice.key.secretKey,
        };
        break;
      case "random":
        newKey = await generateViennaKeyMaterial(scheme, scheme);
        break;
    }
    const toolkit = new TezosToolkit(network.rpcUrl);
    await pendingSecret.run(
      {
        pkh,
        keyName: scheme,
        publicKey: newKey.publicKey,
        secretKey: newKey.secretKey,
        password,
      },
      async () => {
        const signer = await signerConfig(password);
        return submitKeyringChangeOperation({
          rpc: toolkit.rpc,
          source: pkh,
          keyring,
          signer,
          change: { kind: "add_key", key: newKey },
        });
      },
      submitted => wait(toolkit, submitted)
    );
    const updated: Keyring = {
      keys: [
        { name: scheme, scheme, publicKey: newKey.publicKey },
        ...keyring.keys,
      ],
    };
    await saveAccountKeyring({ pkh, keyring: updated, password });
    return updated;
  };

  const removeKey = async (
    keyName: string,
    password: string
  ): Promise<Keyring> => {
    assertMutable();
    if (keyName === "default" || keyName === "rescue_key") {
      throw new CustomError(
        "The default and rescue keys cannot be removed."
      );
    }
    const signer = await signerConfig(password);
    const toolkit = new TezosToolkit(network.rpcUrl);
    const submitted = await submitKeyringChangeOperation({
      rpc: toolkit.rpc,
      source: pkh,
      keyring,
      signer,
      change: { kind: "remove_key", keyName },
    });
    await wait(toolkit, submitted);
    const updated: Keyring = {
      keys: keyring.keys.filter(key => key.name !== keyName),
    };
    await saveAccountKeyring({
      pkh,
      keyring: updated,
      password,
      removedKeyName: keyName,
    });
    return updated;
  };

  const setDefaultKey = async (
    keyName: string,
    password: string
  ): Promise<Keyring> => {
    assertMutable();
    if (!defaultEntry) {
      throw new CustomError('The keyring has no "default" key.');
    }
    const selected = keyring.keys.find(key => key.name === keyName);
    if (!selected || keyName === "default" || keyName === "rescue_key") {
      throw new CustomError("Only an added signing key can become default.");
    }
    if (!isPqScheme(selected.scheme)) {
      throw new CustomError("Only a post-quantum key can become default.");
    }
    const oldSchemeName = defaultEntry.scheme;
    if (
      keyring.keys.some(
        key => key.name === oldSchemeName && key.name !== selected.name
      )
    ) {
      throw new CustomError(
        `Cannot keep the previous default key under "${oldSchemeName}": that name is already in use.`
      );
    }

    const selectedSecret = await getKeyringSecretKey(account, keyName, password);
    const oldDefaultSecret = await getKeyringSecretKey(
      account,
      "default",
      password
    );
    const entries: KeyringSecretEntry[] = [];
    for (const key of keyring.keys) {
      if (key.name === "default") {
        entries.push({
          name: oldSchemeName,
          scheme: key.scheme,
          publicKey: key.publicKey,
          secretKey: oldDefaultSecret,
        });
      } else if (key.name === selected.name) {
        entries.push({
          name: "default",
          scheme: key.scheme,
          publicKey: key.publicKey,
          secretKey: selectedSecret,
        });
      } else {
        entries.push({
          name: key.name,
          scheme: key.scheme,
          publicKey: key.publicKey,
          secretKey: await getKeyringSecretKey(account, key.name, password),
        });
      }
    }
    const updated: Keyring = {
      keys: keyring.keys.map(key => {
        if (key.name === "default") {
          return {
            name: oldSchemeName,
            scheme: key.scheme,
            publicKey: key.publicKey,
          };
        }
        if (key.name === selected.name) {
          return {
            name: "default",
            scheme: key.scheme,
            publicKey: key.publicKey,
          };
        }
        return key;
      }),
    };

    const toolkit = new TezosToolkit(network.rpcUrl);
    await pendingSecret.runMany(
      [
        {
          pkh,
          keyName: "default",
          publicKey: selected.publicKey,
          secretKey: selectedSecret,
          password,
        },
        {
          pkh,
          keyName: oldSchemeName,
          publicKey: defaultEntry.publicKey,
          secretKey: oldDefaultSecret,
          password,
        },
      ],
      async () =>
        submitKeyringChangeOperation({
          rpc: toolkit.rpc,
          source: pkh,
          keyring,
          signer: {
            keyName: "default",
            scheme: defaultEntry.scheme as ViennaKeyScheme,
            secretKey: oldDefaultSecret,
          },
          change: { kind: "set_keys", keys: entries },
        }),
      submitted => wait(toolkit, submitted)
    );
    await saveAccountKeyring({
      pkh,
      keyring: updated,
      password,
      removedKeyName: selected.name,
    });
    return updated;
  };

  const rotateRescueKey = async (
    password: string,
    choice: RescueKeyChoice
  ): Promise<Keyring> => {
    assertMutable();
    if (!defaultEntry) {
      throw new CustomError('The keyring has no "default" key.');
    }
    let newRescueKey: RescueKeyMaterial;
    switch (choice.source) {
      case "custom":
        newRescueKey = choice.customKey;
        break;
      case "seed":
        if (account.type !== "mnemonic") {
          throw new CustomError(
            "A seed phrase is required to derive the rescue key."
          );
        }
        newRescueKey = pqKeyDerivation.deriveNextRescueKey({
          mnemonic: await getDecryptedMnemonic(account, password),
          seedFingerPrint: account.seedFingerPrint,
          pkh,
        });
        break;
      case "random":
        newRescueKey = await generateViennaKeyMaterial(
          "rescue_key",
          "slh-dsa-sha2-128s"
        );
        break;
    }
    const toolkit = new TezosToolkit(network.rpcUrl);
    await pendingSecret.run(
      {
        pkh,
        keyName: "rescue_key",
        publicKey: newRescueKey.publicKey,
        secretKey: newRescueKey.secretKey,
        password,
      },
      async () => {
        const entries: KeyringSecretEntry[] = [];
        for (const key of keyring.keys) {
          if (key.name === "rescue_key") {
            entries.push({
              name: key.name,
              scheme: key.scheme,
              publicKey: newRescueKey.publicKey,
              secretKey: newRescueKey.secretKey,
            });
          } else {
            entries.push({
              name: key.name,
              scheme: key.scheme,
              publicKey: key.publicKey,
              secretKey: await getKeyringSecretKey(account, key.name, password),
            });
          }
        }
        const defaultSecret = entries.find(entry => entry.name === "default")!.secretKey;
        return submitKeyringChangeOperation({
          rpc: toolkit.rpc,
          source: pkh,
          keyring,
          signer: {
            keyName: "default",
            scheme: defaultEntry.scheme as ViennaKeyScheme,
            secretKey: defaultSecret,
          },
          change: { kind: "set_keys", keys: entries },
        });
      },
      submitted => wait(toolkit, submitted)
    );
    const updated: Keyring = {
      keys: keyring.keys.map(key =>
        key.name === "rescue_key"
          ? {
              name: "rescue_key",
              scheme: "slh-dsa-sha2-128s",
              publicKey: newRescueKey.publicKey,
            }
          : key
      ),
    };
    await saveAccountKeyring({ pkh, keyring: updated, password });
    return updated;
  };

  return { addKey, removeKey, setDefaultKey, rotateRescueKey };
};
