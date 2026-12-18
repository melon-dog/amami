import { INVALID_RESCUE_KEY_EXPORT_ERROR } from "./errors";
import { encodePublicKey, encodeSecretKey } from "./keyCodec";
import {
  type AmamiRescueKeyV1,
  RESCUE_KEY_FORMAT_VERSION,
  RESCUE_KEY_SCHEME,
  createRescueKeyExport,
  deriveRescueKey,
  importRescueKeyExport,
} from "./rescueKey";

const SEED = new Uint8Array(32).fill(0x31);
const PASSWORD = "correct horse battery staple";

describe("offline rescue key export", () => {
  it("exports an encrypted, versioned JSON file without leaking the secret key", async () => {
    const exported = await createRescueKeyExport({
      seed: SEED,
      password: PASSWORD,
      label: "Backup rescue key",
    });
    const keyPair = deriveRescueKey({ seed: SEED });
    const plaintextSecretKey = encodeSecretKey(RESCUE_KEY_SCHEME, {
      sk: keyPair.secretKey,
      pk: keyPair.publicKey,
    });
    const serialized = JSON.stringify(exported);

    expect(exported.version).toBe(RESCUE_KEY_FORMAT_VERSION);
    expect(exported.scheme).toBe("slh-dsa-sha2-128s");
    expect(exported.publicKey).toBe(encodePublicKey(RESCUE_KEY_SCHEME, keyPair.publicKey));
    expect(exported.publicKey.startsWith("SLpk")).toBe(true);
    expect(exported.label).toBe("Backup rescue key");
    expect(serialized).not.toContain("SLsk");
    expect(serialized).not.toContain(plaintextSecretKey);
  });

  it("imports the key with the right password and rejects a wrong one", async () => {
    const exported = await createRescueKeyExport({
      seed: SEED,
      password: PASSWORD,
      label: "Rescue",
    });
    const serialized = JSON.stringify(exported);

    const imported = await importRescueKeyExport(serialized, PASSWORD);
    const expected = deriveRescueKey({ seed: SEED });

    expect(imported.keyPair).toEqual(expected);
    expect(imported.publicKey).toBe(exported.publicKey);
    expect(imported.label).toBe("Rescue");
    await expect(importRescueKeyExport(serialized, "wrong password")).rejects.toThrow();
  });

  it("rejects malformed, unsupported or tampered exports", async () => {
    const exported = await createRescueKeyExport({ seed: SEED, password: PASSWORD });
    const valid = JSON.parse(JSON.stringify(exported)) as AmamiRescueKeyV1;

    await expect(importRescueKeyExport("not json", PASSWORD)).rejects.toThrow(
      INVALID_RESCUE_KEY_EXPORT_ERROR
    );
    await expect(
      importRescueKeyExport(JSON.stringify({ ...valid, version: 2 }), PASSWORD)
    ).rejects.toThrow(INVALID_RESCUE_KEY_EXPORT_ERROR);
    await expect(
      importRescueKeyExport(JSON.stringify({ ...valid, scheme: "ml-dsa-44" }), PASSWORD)
    ).rejects.toThrow(INVALID_RESCUE_KEY_EXPORT_ERROR);
    await expect(
      importRescueKeyExport(JSON.stringify({ ...valid, label: 123 }), PASSWORD)
    ).rejects.toThrow(INVALID_RESCUE_KEY_EXPORT_ERROR);

    const otherPublicKey = encodePublicKey(
      RESCUE_KEY_SCHEME,
      deriveRescueKey({ seed: new Uint8Array(32).fill(0x32) }).publicKey
    );
    await expect(
      importRescueKeyExport(JSON.stringify({ ...valid, publicKey: otherPublicKey }), PASSWORD)
    ).rejects.toThrow(INVALID_RESCUE_KEY_EXPORT_ERROR);

    const tampered = {
      ...valid,
      encryptedSecretKey: { ...valid.encryptedSecretKey, data: "00" },
    };
    await expect(importRescueKeyExport(JSON.stringify(tampered), PASSWORD)).rejects.toThrow();
  });
});

describe("offline rescue key export from an existing secret key", () => {
  it("exports a stored SLsk after checking the rescue public key", async () => {
    const { createRescueKeyExportFromSecretKey } = await import("./rescueKey");
    const keyPair = deriveRescueKey({ seed: SEED });
    const publicKey = encodePublicKey(RESCUE_KEY_SCHEME, keyPair.publicKey);
    const secretKey = encodeSecretKey(RESCUE_KEY_SCHEME, {
      sk: keyPair.secretKey,
      pk: keyPair.publicKey,
    });
    const exported = await createRescueKeyExportFromSecretKey({
      secretKey,
      publicKey,
      password: PASSWORD,
      label: "Existing rescue key",
    });

    expect(exported.publicKey).toBe(publicKey);
    expect(exported.label).toBe("Existing rescue key");
    expect(JSON.stringify(exported)).not.toContain(secretKey);
    const imported = await importRescueKeyExport(JSON.stringify(exported), PASSWORD);
    expect(imported.keyPair).toEqual(keyPair);

    const otherPublicKey = encodePublicKey(
      RESCUE_KEY_SCHEME,
      deriveRescueKey({ seed: new Uint8Array(32).fill(0x32) }).publicKey
    );
    await expect(
      createRescueKeyExportFromSecretKey({
        secretKey,
        publicKey: otherPublicKey,
        password: PASSWORD,
      })
    ).rejects.toThrow(INVALID_RESCUE_KEY_EXPORT_ERROR);
  });
});
