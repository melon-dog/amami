import {
  type NetworkType,
  type PermissionScope,
} from "@tezos-x/octez.connect-wallet";
import { type RawPkh } from "@amami/tezos";
import { createSlice } from "@reduxjs/toolkit";
import { fromPairs } from "@amami/utils";

export type DAppBeaconConnectionInfo = {
  accountPkh: RawPkh;
  networkType: NetworkType;
  networkName: string;
  scopes: PermissionScope[];
};

type State = Record<string, DAppBeaconConnectionInfo>;

export const beaconInitialState: State = {};

/**
 * Stores connection info between dApps and accounts.
 *
 * dApps are identified by dAppId (a unique string id generated from dApp public key).
 */
export const beaconSlice = createSlice({
  name: "beacon",
  initialState: beaconInitialState,
  reducers: {
    reset: () => beaconInitialState,

    addConnection: (
      state,
      {
        payload,
      }: {
        payload: {
          dAppId: string;
          accountPkh: RawPkh;
          networkType: NetworkType;
          networkName: string;
          scopes: PermissionScope[];
        };
      }
    ) => {
      state[payload.dAppId] = {
        accountPkh: payload.accountPkh,
        networkType: payload.networkType,
        networkName: payload.networkName,
        scopes: payload.scopes,
      };
    },

    removeConnection: (state, { payload: dAppId }: { payload: string }) => {
      delete state[dAppId];
    },

    removeConnections: (state, { payload: pkhs }: { payload: RawPkh[] }) =>
      fromPairs(
        Object.entries(state).filter(
          ([_, connectionInfo]) => !pkhs.includes(connectionInfo.accountPkh)
        )
      ),
  },
});

export const beaconActions = beaconSlice.actions;
