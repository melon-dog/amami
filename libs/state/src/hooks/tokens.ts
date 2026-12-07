import { type Token } from "@amami/core";
import { type Network, type RawPkh } from "@amami/tezos";
import { get } from "@amami/utils";

import { useSelectedNetwork } from "./network";
import { useAppSelector } from "./useAppSelector";

export type TokenLookup = (contract: RawPkh, tokenId: string) => Token | undefined;

export const useGetToken = (): TokenLookup => {
  const network = useSelectedNetwork();
  const tokens = useAppSelector(s => s.tokens[network.name]);
  return (contract, tokenId) => get(tokens, [contract, tokenId]);
};

export const useToken = (contract: RawPkh, tokenId: string) => {
  const network = useSelectedNetwork();
  return useAppSelector(s => s.tokens[network.name]?.[contract]?.[tokenId]);
};

export const useGetTokenType = (network: Network) => {
  const tokens = useAppSelector(s => s.tokens[network.name]);

  return (contract: RawPkh): Token["type"] | undefined => {
    if (!(tokens && contract in tokens)) {
      return undefined;
    }
    const contractTokens = tokens[contract];
    const anyTokenId = Object.keys(contractTokens)[0];
    if (!anyTokenId) {
      return undefined;
    }
    return contractTokens[anyTokenId].type;
  };
};

export const useTokenType = (network: Network, contract: RawPkh): Token["type"] | undefined =>
  useAppSelector(s => {
    const contractTokens = s.tokens[network.name]?.[contract];

    if (!contractTokens) {
      return undefined;
    }

    const anyTokenId = Object.keys(contractTokens)[0];
    return anyTokenId ? contractTokens[anyTokenId].type : undefined;
  });
