import { type Backup, prepareBackup, restorePersistedState } from "@amami/state";

export const LEGACY_MIGRATION_FLAG = "migration_to_2_3_5_completed";

export type LegacyBackupStatus =
  | { status: "none" }
  | { status: "ready"; data: unknown }
  | { status: "error"; message?: string };

const PERSIST_KEYS = ["persist:accounts", "persist:root"] as const;

type PersistKey = (typeof PERSIST_KEYS)[number];

type PersistedValues = Record<PersistKey, string | null>;

export const hasCompletedLegacyMigration = () =>
  localStorage.getItem(LEGACY_MIGRATION_FLAG) === "true";

const serializePersistValue = (value: unknown) => {
  if (typeof value === "string") {
    return value;
  }

  return JSON.stringify(value);
};

/**
 * The legacy backup file is produced by the Electron main process. Its values
 * are already parsed objects, while redux-persist stores them as JSON strings.
 */
export const prepareLegacyBackup = (backup: unknown): Backup => {
  const data =
    typeof backup === "object" && backup !== null ? (backup as Record<string, unknown>) : {};

  return prepareBackup({
    "persist:accounts": serializePersistValue(data["persist:accounts"]),
    "persist:root": serializePersistValue(data["persist:root"]),
  });
};

const getPersistedValues = (): PersistedValues => ({
  "persist:accounts": localStorage.getItem("persist:accounts"),
  "persist:root": localStorage.getItem("persist:root"),
});

const restorePersistedValues = (values: PersistedValues) => {
  for (const key of PERSIST_KEYS) {
    const value = values[key];

    try {
      if (value === null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    } catch (error) {
      console.error(`Failed to restore ${key} after a failed legacy migration`, error);
    }
  }
};

/**
 * Replaces the persisted wallet state without clearing unrelated keys.
 *
 * If any write fails (for example because localStorage is full), the previous
 * values are restored and the migration is not marked as completed.
 */
export const applyLegacyBackup = (backup: Backup) => {
  const previousValues = getPersistedValues();

  try {
    restorePersistedState(backup);
    localStorage.setItem(LEGACY_MIGRATION_FLAG, "true");
  } catch (error) {
    restorePersistedValues(previousValues);
    throw error;
  }
};
