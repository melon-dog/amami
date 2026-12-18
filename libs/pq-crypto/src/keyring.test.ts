import {
  DUPLICATE_KEYRING_NAME_ERROR,
  INVALID_KEYRING_NAME_ERROR,
  INVALID_KEYRING_SCHEME_ERROR,
  INVALID_RESCUE_KEY_SCHEME_ERROR,
  KEYRING_FULL_ERROR,
  MISSING_DEFAULT_KEY_ERROR,
  MISSING_RESCUE_KEY_ERROR,
} from "./errors";
import {
  type AccountKeyScheme,
  DEFAULT_KEY_NAME,
  type Keyring,
  type KeyringEntry,
  MAX_KEYRING_ENTRIES,
  MAX_KEY_NAME_BYTES,
  RESCUE_KEY_NAME,
  VIENNA_KEYRING_SCHEMES,
  addKeyringKey,
  assertValidKeyring,
  getDefaultKey,
  getKeyringKey,
  getRescueKey,
  isValidKeyName,
} from "./keyring";

const key = (
  name: string,
  scheme: AccountKeyScheme = "ed25519",
  publicKey = `pk-${name}`
): KeyringEntry => ({ name, scheme, publicKey });

const validKeyring = (): Keyring => ({
  keys: [
    key(DEFAULT_KEY_NAME, "ed25519"),
    key("pq", "ml-dsa-44"),
    key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s"),
  ],
});

describe("Vienna keyring model", () => {
  it("accepts the tz1-tz6 account key schemes", () => {
    expect(VIENNA_KEYRING_SCHEMES).toEqual([
      "ed25519",
      "secp256k1",
      "p256",
      "bls",
      "ml-dsa-44",
      "slh-dsa-sha2-128s",
    ]);
  });

  it("accepts up to ten keys and keeps the previous keyring immutable", () => {
    const empty: Keyring = { keys: [] };
    let keyring: Keyring = empty;

    keyring = addKeyringKey(keyring, key(DEFAULT_KEY_NAME));
    keyring = addKeyringKey(keyring, key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s"));
    for (let index = 2; index < MAX_KEYRING_ENTRIES; index++) {
      keyring = addKeyringKey(keyring, key(`key-${index}`));
    }

    expect(empty.keys).toHaveLength(0);
    expect(keyring.keys).toHaveLength(MAX_KEYRING_ENTRIES);
    expect(() => addKeyringKey(keyring, key("overflow"))).toThrow(KEYRING_FULL_ERROR);
  });

  it("validates key names like Octez authenticators", () => {
    expect(isValidKeyName("a".repeat(MAX_KEY_NAME_BYTES))).toBe(true);
    expect(isValidKeyName("a".repeat(MAX_KEY_NAME_BYTES + 1))).toBe(false);
    expect(isValidKeyName("")).toBe(false);

    for (const invalid of ["with space", "dot.name", "colon:name", "equals=name", "ñ"]) {
      expect(isValidKeyName(invalid)).toBe(false);
      expect(() => addKeyringKey({ keys: [] }, key(invalid))).toThrow(INVALID_KEYRING_NAME_ERROR);
    }
  });

  it("assigns different keys to different names", () => {
    const keyring = addKeyringKey({ keys: [] }, key("alias"));
    expect(() => addKeyringKey(keyring, key("alias"))).toThrow(DUPLICATE_KEYRING_NAME_ERROR);
    expect(getKeyringKey(keyring, "alias")).toEqual(key("alias"));
    expect(getKeyringKey(keyring, "missing")).toBeUndefined();
  });

  it("only allows SLH-DSA-SHA2-128s for rescue_key", () => {
    expect(() =>
      addKeyringKey({ keys: [] }, key(RESCUE_KEY_NAME, "ml-dsa-44"))
    ).toThrow(INVALID_RESCUE_KEY_SCHEME_ERROR);

    const keyring = addKeyringKey(
      { keys: [] },
      key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s")
    );
    expect(getRescueKey(keyring)?.scheme).toBe("slh-dsa-sha2-128s");
  });

  it("requires default and rescue_key in a registered keyring", () => {
    const valid = validKeyring();
    expect(() => assertValidKeyring(valid)).not.toThrow();
    expect(getDefaultKey(valid)?.name).toBe(DEFAULT_KEY_NAME);
    expect(getRescueKey(valid)?.name).toBe(RESCUE_KEY_NAME);

    expect(() =>
      assertValidKeyring({ keys: [key("pq", "ml-dsa-44"), key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s")] })
    ).toThrow(MISSING_DEFAULT_KEY_ERROR);

    expect(() =>
      assertValidKeyring({ keys: [key(DEFAULT_KEY_NAME), key("pq", "ml-dsa-44")] })
    ).toThrow(MISSING_RESCUE_KEY_ERROR);

    expect(() =>
      assertValidKeyring({
        keys: [key(DEFAULT_KEY_NAME), key(RESCUE_KEY_NAME, "ml-dsa-44")],
      })
    ).toThrow(INVALID_RESCUE_KEY_SCHEME_ERROR);

    expect(() =>
      assertValidKeyring({
        keys: [key(DEFAULT_KEY_NAME), key(DEFAULT_KEY_NAME), key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s")],
      })
    ).toThrow(DUPLICATE_KEYRING_NAME_ERROR);

    expect(() =>
      assertValidKeyring({
        keys: [
          key("invalid name"),
          key(DEFAULT_KEY_NAME),
          key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s"),
        ],
      })
    ).toThrow(INVALID_KEYRING_NAME_ERROR);

    expect(() =>
      assertValidKeyring({
        keys: [
          key(DEFAULT_KEY_NAME, "faest-128f" as unknown as AccountKeyScheme),
          key(RESCUE_KEY_NAME, "slh-dsa-sha2-128s"),
        ],
      })
    ).toThrow(INVALID_KEYRING_SCHEME_ERROR);
  });
});
