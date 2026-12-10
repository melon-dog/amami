import { CustomError } from "@amami/utils";

import { type AccountsState } from "../slices";

export type Backup = {
  "persist:accounts": string;
  "persist:root": string;
  user_requirements_nonce: string;
};

export type AccountsBackup = Record<keyof AccountsState, string>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const hasAccountsItems = (accounts: Record<string, unknown>) => {
  if (Array.isArray(accounts.items)) {
    return true;
  }

  if (typeof accounts.items !== "string") {
    return false;
  }

  try {
    return Array.isArray(JSON.parse(accounts.items));
  } catch {
    return false;
  }
};

const isBackupValid = (backup: any) => {
  const hasRequiredKeys = ["persist:accounts", "persist:root", "user_requirements_nonce"].every(
    key => key in backup
  );
  if (!hasRequiredKeys) {
    return false;
  }

  try {
    const accounts = JSON.parse(backup["persist:accounts"]);
    const root = JSON.parse(backup["persist:root"]);

    return isObject(accounts) && hasAccountsItems(accounts) && isObject(root);
  } catch {
    return false;
  }
};

export const useRestoreBackup = () => (backup: Backup) => {
  if (isBackupValid(backup)) {
    return restoreBackupFile(backup);
  }

  throw new CustomError("Invalid backup file.");
};

export const restoreBackupFile = (backup: Backup) => {
  for (const key in backup) {
    localStorage.setItem(key, backup[key as keyof Backup]);
  }
};

export const useDownloadBackupFile =
  (flush?: () => Promise<void>) => async () => {
    // Redux-persist writes with throttling. Flush before reading localStorage so
    // the backup always contains the latest accounts.
    await flush?.();

    const storage = {
      "persist:accounts": localStorage.getItem("persist:accounts"),
      "persist:root": localStorage.getItem("persist:root"),
      user_requirements_nonce: localStorage.getItem("user_requirements_nonce"),
    };

    const rawBackup = JSON.stringify(storage);

    const link = document.createElement("a");

    const currentDate = new Date().toISOString().slice(0, 10);
    link.href = `data:text/json;charset=utf-8,${encodeURIComponent(rawBackup)}`;
    link.download = `AmamiBackup_${currentDate}.json`;

    link.click();
  };
