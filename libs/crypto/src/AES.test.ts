import { amamiBackup, mnemonic1, recoveredPhrases } from "@amami/test-utils";

import { TOO_MANY_ATTEMPTS_ERROR, decrypt, encrypt } from "./AES";
import {
  CURRENT_KDF,
  KDF_UNSUPPORTED_ERROR,
  LEGACY_KDF_V1,
  LEGACY_KDF_V2,
  deriveKeyFromPassword,
  kdfDisplayName,
} from "./KDF";
import { type KdfSpec } from "./types";

const password = "password";

const DECRYPTION_ERROR_MESSAGE = "Error decrypting data: Invalid password";

/** Builds a legacy blob with an explicit KDF, without the `kdf` metadata. */
const encryptWithKdf = async (data: string, kdf: KdfSpec) => {
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKeyFromPassword(password, salt, kdf);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    Buffer.from(data, "utf-8")
  );
  return {
    iv: Buffer.from(iv).toString("hex"),
    salt: Buffer.from(salt).toString("hex"),
    data: Buffer.from(encrypted).toString("hex"),
  };
};

describe("AES", () => {
  it("encryption and decryption works", async () => {
    const encrypted = await encrypt(mnemonic1, password);
    const decrypted = await decrypt(encrypted, password);

    expect(decrypted).toEqual(mnemonic1);
  });

  it("decrypts from v1 backup file", async () => {
    for (let i = 0; i < amamiBackup.recoveryPhrases.length; i++) {
      const encrypted = amamiBackup.recoveryPhrases[i];
      const expected = recoveredPhrases[i];
      const decrypted = await decrypt(encrypted, "password", "V1");
      expect(decrypted).toEqual(expected);
    }
  });

  it("ignores the legacy mode when the blob carries its own kdf", async () => {
    const encrypted = await encrypt(mnemonic1, password);

    await expect(decrypt(encrypted, password, "V1")).resolves.toEqual(mnemonic1);
  });

  it("V1 mode fails to decrypt a legacy V2 blob without kdf", async () => {
    const legacy = await encryptWithKdf(mnemonic1, LEGACY_KDF_V2);

    await expect(decrypt(legacy, password, "V1")).rejects.toThrow(DECRYPTION_ERROR_MESSAGE);
  });

  it("fails the decryption with cyclic password", async () => {
    // Used to work in V1. Now it fails.
    const encrypted = await encrypt(mnemonic1, "abc");

    await expect(decrypt(encrypted, "abcabc")).rejects.toThrow(DECRYPTION_ERROR_MESSAGE);
  });

  it("fails the decryption with wrong password", async () => {
    const encrypted = await encrypt(mnemonic1, password);

    await expect(decrypt(encrypted, `wrong ${password}`)).rejects.toThrow(DECRYPTION_ERROR_MESSAGE);
  });

  it("throws too many attempts error", async () => {
    const encrypted = await encrypt(mnemonic1, password);
    for (let i = 0; i < 3; i++) {
      await expect(decrypt(encrypted, "wrong password")).rejects.toThrow(DECRYPTION_ERROR_MESSAGE);
    }
    await expect(decrypt(encrypted, "wrong password")).rejects.toThrow(TOO_MANY_ATTEMPTS_ERROR);
  });

  it("tags new ciphertexts with the current kdf and cipher", async () => {
    const encrypted = await encrypt(mnemonic1, password);

    expect(encrypted.kdf).toEqual(CURRENT_KDF);
    expect(encrypted.cipher).toBe("AES-256-GCM");
    expect(kdfDisplayName(CURRENT_KDF)).toBe("Argon2id");
  });

  it("decrypts legacy blobs without kdf metadata using the V2 defaults", async () => {
    const legacy = await encryptWithKdf(mnemonic1, LEGACY_KDF_V2);

    await expect(decrypt(legacy, password)).resolves.toEqual(mnemonic1);
  });

  it("decrypts a v1 blob using its own kdf spec", async () => {
    const v1Blob = {
      ...amamiBackup.recoveryPhrases[0],
      kdf: LEGACY_KDF_V1,
    };

    await expect(decrypt(v1Blob, "password")).resolves.toEqual(recoveredPhrases[0]);
  });

  it("rejects an unsupported kdf", async () => {
    const encrypted = await encrypt(mnemonic1, password);

    await expect(
      decrypt({ ...encrypted, kdf: { alg: "scrypt", N: 2 } as any }, password)
    ).rejects.toThrow(KDF_UNSUPPORTED_ERROR);
  });

  it("rejects an unsupported cipher", async () => {
    const encrypted = await encrypt(mnemonic1, password);

    await expect(
      decrypt({ ...encrypted, cipher: "AES-128-CBC" as any }, password)
    ).rejects.toThrow("Unsupported cipher: AES-128-CBC");
  });
});
