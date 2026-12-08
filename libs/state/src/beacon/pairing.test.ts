import { PAIRING_REQUEST_PAYLOAD, PAIRING_REQUEST_PEER_INFO } from "@amami/test-utils";

import { InvalidPairingRequestError, parsePairingRequest } from "./pairing";

describe("parsePairingRequest", () => {
  it("parses a valid pairing request", async () => {
    await expect(parsePairingRequest(PAIRING_REQUEST_PAYLOAD)).resolves.toEqual(
      PAIRING_REQUEST_PEER_INFO
    );
  });

  it("throws InvalidPairingRequestError for an invalid payload", async () => {
    await expect(parsePairingRequest("not a pairing request")).rejects.toBeInstanceOf(
      InvalidPairingRequestError
    );
  });
});
