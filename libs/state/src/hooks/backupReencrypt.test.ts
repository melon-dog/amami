import {
  type EncryptedData,
  type KdfSpec,
  LEGACY_KDF_V2,
  decrypt,
  deriveKeyFromPassword,
  encrypt,
} from "@amami/crypto";

import { reencryptBackupSecrets } from "./backupReencrypt";

const PASSWORD = "password123";
const SECRET = "a legacy secret";

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");

const legacyEncrypt = async (
  data: string,
  kdf: KdfSpec,
  password = PASSWORD
): Promise<EncryptedData> => {
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKeyFromPassword(password, salt, kdf);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    Buffer.from(data, "utf-8")
  );
  return {
    iv: toHex(iv),
    salt: toHex(salt),
    data: toHex(new Uint8Array(encrypted)),
  };
};

const makeBackup = (seedPhrases: Record<string, EncryptedData>) => ({
  "persist:accounts": JSON.stringify({
    items: JSON.stringify([]),
    seedPhrases: JSON.stringify(seedPhrases),
    _persist: JSON.stringify({ version: 26, rehydrated: true }),
  }),
  "persist:root": "{}",
});

describe("reencryptBackupSecrets", () => {
  it("re-encrypts legacy secrets with the current KDF and keeps the rest", async () => {
    const legacy = await legacyEncrypt(SECRET, LEGACY_KDF_V2);
    const current = await encrypt("already current", PASSWORD);
    const backup = makeBackup({ legacy, current });
    const onProgress = vi.fn();

    const result = await reencryptBackupSecrets(backup, PASSWORD, onProgress);

    const stored = JSON.parse(result["persist:accounts"]);
    const storedSecrets = JSON.parse(stored.seedPhrases);
    expect(storedSecrets.legacy.kdf).toEqual(
      expect.objectContaining({ alg: "argon2id" })
    );
    expect(await decrypt(storedSecrets.legacy, PASSWORD)).toBe(SECRET);
    expect(storedSecrets.current).toEqual(current);
    expect(stored.items).toEqual(JSON.stringify([]));
    expect(stored._persist).toEqual(
      JSON.stringify({ version: 26, rehydrated: true })
    );
    expect(result["persist:root"]).toBe("{}");
    expect(onProgress).toHaveBeenCalledWith({ done: 1, total: 1 });
  });

  it("keeps secrets it cannot decrypt instead of failing", async () => {
    const legacy = await legacyEncrypt(SECRET, LEGACY_KDF_V2);
    const backup = makeBackup({ legacy });

    const result = await reencryptBackupSecrets(backup, "wrong password");

    const stored = JSON.parse(result["persist:accounts"]);
    expect(JSON.parse(stored.seedPhrases)).toEqual({ legacy });
  });

  it("returns the backup untouched when everything already uses argon2id", async () => {
    const current = await encrypt("already current", PASSWORD);
    const backup = makeBackup({ current });
    const onProgress = vi.fn();

    const result = await reencryptBackupSecrets(backup, PASSWORD, onProgress);

    expect(result).toEqual(backup);
    expect(onProgress).not.toHaveBeenCalled();
  });
});
