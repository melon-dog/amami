import { encodeBase58Check } from "@amami/utils";

import {
  getImplicitScheme,
  getSchemeFromPublicKey,
  isAccountSourcePkh,
  isAddressValid,
  isStandaloneImplicitAccountPkh,
  isStatefulAccountPkh,
  isValidContractPkh,
  isValidDelegatePkh,
  isValidImplicitPkh,
  isValidSmartRollupPkh,
  isValidTransferRecipientPkh,
  isValidTz4Pkh,
  isValidTzaPkh,
  parseContractPkh,
  parseImplicitPkh,
  parsePkh,
  parseSmartRollupPkh,
} from "./Address";
import { mockContractAddress, mockImplicitAddress, mockSmartRollupAddress } from "./testUtils";

describe("Address", () => {
  const addresses = {
    contract: mockContractAddress(0),
    implicit: mockImplicitAddress(0),
    smart_rollup: mockSmartRollupAddress(0),
  };

  describe("parsePkh", () => {
    it.each(Object.entries(addresses))("parses %s address", (_, address) => {
      expect(parsePkh(address.pkh)).toEqual(address);
    });

    it("throws error for invalid address", () => {
      expect(() => parsePkh("invalid")).toThrow("Cannot parse address type: invalid");
    });
  });

  describe("isAddressValid", () => {
    it.each(Object.entries(addresses))("returns true for valid %s address", (_, address) => {
      expect(isAddressValid(address.pkh)).toBe(true);
    });

    it("returns false for invalid address", () => {
      expect(isAddressValid("invalid")).toBe(false);
    });
  });

  describe("isValidContractPkh", () => {
    it.each([
      [true, addresses.contract.pkh],
      [false, addresses.implicit.pkh],
      [false, addresses.smart_rollup.pkh],
      [false, "invalid"],
    ])("returns %s for %s address", (expected, pkh) => {
      expect(isValidContractPkh(pkh)).toBe(expected);
    });
  });

  describe("isValidImplicitPkh", () => {
    it.each([
      [false, addresses.contract.pkh],
      [true, addresses.implicit.pkh],
      [false, addresses.smart_rollup.pkh],
      [false, "invalid"],
    ])("returns %s for %s address", (expected, pkh) => {
      expect(isValidImplicitPkh(pkh)).toBe(expected);
    });
  });

  describe("isValidSmartRollupPkh", () => {
    it.each([
      [false, addresses.contract.pkh],
      [false, addresses.implicit.pkh],
      [true, addresses.smart_rollup.pkh],
      [false, "invalid"],
    ])("returns %s for %s address", (expected, pkh) => {
      expect(isValidSmartRollupPkh(pkh)).toBe(expected);
    });
  });

  describe("parse functions", () => {
    const parseFunctions = {
      parseContractPkh: {
        fn: parseContractPkh,
        validAddress: addresses.contract,
        errorMessage: "Invalid contract address",
      },
      parseImplicitPkh: {
        fn: parseImplicitPkh,
        validAddress: addresses.implicit,
        errorMessage: "Invalid implicit address",
      },
      parseSmartRollupPkh: {
        fn: parseSmartRollupPkh,
        validAddress: addresses.smart_rollup,
        errorMessage: "Invalid smart rollup address",
      },
    };

    it.each(Object.entries(parseFunctions))(
      "%s parses valid address",
      (_, { fn, validAddress }) => {
        expect(fn(validAddress.pkh)).toEqual(validAddress);
      }
    );

    it.each(Object.entries(parseFunctions))(
      "%s throws error for invalid address",
      (_, { fn, errorMessage }) => {
        expect(() => fn("invalid")).toThrow(`${errorMessage}: invalid`);
      }
    );
  });
});

