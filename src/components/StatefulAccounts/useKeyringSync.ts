import { errorMessage } from "@amami/utils";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import {
  useSelectedNetwork,
  useSyncAccountKeyring,
} from "@amami/state";
import { type Dispatch, type SetStateAction, useCallback, useEffect, useRef, useState } from "react";

export type KeyringSyncStatus = "loading" | "synced" | "legacy" | "error";

export const useKeyringSync = ({
  account,
  setKeyring,
}: {
  account: ImplicitAccount;
  setKeyring: Dispatch<SetStateAction<Keyring>>;
}) => {
  const network = useSelectedNetwork();
  const syncAccountKeyring = useSyncAccountKeyring();
  const [syncStatus, setSyncStatus] = useState<KeyringSyncStatus>("loading");
  const [syncError, setSyncError] = useState<string>();
  const requestRef = useRef(0);
  const accountRef = useRef(account);
  accountRef.current = account;
  const networkRef = useRef(network);
  networkRef.current = network;

  const refreshKeyring = useCallback(
    async (showLoading = true) => {
      const requestId = ++requestRef.current;
      if (showLoading) {
        setSyncStatus("loading");
      }
      try {
        const synced = await syncAccountKeyring(
          accountRef.current,
          networkRef.current
        );
        if (requestId !== requestRef.current) {
          return synced;
        }
        if (synced.status === "synced") {
          setKeyring(synced.keyring);
          setSyncStatus("synced");
          setSyncError(undefined);
        } else if (
          synced.status === "legacy" ||
          synced.status === "pending"
        ) {
          setKeyring({ keys: [] });
          setSyncStatus("legacy");
          setSyncError(undefined);
        }
        return synced;
      } catch (error) {
        if (requestId === requestRef.current) {
          setSyncStatus("error");
          setSyncError(errorMessage(error));
        }
        throw error;
      }
    },
    [syncAccountKeyring, setKeyring]
  );

  useEffect(() => {
    void refreshKeyring().catch(() => {
      // The error is rendered with a retry action.
    });
  }, [refreshKeyring, account.address.pkh, network.name, network.rpcUrl]);

  return { syncStatus, syncError, refreshKeyring };
};
