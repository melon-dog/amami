import { deriveRescueKey, encodePublicKey, encodeSecretKey } from "@amami/pq-crypto";

import {
  INVALID_KEYRING_KEY_EXPORT_ERROR,
  createKeyringKeyExportFromSecretKey,
  importKeyringKeyExport,
} from "./keyringBackup";

const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const PASSWORD = "export-password";

describe("keyring key backups", () => {
  it("encrypts and restores a classic key after checking its public key", async () => {
    const exported = await createKeyringKeyExportFromSecretKey({
      secretKey: ED_SECRET,
      scheme: "ed25519",
      publicKey: ED_PUBLIC,
      password: PASSWORD,
      label: "Daily key",
    });
    expect(exported).toEqual(
      expect.objectContaining({
        version: 1,
        scheme: "ed25519",
        publicKey: ED_PUBLIC,
        label: "Daily key",
        encryptedSecretKey: expect.objectContaining({
          iv: expect.any(String),
          salt: expect.any(String),
          data: expect.any(String),
        }),
      })
    );

    await expect(
      importKeyringKeyExport(JSON.stringify(exported), PASSWORD)
    ).resolves.toEqual({
      scheme: "ed25519",
      publicKey: ED_PUBLIC,
      secretKey: ED_SECRET,
      label: "Daily key",
    });
  });

  it("encrypts and restores a post-quantum key", async () => {
    const pair = deriveRescueKey({ seed: new Uint8Array(32).fill(0x42) });
    const publicKey = encodePublicKey("slh-dsa-sha2-128s", pair.publicKey);
    const secretKey = encodeSecretKey("slh-dsa-sha2-128s", {
      sk: pair.secretKey,
      pk: pair.publicKey,
    });
    const exported = await createKeyringKeyExportFromSecretKey({
      secretKey,
      scheme: "slh-dsa-sha2-128s",
      publicKey,
      password: PASSWORD,
    });

    const imported = await importKeyringKeyExport(
      JSON.stringify(exported),
      PASSWORD
    );
    expect(imported).toEqual({
      scheme: "slh-dsa-sha2-128s",
      publicKey,
      secretKey,
    });
  });

  it("rejects mismatched keys, wrong passwords and malformed files", async () => {
    await expect(
      createKeyringKeyExportFromSecretKey({
        secretKey: ED_SECRET,
        scheme: "ed25519",
        publicKey: "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjm",
        password: PASSWORD,
      })
    ).rejects.toThrow(INVALID_KEYRING_KEY_EXPORT_ERROR);

    const exported = await createKeyringKeyExportFromSecretKey({
      secretKey: ED_SECRET,
      scheme: "ed25519",
      publicKey: ED_PUBLIC,
      password: PASSWORD,
    });
    await expect(
      importKeyringKeyExport(JSON.stringify(exported), "wrong-password")
    ).rejects.toThrow(INVALID_KEYRING_KEY_EXPORT_ERROR);
    await expect(
      importKeyringKeyExport("not-json", PASSWORD)
    ).rejects.toThrow(INVALID_KEYRING_KEY_EXPORT_ERROR);
    await expect(
      importKeyringKeyExport(
        JSON.stringify({ ...exported, scheme: "unknown" }),
        PASSWORD
      )
    ).rejects.toThrow(INVALID_KEYRING_KEY_EXPORT_ERROR);
    await expect(
      importKeyringKeyExport(
        JSON.stringify({ ...exported, scheme: "slh-dsa-sha2-128s" }),
        PASSWORD
      )
    ).rejects.toThrow(INVALID_KEYRING_KEY_EXPORT_ERROR);
  });
});
