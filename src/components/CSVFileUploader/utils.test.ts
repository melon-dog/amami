import { type TokenLookup } from "@amami/state";
import {
  type RawPkh,
  mockContractAddress,
  mockImplicitAddress,
  parseContractPkh,
} from "@amami/tezos";

import { encodeBase58Check } from "@amami/utils";

import { parseOperation } from "./utils";
import { ghostFA12, ghostTezzard } from "../../mocks/tokens";

const emptyTokenLookup = (_contract: RawPkh, _tokenId: string) => undefined;
const sender = mockImplicitAddress(0);

const fixture = (row: string[], tokenLookup?: TokenLookup) =>
  parseOperation(sender, row, tokenLookup || emptyTokenLookup);

describe("csv utils", () => {
  describe("validations", () => {
    it("throws when the row length is invalid", () => {
      const invalidLengths = [0, 1, 5];
      invalidLengths.forEach(len => {
        const invalidRow = Array(len).fill("data");
        expect(() => fixture(invalidRow)).toThrow("Invalid csv format");
      });
    });

    it("throws when recipient is invalid", () => {
      expect(() => fixture(["Invalid pkh", "-1.23456", "", ""])).toThrow(
        "Invalid csv value: recipient"
      );
    });

    it("rejects tz5/tz6 recipients that cannot receive funds under V027", () => {
      const tz5 = encodeBase58Check(
        Uint8Array.of(0x06, 0xa1, 0xa9),
        new Uint8Array(20).fill(1)
      );
      const tz6 = encodeBase58Check(
        Uint8Array.of(0x06, 0xa1, 0xab),
        new Uint8Array(20).fill(2)
      );
      for (const recipient of [tz5, tz6]) {
        expect(() => fixture([recipient, "1", "", ""])).toThrow(
          "Invalid csv value: recipient"
        );
      }
    });

    it("throws when amount is invalid", () => {
      expect(() => fixture([mockImplicitAddress(1).pkh, "-1", "", ""])).toThrow(
        "Invalid csv value: amount"
      );
    });

    it("throws when contract address is invalid", () => {
      expect(() => fixture([mockImplicitAddress(1).pkh, "1.23456", "Invalid kt", ""])).toThrow(
        "Invalid csv value: contract address"
      );
    });

    it("rejects a token row with an empty contract instead of treating it as a tez transfer", () => {
      const recipient = mockImplicitAddress(1).pkh;

      expect(() => fixture([recipient, "10", ""])).toThrow(
        "Invalid csv value: contract address"
      );
      expect(() => fixture([recipient, "10", "", ""])).toThrow(
        "Invalid csv value: contract address"
      );
      expect(() => fixture([recipient, "10", "", "0"])).toThrow(
        "Invalid csv value: contract address"
      );
      expect(() => fixture([recipient, "10", "   "])).toThrow(
        "Invalid csv value: contract address"
      );
    });

    it.each(["", "abc", "Infinity", "NaN", "-1"])(
      "throws when amount is %p",
      amount => {
        expect(() => fixture([mockImplicitAddress(1).pkh, amount])).toThrow(
          "Invalid csv value: amount"
        );
      }
    );

    it.each(["1.5", "abc", "-1"])("throws when tokenId is %p", tokenId => {
      expect(() =>
        fixture([mockImplicitAddress(1).pkh, "1000", mockContractAddress(0).pkh, tokenId])
      ).toThrow("Invalid csv value: tokenId");
    });

    it("throws when tokenId is less than 0", () => {
      expect(() =>
        fixture([mockImplicitAddress(1).pkh, "1000", mockContractAddress(0).pkh, "-1"])
      ).toThrow("Invalid csv value: tokenId");
    });

    it("throws when the token is not held by the sender", () => {
      const mockCSVFA2TransferRow = [
        mockImplicitAddress(1).pkh,
        "100",
        ghostTezzard.contract,
        ghostTezzard.tokenId,
      ];
      expect(() => parseOperation(sender, mockCSVFA2TransferRow, emptyTokenLookup)).toThrow(
        `Unknown token ${ghostTezzard.contract} ${ghostTezzard.tokenId}`
      );
    });
  });

  it("converts Tez transfer to Operation", () => {
    expect(fixture([mockImplicitAddress(1).pkh, "1"])).toEqual({
      type: "tez",
      amount: "1000000",
      recipient: mockImplicitAddress(1),
    });
  });

  it("converts FA1.2 transfer to Operation", () => {
    const mockCSVFA12TransferRow = [mockImplicitAddress(1).pkh, "10000", ghostFA12.contract];
    expect(fixture(mockCSVFA12TransferRow, (_contract, _tokenId) => ghostFA12)).toEqual({
      type: "fa1.2",
      amount: "10000",
      recipient: mockImplicitAddress(1),
      sender,
      contract: parseContractPkh(ghostFA12.contract),
      tokenId: "0",
    });
  });

  it("converts FA2 transfer to Operation", () => {
    const mockCSVFA2TransferRow = [
      mockImplicitAddress(1).pkh,
      "1",
      ghostTezzard.contract,
      ghostTezzard.tokenId,
    ];
    const res = parseOperation(
      sender,
      mockCSVFA2TransferRow,
      (_contract, _tokenId) => ghostTezzard
    );
    expect(res).toEqual({
      type: "fa2",
      amount: "1",
      recipient: mockImplicitAddress(1),
      sender,
      contract: parseContractPkh(ghostTezzard.contract),
      tokenId: ghostTezzard.tokenId,
    });
  });

  it("trims whitespace around values", () => {
    const row = [
      ` ${mockImplicitAddress(1).pkh} `,
      " 10000 ",
      ` ${ghostFA12.contract} `,
    ];

    expect(fixture(row, (_contract, _tokenId) => ghostFA12)).toEqual({
      type: "fa1.2",
      amount: "10000",
      recipient: mockImplicitAddress(1),
      sender,
      contract: parseContractPkh(ghostFA12.contract),
      tokenId: "0",
    });
  });

  it("uses tokenId 0 when the fourth column is empty", () => {
    const row = [mockImplicitAddress(1).pkh, "1", ghostTezzard.contract, ""];

    expect(parseOperation(sender, row, () => ghostTezzard)).toEqual({
      type: "fa2",
      amount: "1",
      recipient: mockImplicitAddress(1),
      sender,
      contract: parseContractPkh(ghostTezzard.contract),
      tokenId: "0",
    });
  });

  it("normalizes leading zeros in the tokenId", () => {
    const row = [mockImplicitAddress(1).pkh, "1", ghostTezzard.contract, "00"];

    expect(parseOperation(sender, row, () => ghostTezzard)).toEqual({
      type: "fa2",
      amount: "1",
      recipient: mockImplicitAddress(1),
      sender,
      contract: parseContractPkh(ghostTezzard.contract),
      tokenId: "0",
    });
  });
});
