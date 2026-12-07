import { NetworkType } from "@tezos-x/octez.connect-wallet";

import { beaconNetworkName } from "./beacon-network";

describe("beaconNetworkName", () => {
  it("returns the type of a legacy network object", () => {
    expect(beaconNetworkName({ type: NetworkType.SHADOWNET })).toBe("shadownet");
  });

  it("maps a CAIP-2 chain id to its network name", () => {
    expect(beaconNetworkName("tezos:NetXsqzbfFenSTS")).toBe("shadownet");
  });

  it("maps a bare chain id to its network name", () => {
    expect(beaconNetworkName("NetXdQprcVkpaWU")).toBe("mainnet");
  });

  it("returns unknown chain ids as-is", () => {
    expect(beaconNetworkName("tezos:NetXunknown")).toBe("tezos:NetXunknown");
  });
});
