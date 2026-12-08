import { type ExtendedPeerInfo, Serializer } from "@tezos-x/octez.connect-wallet";

import { parsePeerInfo } from "./PeerInfo";

export class InvalidPairingRequestError extends Error {
  constructor() {
    super("Invalid pairing request");
    this.name = "InvalidPairingRequestError";
  }
}

export const parsePairingRequest = async (payload: string): Promise<ExtendedPeerInfo> => {
  try {
    return parsePeerInfo(await new Serializer().deserialize(payload)) as ExtendedPeerInfo;
  } catch {
    throw new InvalidPairingRequestError();
  }
};
