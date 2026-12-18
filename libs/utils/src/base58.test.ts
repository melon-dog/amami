import {
  INVALID_BASE58_ERROR,
  decodeBase58,
  decodeBase58Check,
  decodeMultipartBase58Check,
  encodeBase58,
  encodeBase58Check,
  encodeMultipartBase58Check,
} from "./base58";

const replaceChar = (value: string, index: number): string => {
  const replacement = value[index] === "a" ? "b" : "a";
  return `${value.slice(0, index)}${replacement}${value.slice(index + 1)}`;
};

describe("base58 utilities", () => {
  it("round-trips base58 values including leading zeros", () => {
    expect(encodeBase58(Uint8Array.of(0, 0, 1))).toBe("112");
    for (const bytes of [
      Uint8Array.of(0, 0, 1),
      new Uint8Array(32).fill(7),
      crypto.getRandomValues(new Uint8Array(64)),
    ]) {
      expect(decodeBase58(encodeBase58(bytes))).toEqual(bytes);
    }
    expect(() => decodeBase58("not-base58-0OIl")).toThrow(INVALID_BASE58_ERROR);
  });

  it("round-trips single-part Base58Check values with a Tezos prefix", () => {
    const prefix = Uint8Array.of(0x06, 0xa1, 0xa9);
    const payload = new Uint8Array(20).fill(3);
    const encoded = encodeBase58Check(prefix, payload);

    expect(encoded.startsWith("tz5")).toBe(true);
    expect(decodeBase58Check(prefix, encoded)).toEqual(payload);
    expect(() => decodeBase58Check(prefix, replaceChar(encoded, encoded.length - 1))).toThrow(
      INVALID_BASE58_ERROR
    );
    expect(() => decodeBase58Check(Uint8Array.of(0x06, 0xa1, 0xab), encoded)).toThrow(
      INVALID_BASE58_ERROR
    );
  });

  it("round-trips Octez multipart Base58Check values", () => {
    const prefix = Uint8Array.of(0x02, 0xef, 0x18, 0x4b, 0x89);
    const payload = new Uint8Array(7856);
    for (let index = 0; index < payload.length; index++) {
      payload[index] = index % 251;
    }

    const encoded = encodeMultipartBase58Check(prefix, payload);
    const parts = encoded.split(".");

    expect(parts).toHaveLength(8);
    expect(encoded.startsWith("SLsig")).toBe(true);
    expect(decodeMultipartBase58Check(prefix, encoded, payload.length)).toEqual(payload);

    const tamperedChunk = replaceChar(encoded, encoded.indexOf(".") + 5);
    expect(() => decodeMultipartBase58Check(prefix, tamperedChunk, payload.length)).toThrow(
      INVALID_BASE58_ERROR
    );
    expect(() => decodeMultipartBase58Check(prefix, parts[0], payload.length)).toThrow(
      INVALID_BASE58_ERROR
    );
  });
});
