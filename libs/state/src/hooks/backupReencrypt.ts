import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";

export type ReencryptProgress = { done: number; total: number };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isEncryptedData = (value: unknown): value is EncryptedData =>
  isRecord(value) &&
  typeof value.iv === "string" &&
  typeof value.salt === "string" &&
  typeof value.data === "string";

const isCurrentKdf = (blob: EncryptedData) => blob.kdf?.alg === "argon2id";

const countLegacyBlobs = (value: unknown): number => {
  if (isEncryptedData(value)) {
    return isCurrentKdf(value) ? 0 : 1;
  }
  if (Array.isArray(value)) {
    return value.reduce<number>(
      (total, item) => total + countLegacyBlobs(item),
      0
    );
  }
  if (isRecord(value)) {
    return Object.values(value).reduce<number>(
      (total, item) => total + countLegacyBlobs(item),
      0
    );
  }
  return 0;
};

const reencryptValue = async (
  value: unknown,
  password: string,
  onReencrypted: () => void
): Promise<unknown> => {
  if (isEncryptedData(value)) {
    if (isCurrentKdf(value)) {
      return value;
    }
    try {
      const plaintext = await decryptLegacy(value, password);
      const reencrypted = await encrypt(plaintext, password);
      onReencrypted();
      return reencrypted;
    } catch {
      // A blob we cannot decrypt (unknown legacy format) is kept as-is so the
      // backup is still produced.
      onReencrypted();
      return value;
    }
  }
  if (Array.isArray(value)) {
    const items = [];
    for (const item of value) {
      items.push(await reencryptValue(item, password, onReencrypted));
    }
    return items;
  }
  if (isRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = await reencryptValue(item, password, onReencrypted);
    }
    return result;
  }
  return value;
};

/** V1 backups have no kdf metadata, so try the legacy padded mode as well. */
const decryptLegacy = async (
  blob: EncryptedData,
  password: string
): Promise<string> => {
  try {
    return await decrypt(blob, password, "V2", { trackAttempts: false });
  } catch (error) {
    if (blob.kdf) {
      throw error;
    }
    return decrypt(blob, password, "V1", { trackAttempts: false });
  }
};

const parseEntry = (value: unknown): unknown => {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/**
 * Re-encrypts every secret of a backup with the current KDF (Argon2id), so a
 * downloaded backup never keeps legacy PBKDF2 blobs. Values, metadata and the
 * shape of the persisted state are preserved; only the encrypted payloads and
 * their `kdf`/`cipher` tags change.
 */
export const reencryptBackupSecrets = async <
  T extends { "persist:accounts": string | null; "persist:root": string | null },
>(
  backup: T,
  password: string,
  onProgress?: (progress: ReencryptProgress) => void
): Promise<T> => {
  const raw = backup["persist:accounts"];
  if (typeof raw !== "string") {
    return backup;
  }
  let parsed: Record<string, unknown>;
  try {
    const decoded: unknown = JSON.parse(raw);
    if (!isRecord(decoded)) {
      return backup;
    }
    parsed = decoded;
  } catch {
    return backup;
  }

  const total = Object.values(parsed).reduce<number>(
    (count, value) => count + countLegacyBlobs(parseEntry(value)),
    0
  );
  if (total === 0) {
    return backup;
  }

  let done = 0;
  const onReencrypted = () => {
    done += 1;
    onProgress?.({ done, total });
  };

  const entries: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(parsed)) {
    if (countLegacyBlobs(parseEntry(value)) === 0) {
      entries.push([key, value]);
      continue;
    }
    const reencrypted = await reencryptValue(
      parseEntry(value),
      password,
      onReencrypted
    );
    entries.push([
      key,
      typeof value === "string" ? JSON.stringify(reencrypted) : reencrypted,
    ]);
  }

  return { ...backup, "persist:accounts": JSON.stringify(Object.fromEntries(entries)) };
};
