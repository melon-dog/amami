import { type Token, type TokenId, fromRawToken } from "@amami/core";
import { DefaultNetworks, type Network, type NetworkName, type RawPkh } from "@amami/tezos";
import { type RawTzktTokenInfo } from "@amami/tzkt";
import { createSlice } from "@reduxjs/toolkit";
import { compact, fromPairs, isEqual, setWith } from "@amami/utils";

type State = Record<NetworkName, Record<RawPkh, Record<TokenId, Token>> | undefined>;

export const tokensInitialState: State = fromPairs(
  DefaultNetworks.map(network => [network.name, {}])
);

export const tokensSlice = createSlice({
  name: "tokens",
  initialState: tokensInitialState,
  reducers: {
    reset: () => tokensInitialState,
    addTokens: (
      state: State,
      {
        payload: { network, tokens },
      }: { payload: { network: Network; tokens: RawTzktTokenInfo[] } }
    ) => {
      compact(tokens.map(fromRawToken)).forEach(token => {
        const current = state[network.name]?.[token.contract]?.[token.tokenId];

        if (!isEqual(current, token)) {
          setWith(state, [network.name, token.contract, token.tokenId], token, Object);
        }
      });
    },
  },
});

export const tokensActions = tokensSlice.actions;
