import { WalletClient } from "@amami/state";

import { getElectronAPI } from "./electron-api";
import { LEGACY_MIGRATION_FLAG } from "./legacy-migration";
import { persistor } from "./persistor";

const finishOffboarding = () => {
  sessionStorage.clear();

  try {
    localStorage.setItem(LEGACY_MIGRATION_FLAG, "true");
  } catch (error) {
    console.error("Failed to persist the legacy migration flag", error);
  }

  window.location.replace("/");
};

const runCleanup = async (cleanup?: () => Promise<void>) => {
  try {
    await cleanup?.();
  } catch (error) {
    console.error("Failed to remove the legacy wallet data", error);
  }
};

/**
 * Removes the wallet and every local trace of it, including contacts and
 * settings. Used by the explicit "Off-board Wallet" action.
 */
export const offboardWallet = async () => {
  await WalletClient.destroy().catch(() => { });
  persistor.pause();

  await runCleanup(getElectronAPI()?.offboardWallet);

  localStorage.clear();
  finishOffboarding();
};

/**
 * Removes the wallet secrets and legacy backup artifacts while preserving the
 * current contacts and settings. Used when the last account is removed.
 */
export const offboardKeepingSettings = async () => {
  persistor.pause();
  await persistor.flush();

  // The last account was removed. Drop the persisted credential state as well,
  // so no credential can survive even if flush wrote a stale snapshot.
  for (const key of [
    "persist:accounts",
    "user_requirements_nonce",
    "passwordAttempts",
    "failedDecryptTime",
  ]) {
    localStorage.removeItem(key);
  }

  await WalletClient.destroy().catch(() => { });

  await runCleanup(getElectronAPI()?.cleanupLegacyWalletData);

  finishOffboarding();
};
