import { useEffect, useRef, useState } from "react";

import { getElectronAPI } from "./electron-api";
import {
  LEGACY_MIGRATION_FLAG,
  applyLegacyBackup,
  hasCompletedLegacyMigration,
  prepareLegacyBackup,
} from "./legacy-migration";
import { persistor } from "./persistor";

export type LegacyMigrationState =
  | { status: "checking" }
  | { status: "done" }
  | { status: "error"; message: string };

const MIGRATION_ERROR_MESSAGE =
  "We couldn't migrate your previous wallet. Your existing data has not been changed.";

export const useLegacyMigration = () => {
  const [state, setState] = useState<LegacyMigrationState>(() =>
    hasCompletedLegacyMigration() ? { status: "done" } : { status: "checking" }
  );
  const [attempt, setAttempt] = useState(0);
  const lastAttempt = useRef<number | null>(null);

  useEffect(() => {
    if (hasCompletedLegacyMigration()) {
      setState({ status: "done" });
      return;
    }

    if (lastAttempt.current === attempt) {
      return;
    }

    lastAttempt.current = attempt;

    const run = async () => {
      setState({ status: "checking" });

      let paused = false;

      try {
        const electronAPI = getElectronAPI();

        if (!electronAPI) {
          setState({ status: "done" });
          return;
        }

        const result =
          attempt === 0
            ? await electronAPI.getLegacyBackup()
            : await electronAPI.retryLegacyBackup();

        if (result.status === "none") {
          try {
            localStorage.setItem(LEGACY_MIGRATION_FLAG, "true");
          } catch (error) {
            console.error("Failed to persist the legacy migration flag", error);
          }

          setState({ status: "done" });
          return;
        }

        if (result.status === "error") {
          throw new Error(result.message || "Legacy wallet backup is unavailable.");
        }

        const backup = prepareLegacyBackup(result.data);

        persistor.pause();
        paused = true;
        await persistor.flush();

        applyLegacyBackup(backup);

        try {
          await electronAPI.completeLegacyMigration();
        } catch (error) {
          console.error("Failed to record the legacy migration as completed", error);
        }

        window.location.reload();
      } catch (error) {
        if (paused) {
          persistor.persist();
        }

        console.error("Failed to migrate the previous wallet", error);
        setState({ status: "error", message: MIGRATION_ERROR_MESSAGE });
      }
    };

    void run();
  }, [attempt]);

  return {
    state,
    retry: () => setAttempt(value => value + 1),
  };
};
