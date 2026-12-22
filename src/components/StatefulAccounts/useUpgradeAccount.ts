import {
  type ImplicitAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
} from "@amami/core";
import {
  useGetSecretKey,
  usePendingKeyringSecret,
  useSaveAccountKeyring,
  useSelectedNetwork,
  useSyncAccountKeyring,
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

import { persistor } from "../../utils/persistor";
import { type RescueKeyMaterial } from "./rescueKeyInput";
import { hasInsecureSigningKey } from "./upgradeEligibility";
import { useRotateDefaultKey } from "./useRotateDefaultKey";

export type { RescueKeyMaterial };

export type UpgradeAccountParams = {
  account: ImplicitAccount;
  password: string;
  /** Rescue key of the upgrade; not needed when the account is already stateful. */
  rescueKey?: RescueKeyMaterial;
  /** Post-quantum key which becomes the keyring default. */
  tz5Key: { publicKey: string; secretKey: string };
};

export type UpgradeAccountResult = {
  account: ImplicitAccount;
  /** Whether the default key was rotated to the post-quantum key. */
  rotation: "done" | "failed";
  error?: string;
};

/**
 * Upgrades one implicit account in place, persisting its new keyring. Throws
 * on failure; the caller decides how to surface it.
 */
export const useUpgradeAccount = () => {
  const network = useSelectedNetwork();
  const getSecretKey = useGetSecretKey();
  const pendingSecret = usePendingKeyringSecret(() => persistor.flush());
  const saveAccountKeyring = useSaveAccountKeyring();
  const syncAccountKeyring = useSyncAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();
  const rotateDefaultKey = useRotateDefaultKey();

  return async ({
    account,
    password,
    rescueKey,
    tz5Key,
  }: UpgradeAccountParams): Promise<UpgradeAccountResult> => {
    if (account.type !== "mnemonic" && account.type !== "secret_key") {
      throw new CustomError(
        "Only mnemonic and secret-key accounts can be upgraded."
      );
    }
    const scheme = getSchemeFromPublicKey(account.pk);
    if (!scheme || scheme === "bls48") {
      throw new CustomError("Unsupported account key scheme for Vienna.");
    }
    await validateMasterPassword?.(password);
    const synced = await syncAccountKeyring(account, network);
    if (synced.status === "synced") {
      if (hasInsecureSigningKey({ ...account, keyring: synced.keyring })) {
        await rotateDefaultKey({ account: synced.account, password, tz5Key });
        return { account: synced.account, rotation: "done" };
      }
      throw new CustomError(
        "This account already has a post-quantum signing key."
      );
    }
    if (!rescueKey) {
      throw new CustomError("The upgrade needs a rescue key.");
    }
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
    const syncedAfterUpgrade = await syncAccountKeyring(account, network).catch(
      () => undefined
    );
    const upgradedAccount =
      syncedAfterUpgrade?.status === "synced"
        ? syncedAfterUpgrade.account
        : { ...account, keyring: interimKeyring };
    try {
      await rotateDefaultKey({ account: upgradedAccount, password, tz5Key });
      return { account: upgradedAccount, rotation: "done" };
    } catch (error) {
      return {
        account: upgradedAccount,
        rotation: "failed",
        error: error instanceof Error ? error.message : String(error),
      };
    }
  };
};
