import {
  generateTzaAccountMaterial,
  generateViennaKeyMaterial,
  prepareTzaAccount,
  savePreparedTzaAccount,
} from "./viennaAccount";
import { decrypt } from "@amami/crypto";
import { deriveTzaAddress } from "@amami/tezos";
import { makeStore } from "../store";

const PASSWORD = "password123";

describe("Vienna account material", () => {
  it.each([
    ["ed25519", "edpk", "edsk"],
    ["secp256k1", "sppk", "spsk"],
    ["p256", "p2pk", "p2sk"],
    ["bls", "BLpk", "BLsk"],
    ["ml-dsa-44", "mdpk", "mdsk"],
    ["slh-dsa-sha2-128s", "SLpk", "SLsk"],
  ] as const)("generates a %s key pair", async (scheme, pkPrefix, skPrefix) => {
    const key = await generateViennaKeyMaterial("key", scheme);
    expect(key.publicKey.startsWith(pkPrefix)).toBe(true);
    expect(key.secretKey.startsWith(skPrefix)).toBe(true);
    expect(key.scheme).toBe(scheme);
  });

  it("generates a tza account material with derived address and required keys", async () => {
    const material = await generateTzaAccountMaterial();
    expect(material.address.startsWith("tza")).toBe(true);
    expect(
      deriveTzaAddress(
        material.keys.map(({ name, publicKey }) => ({ name, publicKey })),
        material.salt
      )
    ).toBe(material.address);
    expect(material.keys.map(key => key.name)).toEqual([
      "default",
      "rescue_key",
    ]);
    expect(material.keys[0].scheme).toBe("ml-dsa-44");
    expect(material.keys[1].scheme).toBe("slh-dsa-sha2-128s");
  });

  it("prepares and saves an encrypted tza account with keyring secrets", async () => {
    const store = makeStore();
    const material = await generateTzaAccountMaterial();
    const prepared = await prepareTzaAccount({
      material,
      label: "tza Test",
      password: PASSWORD,
    });

    expect(prepared.account.keyring?.keys).toHaveLength(2);
    expect(prepared.account.keyringSalt).toBeTruthy();
    expect(await decrypt(prepared.encryptedSecretKey, PASSWORD)).toBe(
      material.keys.find(key => key.name === "default")?.secretKey
    );
    expect(
      await decrypt(prepared.encryptedKeyringSecretKeys.rescue_key, PASSWORD)
    ).toBe(material.keys.find(key => key.name === "rescue_key")?.secretKey);

    await store.dispatch(savePreparedTzaAccount(prepared, "mainnet") as any);
    const state = store.getState().accounts;
    expect(state.items).toEqual([
      {
        ...prepared.account,
        keyring: undefined,
        keyringSalt: undefined,
      },
    ]);
    expect(state.items[0].keyring).toBeUndefined();
    expect(state.secretKeys[material.address]).toEqual(prepared.encryptedSecretKey);
    expect(state.keyrings.mainnet?.[material.address]?.keyring).toEqual(
      prepared.account.keyring
    );
    expect(state.keyrings.mainnet?.[material.address]?.keyringSalt).toBe(
      prepared.account.keyringSalt
    );
    expect(state.keyringSecretKeys.mainnet?.[material.address]).toEqual(
      prepared.encryptedKeyringSecretKeys
    );
  });
});