describe("Vienna account hashes", () => {
  const withPrefix = (prefix: number[], fill = 1) =>
    encodeBase58Check(Uint8Array.from(prefix), new Uint8Array(20).fill(fill));
  const tz6 = withPrefix([0x06, 0xa1, 0xab]);
  const tz7 = withPrefix([0x06, 0xa1, 0xae], 2);
  const tza = withPrefix([0x06, 0xa1, 0xf1], 3);

  it("generates the expected human-readable prefixes", () => {
    expect(tz6.startsWith("tz6")).toBe(true);
    expect(tz7.startsWith("tz7")).toBe(true);
    expect(tza.startsWith("tza")).toBe(true);
  });

  it.each([tz6, tz7, tza])("accepts valid account hash %s", pkh => {
    expect(isAddressValid(pkh)).toBe(true);
    expect(isValidImplicitPkh(pkh)).toBe(true);
    expect(parsePkh(pkh)).toEqual({ type: "implicit", pkh });
  });

  it("rejects corrupted or wrong-length account hashes", () => {
    const badChecksum = `${tza.slice(0, -1)}${tza.endsWith("a") ? "b" : "a"}`;
    const shortTza = encodeBase58Check(Uint8Array.of(0x06, 0xa1, 0xf1), new Uint8Array(19));

    expect(isAddressValid(badChecksum)).toBe(false);
    expect(isValidImplicitPkh(badChecksum)).toBe(false);
    expect(isValidTzaPkh(shortTza)).toBe(false);
  });

  it("only allows transfer recipients with a spendable address scheme", () => {
    const tz1 = mockImplicitAddress(0).pkh;
    const tz5 = withPrefix([0x06, 0xa1, 0xa9], 4);
    const contract = mockContractAddress(0).pkh;

    expect(isValidTransferRecipientPkh(tz1)).toBe(true);
    expect(isValidTransferRecipientPkh(tza)).toBe(true);
    expect(isValidTransferRecipientPkh(contract)).toBe(true);
    expect(isValidTransferRecipientPkh(tz5)).toBe(false);
    expect(isValidTransferRecipientPkh(tz6)).toBe(false);
    expect(isValidTransferRecipientPkh(tz7)).toBe(false);
    expect(isValidTransferRecipientPkh("invalid")).toBe(false);
  });

  it("only allows standalone tz1-tz4 addresses as delegates", () => {
    expect(isValidDelegatePkh(mockImplicitAddress(0).pkh)).toBe(true);
    expect(isValidDelegatePkh(tza)).toBe(false);
    expect(isValidDelegatePkh(tz7)).toBe(false);
  });

  it("identifies tza accounts", () => {
    expect(isValidTzaPkh(tza)).toBe(true);
    expect(isValidTzaPkh(tz6)).toBe(false);
    expect(isValidTz4Pkh(mockImplicitAddress(0).pkh)).toBe(false);
    expect(isValidTz4Pkh(tza)).toBe(false);
  });

  it("maps tz1-tz7 prefixes to their signature scheme", () => {
    expect(getImplicitScheme(mockImplicitAddress(0).pkh)).toBe("ed25519");
    expect(getImplicitScheme(withPrefix([0x06, 0xa1, 0xa9]))).toBe("ml-dsa-44");
    expect(getImplicitScheme(tz6)).toBe("slh-dsa-sha2-128s");
    expect(getImplicitScheme(tz7)).toBe("bls48");
    expect(getImplicitScheme(tza)).toBeUndefined();
    expect(getImplicitScheme("invalid")).toBeUndefined();
  });

  it("maps public key prefixes to their signature scheme", () => {
    expect(getSchemeFromPublicKey("edpk123")).toBe("ed25519");
    expect(getSchemeFromPublicKey("sppk123")).toBe("secp256k1");
    expect(getSchemeFromPublicKey("p2pk123")).toBe("p256");
    expect(getSchemeFromPublicKey("BLpk123")).toBe("bls");
    expect(getSchemeFromPublicKey("mdpk123")).toBe("ml-dsa-44");
    expect(getSchemeFromPublicKey("SLpk123")).toBe("slh-dsa-sha2-128s");
    expect(getSchemeFromPublicKey("invalid")).toBeUndefined();
  });

  it("separates standalone implicit accounts from stateful tza accounts", () => {
    const tz1 = mockImplicitAddress(0).pkh;
    const tz2 = withPrefix([0x06, 0xa1, 0xa1]);
    const tz3 = withPrefix([0x06, 0xa1, 0xa4]);
    const tz4 = withPrefix([0x06, 0xa1, 0xa6]);

    for (const pkh of [tz1, tz2, tz3, tz4]) {
      expect(isStandaloneImplicitAccountPkh(pkh)).toBe(true);
      expect(isStatefulAccountPkh(pkh)).toBe(false);
      expect(isAccountSourcePkh(pkh)).toBe(true);
    }
    for (const pkh of [tz6, tz7]) {
      expect(isValidImplicitPkh(pkh)).toBe(true);
      expect(isStandaloneImplicitAccountPkh(pkh)).toBe(false);
      expect(isStatefulAccountPkh(pkh)).toBe(false);
      expect(isAccountSourcePkh(pkh)).toBe(false);
    }
    expect(isValidImplicitPkh(tza)).toBe(true);
    expect(isStandaloneImplicitAccountPkh(tza)).toBe(false);
    expect(isStatefulAccountPkh(tza)).toBe(true);
    expect(isAccountSourcePkh(tza)).toBe(true);
  });
});
